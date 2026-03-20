import { PrismaClient } from '@prisma/client';
import Decimal from 'decimal.js';
import priceService from './priceService.js';

const prisma = new PrismaClient();

class TradeService {
  constructor() {
    // No background polling here; automatic orders are handled by OrderService.
  }

  /**
   * Execute a trade (BUY or SELL)
   * Atomicity: balance check → deduction → portfolio update
   */
  async executeTrade(userId, symbol, type, quantity, price) {
    try {
      if (new Decimal(quantity).lte(0)) {
        throw new Error('Quantity must be greater than 0');
      }

      if (new Decimal(price).lte(0)) {
        throw new Error('Price must be greater than 0');
      }

      const result = await prisma.$transaction(async (tx) => {
        const user = await tx.user.findUnique({ where: { id: userId } });
        if (!user) throw new Error('User not found');

        const userBalance = new Decimal(user.balance.toString());
        const orderQuantity = new Decimal(quantity.toString());
        const orderPrice = new Decimal(price.toString());
        const totalCost = orderQuantity.times(orderPrice);

        if (type === 'BUY') {
          if (userBalance.lt(totalCost)) {
            throw new Error('Insufficient balance for this trade');
          }

          const newBalance = userBalance.minus(totalCost);
          await tx.user.update({ where: { id: userId }, data: { balance: newBalance } });

          const existingPortfolio = await tx.portfolio.findFirst({ where: { userId, symbol } });
          if (existingPortfolio) {
            const oldQuantity = new Decimal(existingPortfolio.quantity.toString());
            const oldAvgPrice = new Decimal(existingPortfolio.avgPrice.toString());
            const newQuantity = oldQuantity.plus(orderQuantity);
            const newAvgPrice = oldQuantity
              .times(oldAvgPrice)
              .plus(orderQuantity.times(orderPrice))
              .dividedBy(newQuantity);

            await tx.portfolio.update({
              where: { id: existingPortfolio.id },
              data: { quantity: newQuantity, avgPrice: newAvgPrice },
            });
          } else {
            await tx.portfolio.create({
              data: { userId, symbol, quantity: orderQuantity, avgPrice: orderPrice },
            });
          }

          const txn = await tx.transaction.create({
            data: {
              userId,
              symbol,
              type: 'BUY',
              orderType: 'MARKET',
              price: orderPrice,
              amount: orderQuantity,
              total: totalCost,
              status: 'COMPLETED',
            },
          });

          return {
            success: true,
            transactionId: txn.id,
            type: 'BUY',
            symbol,
            quantity: orderQuantity.toString(),
            price: orderPrice.toString(),
            total: totalCost.toString(),
            newBalance: newBalance.toString(),
            createdAt: txn.createdAt,
          };
        }

        if (type === 'SELL') {
          const portfolio = await tx.portfolio.findFirst({ where: { userId, symbol } });
          if (!portfolio) throw new Error(`No ${symbol} in portfolio to sell`);

          const portfolioQuantity = new Decimal(portfolio.quantity.toString());
          if (portfolioQuantity.lt(orderQuantity)) {
            throw new Error(`Insufficient ${symbol} quantity`);
          }

          const proceeds = orderQuantity.times(orderPrice);
          const newBalance = userBalance.plus(proceeds);

          await tx.user.update({ where: { id: userId }, data: { balance: newBalance } });

          const newQuantity = portfolioQuantity.minus(orderQuantity);
          if (newQuantity.isZero()) {
            await tx.portfolio.delete({ where: { id: portfolio.id } });
          } else {
            await tx.portfolio.update({ where: { id: portfolio.id }, data: { quantity: newQuantity } });
          }

          const txn = await tx.transaction.create({
            data: {
              userId,
              symbol,
              type: 'SELL',
              orderType: 'MARKET',
              price: orderPrice,
              amount: orderQuantity,
              total: proceeds,
              status: 'COMPLETED',
            },
          });

          return {
            success: true,
            transactionId: txn.id,
            type: 'SELL',
            symbol,
            quantity: orderQuantity.toString(),
            price: orderPrice.toString(),
            total: proceeds.toString(),
            newBalance: newBalance.toString(),
            createdAt: txn.createdAt,
          };
        }

        throw new Error('Invalid trade type. Must be BUY or SELL');
      });

      return result;
    } catch (error) {
      console.error('Trade execution error:', error.message);
      throw error;
    }
  }

  /**
   * Execute a market order (used by /api/orders/market)
   */
  async executeMarketOrder(userId, symbol, type, amount) {
    try {
      const currentPrice = priceService.getPrice(symbol);
      if (currentPrice.isZero()) throw new Error(`No price data available for ${symbol}`);

      if (new Decimal(amount).lte(0)) throw new Error('Amount must be greater than 0');

      const result = await prisma.$transaction(async (tx) => {
        const user = await tx.user.findUnique({ where: { id: userId } });
        if (!user) throw new Error('User not found');

        const userBalance = new Decimal(user.balance.toString());
        const orderAmount = new Decimal(amount);
        const orderPrice = currentPrice;
        const totalCost = orderAmount.times(orderPrice);

        if (type === 'BUY') {
          if (userBalance.lt(totalCost)) throw new Error('Insufficient balance for this order');

          const newBalance = userBalance.minus(totalCost);
          await tx.user.update({ where: { id: userId }, data: { balance: newBalance } });

          const existingPortfolio = await tx.portfolio.findFirst({ where: { userId, symbol } });
          if (existingPortfolio) {
            const existingQuantity = new Decimal(existingPortfolio.quantity.toString());
            const existingAvgPrice = new Decimal(existingPortfolio.avgPrice.toString());
            const newQuantity = existingQuantity.plus(orderAmount);
            const newAvgPrice = existingQuantity
              .times(existingAvgPrice)
              .plus(orderAmount.times(orderPrice))
              .dividedBy(newQuantity);

            await tx.portfolio.update({
              where: { id: existingPortfolio.id },
              data: { quantity: newQuantity, avgPrice: newAvgPrice },
            });
          } else {
            await tx.portfolio.create({
              data: { userId, symbol, quantity: orderAmount, avgPrice: orderPrice },
            });
          }

          const txn = await tx.transaction.create({
            data: {
              userId,
              symbol,
              type: 'BUY',
              orderType: 'MARKET',
              price: orderPrice,
              amount: orderAmount,
              total: totalCost,
              status: 'COMPLETED',
            },
          });

          return {
            success: true,
            transactionId: txn.id,
            type: 'BUY',
            symbol,
            quantity: orderAmount.toString(),
            price: orderPrice.toString(),
            total: totalCost.toString(),
            newBalance: newBalance.toString(),
          };
        }

        if (type === 'SELL') {
          const portfolio = await tx.portfolio.findFirst({ where: { userId, symbol } });
          if (!portfolio) throw new Error(`No ${symbol} in portfolio to sell`);

          const portfolioQuantity = new Decimal(portfolio.quantity.toString());
          if (portfolioQuantity.lt(orderAmount)) {
            throw new Error(`Insufficient ${symbol} quantity. Available: ${portfolioQuantity.toString()}`);
          }

          const proceeds = orderAmount.times(orderPrice);
          const newBalance = userBalance.plus(proceeds);

          await tx.user.update({ where: { id: userId }, data: { balance: newBalance } });

          const newQuantity = portfolioQuantity.minus(orderAmount);
          if (newQuantity.isZero()) {
            await tx.portfolio.delete({ where: { id: portfolio.id } });
          } else {
            await tx.portfolio.update({ where: { id: portfolio.id }, data: { quantity: newQuantity } });
          }

          const txn = await tx.transaction.create({
            data: {
              userId,
              symbol,
              type: 'SELL',
              orderType: 'MARKET',
              price: orderPrice,
              amount: orderAmount,
              total: proceeds,
              status: 'COMPLETED',
            },
          });

          return {
            success: true,
            transactionId: txn.id,
            type: 'SELL',
            symbol,
            quantity: orderAmount.toString(),
            price: orderPrice.toString(),
            total: proceeds.toString(),
            newBalance: newBalance.toString(),
          };
        }

        throw new Error('Invalid type. Must be BUY or SELL');
      });

      return result;
    } catch (error) {
      console.error('Market order execution error:', error.message);
      throw error;
    }
  }

  /**
   * Get user portfolio
   */
  async getPortfolio(userId) {
    try {
      const portfolio = await prisma.portfolio.findMany({ where: { userId } });
      return portfolio.map((p) => ({
        id: p.id,
        symbol: p.symbol,
        quantity: new Decimal(p.quantity.toString()).toString(),
        avgPrice: new Decimal(p.avgPrice.toString()).toString(),
        currentPrice: priceService.getPrice(p.symbol).toString(),
        gainLoss: new Decimal(p.quantity.toString())
          .times(priceService.getPrice(p.symbol).minus(p.avgPrice.toString()))
          .toString(),
      }));
    } catch (error) {
      console.error('Error getting portfolio:', error.message);
      throw error;
    }
  }

  /**
   * Get user balance
   */
  async getBalance(userId) {
    try {
      const user = await prisma.user.findUnique({ where: { id: userId } });
      if (!user) throw new Error('User not found');
      return new Decimal(user.balance.toString()).toString();
    } catch (error) {
      console.error('Error getting balance:', error.message);
      throw error;
    }
  }

  /**
   * Paginated transactions for Transaction History UI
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
      prisma.transaction.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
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
        price: new Decimal(t.price.toString()).toString(),
        amount: new Decimal(t.amount.toString()).toString(),
        total: new Decimal(t.total.toString()).toString(),
        status: t.status,
        createdAt: t.createdAt,
      })),
    };
  }
}

export default new TradeService();
