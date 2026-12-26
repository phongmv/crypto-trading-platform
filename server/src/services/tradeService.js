import Decimal from 'decimal.js';
import priceService from './priceService.js';
import prisma from '../db.js';
import config from '../config/index.js';

/** Fee charged on every fill (0.001 = 0.1%). */
export const FEE_RATE = new Decimal(config.trading.takerFee);
/** Smallest order value accepted, in USDT. */
export const MIN_NOTIONAL = new Decimal(config.trading.minOrderSize);

/** Business-rule violation; returned to the client as HTTP 400. */
export class TradeError extends Error {
  constructor(message) {
    super(message);
    this.status = 400;
  }
}

/** Convert a Prisma Decimal, string or number to decimal.js without losing precision. */
const dec = (v) => new Decimal(v.toString());

/** Account maths and settlement: available funds, fills, portfolio and transaction history. */
class TradeService {
  /**
   * Balances net of funds reserved by ACTIVE orders.
   * Pass a transaction client to read consistently inside a $transaction.
   */
  async getAvailability(userId, tx = prisma) {
    const [user, portfolio, orders] = await Promise.all([
      tx.user.findUnique({ where: { id: userId } }),
      tx.portfolio.findMany({ where: { userId } }),
      tx.pendingOrder.findMany({ where: { userId, status: 'ACTIVE' } }),
    ]);
    if (!user) throw new TradeError('User not found');

    let lockedQuote = new Decimal(0);
    const lockedBase = {};
    for (const o of orders) {
      if (o.tradeType === 'BUY') lockedQuote = lockedQuote.plus(dec(o.locked));
      else lockedBase[o.symbol] = (lockedBase[o.symbol] || new Decimal(0)).plus(dec(o.locked));
    }

    const balance = dec(user.balance);
    const holdings = {};
    for (const p of portfolio) {
      const quantity = dec(p.quantity);
      const locked = lockedBase[p.symbol] || new Decimal(0);
      holdings[p.symbol] = { quantity, locked, available: Decimal.max(quantity.minus(locked), 0), avgPrice: dec(p.avgPrice) };
    }

    return { balance, lockedQuote, available: Decimal.max(balance.minus(lockedQuote), 0), holdings };
  }

  /** Throw when quantity x price is below the minimum order value. */
  assertMinNotional(quantity, price) {
    if (dec(quantity).times(price).lt(MIN_NOTIONAL)) {
      throw new TradeError(`Order value must be at least $${MIN_NOTIONAL.toString()}`);
    }
  }

  /**
   * Settle a fill inside an existing transaction: moves cash/coins, charges the fee,
   * records a Transaction row. Caller must already have released this order's own lock
   * (e.g. by marking it FILLED) so availability reflects only other orders.
   */
  async applyFill(tx, { userId, symbol, side, quantity, price, orderType = 'MARKET', orderId = null }) {
    const qty = dec(quantity);
    const px = dec(price);
    if (qty.lte(0)) throw new TradeError('Quantity must be greater than 0');
    if (px.lte(0)) throw new TradeError(`No price data available for ${symbol}`);

    const gross = qty.times(px);
    const fee = gross.times(FEE_RATE);
    const avail = await this.getAvailability(userId, tx);

    let newBalance;
    if (side === 'BUY') {
      const cost = gross.plus(fee);
      if (avail.available.lt(cost)) {
        throw new TradeError(`Insufficient available balance: need $${cost.toFixed(2)}, have $${avail.available.toFixed(2)}`);
      }
      newBalance = avail.balance.minus(cost);

      // Average price is weighted by quantity and includes the fee.

      const existing = await tx.portfolio.findFirst({ where: { userId, symbol } });
      if (existing) {
        const oldQty = dec(existing.quantity);
        const newQty = oldQty.plus(qty);
        const newAvg = oldQty.times(dec(existing.avgPrice)).plus(cost).dividedBy(newQty);
        await tx.portfolio.update({ where: { id: existing.id }, data: { quantity: newQty, avgPrice: newAvg } });
      } else {
        await tx.portfolio.create({ data: { userId, symbol, quantity: qty, avgPrice: cost.dividedBy(qty) } });
      }
    } else if (side === 'SELL') {
      const holding = avail.holdings[symbol];
      if (!holding || holding.available.lt(qty)) {
        throw new TradeError(`Insufficient available ${symbol}: need ${qty.toString()}, have ${holding ? holding.available.toString() : '0'}`);
      }
      newBalance = avail.balance.plus(gross.minus(fee));

      const existing = await tx.portfolio.findFirst({ where: { userId, symbol } });
      // Selling keeps the average price; a position sold down to zero is removed.
      const remaining = dec(existing.quantity).minus(qty);
      if (remaining.lte(0)) await tx.portfolio.delete({ where: { id: existing.id } });
      else await tx.portfolio.update({ where: { id: existing.id }, data: { quantity: remaining } });
    } else {
      throw new TradeError('Side must be BUY or SELL');
    }

    await tx.user.update({ where: { id: userId }, data: { balance: newBalance } });

    const txn = await tx.transaction.create({
      data: {
        userId, symbol, type: side, orderType, price: px, amount: qty, total: gross, fee,
        orderId, status: 'COMPLETED',
      },
    });

    return {
      transactionId: txn.id,
      orderId,
      orderType,
      type: side,
      symbol,
      quantity: qty.toString(),
      price: px.toString(),
      total: gross.toString(),
      fee: fee.toString(),
      newBalance: newBalance.toString(),
      createdAt: txn.createdAt,
    };
  }

  /** Holdings of a user valued at the current market price. */
  async getPortfolio(userId) {
    const portfolio = await prisma.portfolio.findMany({ where: { userId } });
    return portfolio.map((p) => ({
      id: p.id,
      symbol: p.symbol,
      quantity: dec(p.quantity).toString(),
      avgPrice: dec(p.avgPrice).toString(),
      currentPrice: priceService.getPrice(p.symbol).toString(),
      gainLoss: dec(p.quantity).times(priceService.getPrice(p.symbol).minus(dec(p.avgPrice))).toString(),
    }));
  }

  /** Balances, holdings and trading rules in the shape the order panel needs. */
  async getAccount(userId) {
    const a = await this.getAvailability(userId);
    return {
      balance: a.balance.toString(),
      available: a.available.toString(),
      locked: a.lockedQuote.toString(),
      holdings: Object.entries(a.holdings).map(([symbol, h]) => ({
        symbol,
        quantity: h.quantity.toString(),
        available: h.available.toString(),
        locked: h.locked.toString(),
        avgPrice: h.avgPrice.toString(),
      })),
      feeRate: FEE_RATE.toString(),
      minNotional: MIN_NOTIONAL.toString(),
    };
  }

  /** Total cash balance (including funds locked by open orders). */
  async getBalance(userId) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new TradeError('User not found');
    return dec(user.balance).toString();
  }

  /**
   * One page of executed trades, newest first. limit is clamped to 10-20;
   * symbol and type are optional filters.
   */
  async getTransactionsPaginated(userId, options = {}) {
    const page = Math.max(1, Number.parseInt(options.page || 1));
    const limitRaw = Number.parseInt(options.limit || 10);
    const limit = Math.min(20, Math.max(10, limitRaw));
    const skip = (page - 1) * limit;

    const where = {
      userId,
      ...(options.symbol ? { symbol: String(options.symbol) } : {}),
      ...(options.type ? { type: String(options.type) } : {}),
    };

    const [totalCount, rows] = await prisma.$transaction([
      prisma.transaction.count({ where }),
      prisma.transaction.findMany({ where, orderBy: { createdAt: 'desc' }, skip, take: limit }),
    ]);

    return {
      page,
      limit,
      totalCount,
      totalPages: Math.max(1, Math.ceil(totalCount / limit)),
      data: rows.map((t) => ({
        id: t.id,
        symbol: t.symbol,
        type: t.type,
        orderType: t.orderType,
        price: dec(t.price).toString(),
        amount: dec(t.amount).toString(),
        total: dec(t.total).toString(),
        fee: dec(t.fee).toString(),
        status: t.status,
        createdAt: t.createdAt,
      })),
    };
  }
}

export default new TradeService();
