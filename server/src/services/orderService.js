/**
 * Order management and matching engine for MARKET, LIMIT and STOP orders.
 * ACTIVE orders are mirrored in memory so that a price tick reaches the database only when
 * an order actually triggers.
 */
import Decimal from 'decimal.js';
import tradeService, { FEE_RATE, TradeError } from './tradeService.js';
import priceService from './priceService.js';
import marketDataService from './marketDataService.js';
import { SUPPORTED_SYMBOLS } from '../config/symbols.js';

const SIDES = ['BUY', 'SELL'];
const TYPES = ['MARKET', 'LIMIT', 'STOP'];
const QTY_DECIMALS = 8;

/** Convert any numeric value to decimal.js without losing precision. */
const dec = (v) => new Decimal(v.toString());

/** Trigger direction. LIMIT buys low / sells high; STOP buys on breakout / sells on breakdown. */
function conditionFor(type, side) {
  if (type === 'LIMIT') return side === 'BUY' ? 'BELOW' : 'ABOVE';
  if (type === 'STOP') return side === 'BUY' ? 'ABOVE' : 'BELOW';
  return side === 'BUY' ? 'ABOVE' : 'BELOW';
}

/** Funds to reserve while an order waits: USDT incl. fee for BUY, coins for SELL. */
function lockFor(side, quantity, price) {
  return side === 'BUY' ? dec(quantity).times(price).times(FEE_RATE.plus(1)) : dec(quantity);
}

/** Has the market price reached the order's target? */
function isTriggered(order, price) {
  return order.condition === 'ABOVE' ? price.gte(order.targetPrice) : price.lte(order.targetPrice);
}

/** Convert a database order to JSON; Decimals become strings to keep precision. */
export function serializeOrder(o) {
  const s = (v) => (v == null ? null : v.toString());
  return {
    id: o.id,
    userId: o.userId,
    symbol: o.symbol,
    side: o.tradeType,
    type: o.type,
    condition: o.condition,
    price: s(o.targetPrice),
    quantity: s(o.quantity),
    locked: s(o.locked),
    status: o.status,
    filledPrice: s(o.filledPrice),
    filledAt: o.filledAt,
    fee: s(o.fee),
    rejectReason: o.rejectReason,
    createdAt: o.createdAt,
    updatedAt: o.updatedAt,
  };
}

/** Places, edits, cancels and matches orders. One instance is created in server.js. */
class OrderService {
  /** book: symbol -> (orderId -> order); chains: symbol -> last queued promise. */
  constructor(prisma) {
    this.prisma = prisma;
    this.book = new Map(SUPPORTED_SYMBOLS.map((s) => [s, new Map()]));
    this.chains = new Map();
    this.emit = () => {};
  }

  /** Register (userId, event, payload) => void used to notify the order's owner. */
  setEmitter(fn) {
    this.emit = fn;
  }

  /** Serialize all work on one symbol so a fill can't race with another tick or an edit. */
  withSymbolLock(symbol, fn) {
    const prev = this.chains.get(symbol) || Promise.resolve();
    const run = prev.then(fn, fn);
    this.chains.set(symbol, run.catch(() => {}));
    return run;
  }

  /** Add or replace an ACTIVE order in the in-memory book. */
  bookAdd(order) {
    this.book.get(order.symbol)?.set(order.id, {
      id: order.id,
      userId: order.userId,
      symbol: order.symbol,
      side: order.tradeType,
      type: order.type,
      condition: order.condition,
      targetPrice: dec(order.targetPrice),
      quantity: dec(order.quantity),
    });
  }

  /** Remove an order from the in-memory book. */
  bookRemove(order) {
    this.book.get(order.symbol)?.delete(order.id);
  }

  /** Load all ACTIVE orders from the database when the server starts. */
  async init() {
    // Orders placed before funds were reserved: derive type from condition and reserve now.
    const legacy = await this.prisma.pendingOrder.findMany({ where: { status: 'ACTIVE', locked: 0 } });
    for (const o of legacy) {
      const type = (o.tradeType === 'BUY') === (o.condition === 'BELOW') ? 'LIMIT' : 'STOP';
      await this.prisma.pendingOrder.update({
        where: { id: o.id },
        data: { type, locked: lockFor(o.tradeType, o.quantity, dec(o.targetPrice)) },
      });
    }

    const active = await this.prisma.pendingOrder.findMany({ where: { status: 'ACTIVE' } });
    active.forEach((o) => this.bookAdd(o));
    console.log(`📒 Order book loaded: ${active.length} active order(s)${legacy.length ? `, ${legacy.length} legacy order(s) migrated` : ''}`);
  }

  /** Check that the coin is supported and has live data; returns its market price. */
  async validateSymbol(symbol) {
    if (!SUPPORTED_SYMBOLS.includes(symbol)) throw new TradeError('Invalid symbol');
    const snapshot = await marketDataService.getSnapshot().catch(() => null);
    if (snapshot?.indicators?.[symbol]?.stale) {
      throw new TradeError(`${symbol} trading is suspended: no live market data (pair may be delisted)`);
    }
    const price = priceService.getPrice(symbol);
    if (price.lte(0)) throw new TradeError(`No price data available for ${symbol}`);
    return price;
  }

  /** Turn the user's input (coin quantity or USDT amount) into a coin quantity. */
  resolveQuantity({ side, quantity, quoteAmount }, refPrice) {
    let qty;
    if (quantity != null && quantity !== '') {
      qty = dec(quantity);
    } else if (quoteAmount != null && quoteAmount !== '') {
      // Spending a USDT amount on a buy includes the fee, so the total charged equals the amount.
      const divisor = side === 'BUY' ? refPrice.times(FEE_RATE.plus(1)) : refPrice;
      qty = dec(quoteAmount).dividedBy(divisor);
    } else {
      throw new TradeError('Enter a quantity or an amount');
    }
    qty = qty.toDecimalPlaces(QTY_DECIMALS, Decimal.ROUND_DOWN);
    if (!qty.isFinite() || qty.lte(0)) throw new TradeError('Quantity must be greater than 0');
    return qty;
  }

  /**
   * Place MARKET, LIMIT or STOP. Marketable limits fill immediately at the market price.
   * Returns the order (serialized) and, if it filled, the fill.
   */
  async placeOrder(userId, input) {
    const symbol = String(input.symbol || '').toUpperCase();
    const side = String(input.side || '').toUpperCase();
    const type = String(input.type || '').toUpperCase();
    if (!SIDES.includes(side)) throw new TradeError('Side must be BUY or SELL');
    if (!TYPES.includes(type)) throw new TradeError('Type must be MARKET, LIMIT or STOP');

    const market = await this.validateSymbol(symbol);

    let price = market;
    if (type === 'LIMIT') {
      price = dec(input.price ?? 0);
      if (!price.isFinite() || price.lte(0)) throw new TradeError('Enter a valid limit price');
    }
    if (type === 'STOP') {
      price = dec(input.stopPrice ?? input.price ?? 0);
      if (!price.isFinite() || price.lte(0)) throw new TradeError('Enter a valid stop price');
      if (side === 'BUY' && price.lte(market)) {
        throw new TradeError(`Stop buy price must be above the market price ($${market.toString()})`);
      }
      if (side === 'SELL' && price.gte(market)) {
        throw new TradeError(`Stop sell price must be below the market price ($${market.toString()})`);
      }
    }

    const quantity = this.resolveQuantity({ side, quantity: input.quantity, quoteAmount: input.quoteAmount }, price);
    tradeService.assertMinNotional(quantity, price);

    const marketable = type === 'MARKET' ||
      (type === 'LIMIT' && (side === 'BUY' ? price.gte(market) : price.lte(market)));

    return this.withSymbolLock(symbol, async () => {
      if (marketable) {
        const fillPrice = priceService.getPrice(symbol);
        const result = await this.prisma.$transaction(async (tx) => {
          const order = await tx.pendingOrder.create({
            data: {
              userId, symbol, tradeType: side, type, condition: conditionFor(type, side),
              targetPrice: type === 'LIMIT' ? price : fillPrice, quantity, locked: 0,
              status: 'FILLED', filledPrice: fillPrice, filledAt: new Date(),
            },
          });
          const fill = await tradeService.applyFill(tx, {
            userId, symbol, side, quantity, price: fillPrice, orderType: type, orderId: order.id,
          });
          const updated = await tx.pendingOrder.update({ where: { id: order.id }, data: { fee: dec(fill.fee) } });
          return { order: serializeOrder(updated), fill };
        });
        this.emit(userId, 'order:filled', result);
        return result;
      }

      const order = await this.prisma.$transaction(async (tx) => {
        const locked = lockFor(side, quantity, price);
        await this.assertCanLock(tx, userId, symbol, side, locked);
        return tx.pendingOrder.create({
          data: {
            userId, symbol, tradeType: side, type, condition: conditionFor(type, side),
            targetPrice: price, quantity, locked, status: 'ACTIVE',
          },
        });
      });
      this.bookAdd(order);
      const result = { order: serializeOrder(order), fill: null };
      this.emit(userId, 'order:created', result.order);
      return result;
    });
  }

  /**
   * Throw when the user cannot cover the funds to be locked.
   * extraAvailable: funds the edited order already holds, which it may reuse.
   */
  async assertCanLock(tx, userId, symbol, side, locked, extraAvailable = new Decimal(0)) {
    const avail = await tradeService.getAvailability(userId, tx);
    if (side === 'BUY') {
      const available = avail.available.plus(extraAvailable);
      if (available.lt(locked)) {
        throw new TradeError(`Insufficient available balance: need $${locked.toFixed(2)}, have $${available.toFixed(2)}`);
      }
    } else {
      const available = (avail.holdings[symbol]?.available || new Decimal(0)).plus(extraAvailable);
      if (available.lt(locked)) {
        throw new TradeError(`Insufficient available ${symbol}: need ${locked.toString()}, have ${available.toString()}`);
      }
    }
  }

  /** Load an order, making sure it belongs to the user and is still ACTIVE. */
  async loadOwnedActive(tx, orderId, userId) {
    const order = await tx.pendingOrder.findUnique({ where: { id: orderId } });
    if (!order || order.userId !== userId) throw new TradeError('Order not found');
    if (order.status !== 'ACTIVE') throw new TradeError(`Order is already ${order.status.toLowerCase()}`);
    return order;
  }

  /** Change price and/or quantity of an ACTIVE order and re-lock the right amount. */
  async updateOrder(orderId, userId, { price, quantity }) {
    const current = await this.prisma.pendingOrder.findUnique({ where: { id: orderId } });
    if (!current || current.userId !== userId) throw new TradeError('Order not found');

    return this.withSymbolLock(current.symbol, async () => {
      const updated = await this.prisma.$transaction(async (tx) => {
        const order = await this.loadOwnedActive(tx, orderId, userId);
        const side = order.tradeType;
        const newPrice = price != null && price !== '' ? dec(price) : dec(order.targetPrice);
        const newQty = quantity != null && quantity !== ''
          ? dec(quantity).toDecimalPlaces(QTY_DECIMALS, Decimal.ROUND_DOWN)
          : dec(order.quantity);
        if (!newPrice.isFinite() || newPrice.lte(0)) throw new TradeError('Enter a valid price');
        if (!newQty.isFinite() || newQty.lte(0)) throw new TradeError('Quantity must be greater than 0');
        tradeService.assertMinNotional(newQty, newPrice);

        const market = priceService.getPrice(order.symbol);
        if (isTriggered({ condition: order.condition, targetPrice: newPrice }, market)) {
          throw new TradeError(`That price would trigger immediately at the market price ($${market.toString()}) — cancel and place a market order instead`);
        }

        const locked = lockFor(side, newQty, newPrice);
        await this.assertCanLock(tx, userId, order.symbol, side, locked, dec(order.locked));
        return tx.pendingOrder.update({
          where: { id: orderId },
          data: { targetPrice: newPrice, quantity: newQty, locked },
        });
      });
      this.bookAdd(updated);
      const result = serializeOrder(updated);
      this.emit(userId, 'order:updated', result);
      return result;
    });
  }

  /** Cancel an ACTIVE order; setting locked to 0 releases the reserved funds. */
  async cancelOrder(orderId, userId) {
    const current = await this.prisma.pendingOrder.findUnique({ where: { id: orderId } });
    if (!current || current.userId !== userId) throw new TradeError('Order not found');

    return this.withSymbolLock(current.symbol, async () => {
      const { count } = await this.prisma.pendingOrder.updateMany({
        where: { id: orderId, userId, status: 'ACTIVE' },
        data: { status: 'CANCELLED', locked: 0 },
      });
      if (count === 0) throw new TradeError('Order is no longer active');
      const order = await this.prisma.pendingOrder.findUnique({ where: { id: orderId } });
      this.bookRemove(order);
      const result = serializeOrder(order);
      this.emit(userId, 'order:cancelled', result);
      return result;
    });
  }

  /** Cancel all ACTIVE orders of a user, optionally for one coin only. */
  async cancelAll(userId, symbol) {
    const where = { userId, status: 'ACTIVE', ...(symbol ? { symbol } : {}) };
    const orders = await this.prisma.pendingOrder.findMany({ where, select: { id: true } });
    const results = [];
    for (const { id } of orders) {
      try {
        results.push(await this.cancelOrder(id, userId));
      } catch {
        // Filled or cancelled concurrently — nothing to do.
      }
    }
    return results;
  }

  /** List open orders, or finished ones (filled, cancelled, rejected). */
  async getOrders(userId, status = 'open', limit = 100) {
    const where = status === 'open'
      ? { userId, status: 'ACTIVE' }
      : { userId, status: { not: 'ACTIVE' } };
    const orders = await this.prisma.pendingOrder.findMany({
      where,
      orderBy: status === 'open' ? { createdAt: 'desc' } : { updatedAt: 'desc' },
      take: Math.min(200, Math.max(1, limit)),
    });
    return orders.map(serializeOrder);
  }

  /**
   * Called on every price tick. Only touches memory unless an order actually triggers.
   */
  checkOrders(symbol, rawPrice) {
    const orders = this.book.get(symbol);
    if (!orders || orders.size === 0) return Promise.resolve([]);
    const price = dec(rawPrice);
    if (price.lte(0)) return Promise.resolve([]);
    const hasTrigger = [...orders.values()].some((o) => isTriggered(o, price));
    if (!hasTrigger) return Promise.resolve([]);

    return this.withSymbolLock(symbol, async () => {
      const triggered = [...orders.values()].filter((o) => isTriggered(o, price));
      const results = [];
      for (const o of triggered) {
        results.push(await this.fillOrder(o, price));
      }
      return results.filter(Boolean);
    });
  }

  /**
   * Execute a triggered order in one database transaction. If settlement fails, the
   * order is marked REJECTED with the reason.
   */
  async fillOrder(bookOrder, marketPrice) {
    // Resting limits fill at their own price; stops fill at the market price that triggered them.
    const fillPrice = bookOrder.type === 'LIMIT' ? bookOrder.targetPrice : marketPrice;

    try {
      const result = await this.prisma.$transaction(async (tx) => {
        const { count } = await tx.pendingOrder.updateMany({
          where: { id: bookOrder.id, status: 'ACTIVE' },
          data: { status: 'FILLED', locked: 0, filledPrice: fillPrice, filledAt: new Date() },
        });
        if (count === 0) return null;

        const fill = await tradeService.applyFill(tx, {
          userId: bookOrder.userId, symbol: bookOrder.symbol, side: bookOrder.side,
          quantity: bookOrder.quantity, price: fillPrice, orderType: bookOrder.type, orderId: bookOrder.id,
        });
        const order = await tx.pendingOrder.update({ where: { id: bookOrder.id }, data: { fee: dec(fill.fee) } });
        return { order: serializeOrder(order), fill };
      });

      this.bookRemove(bookOrder);
      if (result) {
        console.log(`✅ Order ${bookOrder.id} filled: ${bookOrder.side} ${bookOrder.quantity} ${bookOrder.symbol} @ ${fillPrice}`);
        this.emit(bookOrder.userId, 'order:filled', result);
      }
      return result;
    } catch (error) {
      // The fill rolled back; reject instead of retrying on every tick forever.
      const reason = String(error?.message || error).slice(0, 255);
      await this.prisma.pendingOrder.updateMany({
        where: { id: bookOrder.id, status: 'ACTIVE' },
        data: { status: 'REJECTED', locked: 0, rejectReason: reason },
      });
      this.bookRemove(bookOrder);
      const order = await this.prisma.pendingOrder.findUnique({ where: { id: bookOrder.id } });
      console.warn(`⚠️  Order ${bookOrder.id} rejected: ${reason}`);
      this.emit(bookOrder.userId, 'order:rejected', serializeOrder(order));
      return null;
    }
  }
}

export default OrderService;
