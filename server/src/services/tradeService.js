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

          return {
            success: true,
            type: 'BUY',
            symbol,
            quantity: orderQuantity.toString(),
            price: orderPrice.toString(),
            total: totalCost.toString(),
            newBalance: newBalance.toString(),
            createdAt: new Date().toISOString(),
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

          return {
            success: true,
            type: 'SELL',
            symbol,
            quantity: orderQuantity.toString(),
            price: orderPrice.toString(),
            total: proceeds.toString(),
            newBalance: newBalance.toString(),
            createdAt: new Date().toISOString(),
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

          return {
            success: true,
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

          return {
            success: true,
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
}

export default new TradeService();
