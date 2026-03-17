import { PrismaClient } from '@prisma/client';
import Decimal from 'decimal.js';
import priceService from './priceService.js';

const prisma = new PrismaClient();

class TradeService {
  constructor() {
    this.limitOrderCheckInterval = 5000; // Check limit orders every 5 seconds
    this.limitOrderCheckTimer = null;
  }

  /**
   * Execute a trade (BUY or SELL) with full transaction support
   * This ensures atomicity: balance check → deduction → portfolio update → transaction record
   */
  async executeTrade(userId, symbol, type, quantity, price) {
    try {
      // Validate inputs
      if (new Decimal(quantity).lte(0)) {
        throw new Error('Quantity must be greater than 0');
      }

      if (new Decimal(price).lte(0)) {
        throw new Error('Price must be greater than 0');
      }

      // Use Prisma transaction to ensure atomicity
      const result = await prisma.$transaction(async (tx) => {
        // Step 1: Get user
        const user = await tx.user.findUnique({
          where: { id: userId },
        });

        if (!user) {
          throw new Error('User not found');
        }

        const userBalance = new Decimal(user.balance.toString());
        const orderQuantity = new Decimal(quantity.toString());
        const orderPrice = new Decimal(price.toString());
        const totalCost = orderQuantity.times(orderPrice);

        if (type === 'BUY') {
          // Step 2: Check if user has enough balance
          if (userBalance.lt(totalCost)) {
            throw new Error(
              `Insufficient balance. Required: ${totalCost.toString()}, Available: ${userBalance.toString()}`
            );
          }

          // Step 3: Deduct balance from User table
          const newBalance = userBalance.minus(totalCost);
          await tx.user.update({
            where: { id: userId },
            data: { balance: newBalance },
          });

          // Step 4: Upsert Portfolio - Create or Update with correct avgPrice calculation
          const existingPortfolio = await tx.portfolio.findFirst({
            where: {
              userId,
              symbol,
            },
          });

          if (existingPortfolio) {
            // If symbol exists, recalculate avgPrice using formula:
            // ((oldQty * oldAvg) + (newQty * currentPrice)) / (oldQty + newQty)
            const oldQuantity = new Decimal(existingPortfolio.quantity.toString());
            const oldAvgPrice = new Decimal(existingPortfolio.avgPrice.toString());

            const newQuantity = oldQuantity.plus(orderQuantity);
            const newAvgPrice = oldQuantity
              .times(oldAvgPrice)
              .plus(orderQuantity.times(orderPrice))
              .dividedBy(newQuantity);

            await tx.portfolio.update({
              where: { id: existingPortfolio.id },
              data: {
                quantity: newQuantity,
                avgPrice: newAvgPrice,
              },
            });
          } else {
            // Create new portfolio entry
            await tx.portfolio.create({
              data: {
                userId,
                symbol,
                quantity: orderQuantity,
                avgPrice: orderPrice,
              },
            });
          }

          // Step 5: Create a record in Transaction table
          const transaction = await tx.transaction.create({
            data: {
              userId,
              symbol,
              type: 'BUY',
              orderType: 'MARKET',
              price: orderPrice,
              amount: orderQuantity,
              status: 'COMPLETED',
            },
          });

          return {
            success: true,
            transactionId: transaction.id,
            type: 'BUY',
            symbol,
            quantity: orderQuantity.toString(),
            price: orderPrice.toString(),
            total: totalCost.toString(),
            newBalance: newBalance.toString(),
            createdAt: transaction.createdAt,
          };
        } else if (type === 'SELL') {
          // Step 2: Check if user has enough portfolio
          const portfolio = await tx.portfolio.findFirst({
            where: {
              userId,
              symbol,
            },
          });

          if (!portfolio) {
            throw new Error(`No ${symbol} in portfolio to sell`);
          }

          const portfolioQuantity = new Decimal(portfolio.quantity.toString());

          if (portfolioQuantity.lt(orderQuantity)) {
            throw new Error(
              `Insufficient ${symbol} quantity. Required: ${orderQuantity.toString()}, Available: ${portfolioQuantity.toString()}`
            );
          }

          // Step 3: Add proceeds to User balance
          const proceeds = orderQuantity.times(orderPrice);
          const newBalance = userBalance.plus(proceeds);

          await tx.user.update({
            where: { id: userId },
            data: { balance: newBalance },
          });

          // Step 4: Update Portfolio
          const newQuantity = portfolioQuantity.minus(orderQuantity);

          if (newQuantity.isZero()) {
            // Delete portfolio entry if quantity becomes 0
            await tx.portfolio.delete({
              where: { id: portfolio.id },
            });
          } else {
            await tx.portfolio.update({
              where: { id: portfolio.id },
              data: { quantity: newQuantity },
            });
          }

          // Step 5: Create a record in Transaction table
          const transaction = await tx.transaction.create({
            data: {
              userId,
              symbol,
              type: 'SELL',
              orderType: 'MARKET',
              price: orderPrice,
              amount: orderQuantity,
              status: 'COMPLETED',
            },
          });

          return {
            success: true,
            transactionId: transaction.id,
            type: 'SELL',
            symbol,
            quantity: orderQuantity.toString(),
            price: orderPrice.toString(),
            total: proceeds.toString(),
            newBalance: newBalance.toString(),
            createdAt: transaction.createdAt,
          };
        } else {
          throw new Error('Invalid trade type. Must be BUY or SELL');
        }
      });

      return result;
    } catch (error) {
      console.error('Trade execution error:', error.message);
      throw error;
    }
  }

  /**
   * Start monitoring limit orders
   */
  startLimitOrderMonitoring() {
    this.limitOrderCheckTimer = setInterval(() => {
      this.checkAndExecuteLimitOrders();
    }, this.limitOrderCheckInterval);
    console.log('✅ Limit order monitoring started');
  }

  /**
   * Stop monitoring limit orders
   */
  stopLimitOrderMonitoring() {
    if (this.limitOrderCheckTimer) {
      clearInterval(this.limitOrderCheckTimer);
      console.log('⏹️  Limit order monitoring stopped');
    }
  }

  /**
   * Execute a market order
   * Market orders execute immediately at current market price
   */
  async executeMarketOrder(userId, symbol, type, amount) {
    try {
      // Get current price from cache
      const currentPrice = priceService.getPrice(symbol);

      if (currentPrice.isZero()) {
        throw new Error(`No price data available for ${symbol}`);
      }

      // Validate amount
      if (new Decimal(amount).lte(0)) {
        throw new Error('Amount must be greater than 0');
      }

      // Use Prisma transaction to ensure atomicity
      const result = await prisma.$transaction(async (tx) => {
        // Get user
        const user = await tx.user.findUnique({
          where: { id: userId },
        });

        if (!user) {
          throw new Error('User not found');
        }

        const userBalance = new Decimal(user.balance.toString());
        const orderAmount = new Decimal(amount);
        const orderPrice = currentPrice;
        const totalCost = orderAmount.times(orderPrice);

        if (type === 'BUY') {
          // Validate balance for buy order
          if (userBalance.lt(totalCost)) {
            throw new Error('Insufficient balance for this order');
          }

          // Create transaction record
          const transaction = await tx.transaction.create({
            data: {
              userId,
              symbol,
              type: 'BUY',
              orderType: 'MARKET',
              price: orderPrice,
              amount: orderAmount,
              status: 'COMPLETED',
            },
          });

          // Update user balance
          const newBalance = userBalance.minus(totalCost);
          await tx.user.update({
            where: { id: userId },
            data: { balance: newBalance },
          });

          // Update or create portfolio
          const existingPortfolio = await tx.portfolio.findFirst({
            where: {
              userId,
              symbol,
            },
          });

          if (existingPortfolio) {
            // Calculate new average price
            const existingQuantity = new Decimal(
              existingPortfolio.quantity.toString()
            );
            const existingAvgPrice = new Decimal(
              existingPortfolio.avgPrice.toString()
            );

            const newQuantity = existingQuantity.plus(orderAmount);
            const newAvgPrice = existingQuantity
              .times(existingAvgPrice)
              .plus(orderAmount.times(orderPrice))
              .dividedBy(newQuantity);

            await tx.portfolio.update({
              where: { id: existingPortfolio.id },
              data: {
                quantity: newQuantity,
                avgPrice: newAvgPrice,
              },
            });
          } else {
            // Create new portfolio entry
            await tx.portfolio.create({
              data: {
                userId,
                symbol,
                quantity: orderAmount,
                avgPrice: orderPrice,
              },
            });
          }

          return {
            success: true,
            transactionId: transaction.id,
            type: 'BUY',
            symbol,
            quantity: orderAmount.toString(),
            price: orderPrice.toString(),
            total: totalCost.toString(),
            newBalance: newBalance.toString(),
          };
        } else if (type === 'SELL') {
          // Check if user has enough portfolio
          const portfolio = await tx.portfolio.findFirst({
            where: {
              userId,
              symbol,
            },
          });

          if (!portfolio) {
            throw new Error(`No ${symbol} in portfolio to sell`);
          }

          const portfolioQuantity = new Decimal(portfolio.quantity.toString());

          if (portfolioQuantity.lt(orderAmount)) {
            throw new Error(
              `Insufficient ${symbol} quantity. Available: ${portfolioQuantity.toString()}`
            );
          }

          // Create transaction record
          const transaction = await tx.transaction.create({
            data: {
              userId,
              symbol,
              type: 'SELL',
              orderType: 'MARKET',
              price: orderPrice,
              amount: orderAmount,
              status: 'COMPLETED',
            },
          });

          // Update user balance
          const proceeds = orderAmount.times(orderPrice);
          const newBalance = userBalance.plus(proceeds);

          await tx.user.update({
            where: { id: userId },
            data: { balance: newBalance },
          });

          // Update portfolio
          const newQuantity = portfolioQuantity.minus(orderAmount);

          if (newQuantity.isZero()) {
            // Delete portfolio entry if quantity is 0
            await tx.portfolio.delete({
              where: { id: portfolio.id },
            });
          } else {
            await tx.portfolio.update({
              where: { id: portfolio.id },
              data: { quantity: newQuantity },
            });
          }

          return {
            success: true,
            transactionId: transaction.id,
            type: 'SELL',
            symbol,
            quantity: orderAmount.toString(),
            price: orderPrice.toString(),
            total: proceeds.toString(),
            newBalance: newBalance.toString(),
          };
        }
      });

      return result;
    } catch (error) {
      console.error('Market order execution error:', error.message);
      throw error;
    }
  }

  /**
   * Create a limit order
   * Limit orders are saved with PENDING status and executed when price condition is met
   */
  async createLimitOrder(userId, symbol, type, quantity, triggerPrice) {
    try {
      // Validate inputs
      if (new Decimal(quantity).lte(0)) {
        throw new Error('Quantity must be greater than 0');
      }

      if (new Decimal(triggerPrice).lte(0)) {
        throw new Error('Trigger price must be greater than 0');
      }

      const result = await prisma.$transaction(async (tx) => {
        // Get user
        const user = await tx.user.findUnique({
          where: { id: userId },
        });

        if (!user) {
          throw new Error('User not found');
        }

        // For BUY limit orders, reserve funds
        if (type === 'BUY') {
          const userBalance = new Decimal(user.balance.toString());
          const estimatedCost = new Decimal(quantity).times(triggerPrice);

          if (userBalance.lt(estimatedCost)) {
            throw new Error('Insufficient balance to place this limit order');
          }
        }

        // For SELL limit orders, check portfolio
        if (type === 'SELL') {
          const portfolio = await tx.portfolio.findFirst({
            where: { userId, symbol },
          });

          if (!portfolio) {
            throw new Error(`No ${symbol} in portfolio`);
          }

          const quantity_decimal = new Decimal(quantity);
          const portfolioQuantity = new Decimal(portfolio.quantity.toString());

          if (portfolioQuantity.lt(quantity_decimal)) {
            throw new Error(
              `Insufficient ${symbol} quantity. Available: ${portfolioQuantity.toString()}`
            );
          }
        }

        // Create limit order with PENDING status
        const transaction = await tx.transaction.create({
          data: {
            userId,
            symbol,
            type,
            orderType: 'LIMIT',
            price: new Decimal(triggerPrice),
            amount: new Decimal(quantity),
            status: 'PENDING',
          },
        });

        return {
          success: true,
          orderId: transaction.id,
          type,
          symbol,
          quantity: quantity.toString(),
          triggerPrice: triggerPrice.toString(),
          status: 'PENDING',
          createdAt: transaction.createdAt || new Date().toISOString(),
        };
      });

      return result;
    } catch (error) {
      console.error('Limit order creation error:', error.message);
      throw error;
    }
  }

  /**
   * Check and execute pending limit orders
   * This is called periodically to monitor price changes
   */
  async checkAndExecuteLimitOrders() {
    try {
      const pendingOrders = await prisma.transaction.findMany({
        where: {
          status: 'PENDING',
          orderType: 'LIMIT',
        },
        include: {
          User: true,
        },
      });

      for (const order of pendingOrders) {
        const currentPrice = priceService.getPrice(order.symbol);

        if (currentPrice.isZero()) {
          continue; // Skip if no price data
        }

        const triggerPrice = new Decimal(order.price.toString());
        const shouldExecute =
          (order.type === 'BUY' && currentPrice.lte(triggerPrice)) ||
          (order.type === 'SELL' && currentPrice.gte(triggerPrice));

        if (shouldExecute) {
          await this.executeLimitOrder(order.id, currentPrice);
        }
      }
    } catch (error) {
      console.error('Error checking limit orders:', error.message);
    }
  }

  /**
   * Execute a specific limit order at current price
   */
  async executeLimitOrder(orderId, executionPrice) {
    try {
      const result = await prisma.$transaction(async (tx) => {
        // Get the order
        const order = await tx.transaction.findUnique({
          where: { id: orderId },
        });

        if (!order || order.status !== 'PENDING') {
          return null;
        }

        const user = await tx.user.findUnique({
          where: { id: order.userId },
        });

        if (!user) {
          throw new Error('User not found');
        }

        const userBalance = new Decimal(user.balance.toString());
        const orderAmount = new Decimal(order.amount.toString());
        const orderPrice = executionPrice;
        const totalCost = orderAmount.times(orderPrice);

        if (order.type === 'BUY') {
          // Validate balance
          if (userBalance.lt(totalCost)) {
            throw new Error('Insufficient balance at execution time');
          }

          // Update transaction status
          await tx.transaction.update({
            where: { id: orderId },
            data: { status: 'COMPLETED' },
          });

          // Update user balance
          const newBalance = userBalance.minus(totalCost);
          await tx.user.update({
            where: { id: order.userId },
            data: { balance: newBalance },
          });

          // Update or create portfolio
          const existingPortfolio = await tx.portfolio.findFirst({
            where: {
              userId: order.userId,
              symbol: order.symbol,
            },
          });

          if (existingPortfolio) {
            const existingQuantity = new Decimal(
              existingPortfolio.quantity.toString()
            );
            const existingAvgPrice = new Decimal(
              existingPortfolio.avgPrice.toString()
            );

            const newQuantity = existingQuantity.plus(orderAmount);
            const newAvgPrice = existingQuantity
              .times(existingAvgPrice)
              .plus(orderAmount.times(orderPrice))
              .dividedBy(newQuantity);

            await tx.portfolio.update({
              where: { id: existingPortfolio.id },
              data: {
                quantity: newQuantity,
                avgPrice: newAvgPrice,
              },
            });
          } else {
            await tx.portfolio.create({
              data: {
                userId: order.userId,
                symbol: order.symbol,
                quantity: orderAmount,
                avgPrice: orderPrice,
              },
            });
          }

          return {
            orderId,
            type: 'BUY',
            symbol: order.symbol,
            quantity: orderAmount.toString(),
            executionPrice: orderPrice.toString(),
            total: totalCost.toString(),
          };
        } else if (order.type === 'SELL') {
          const portfolio = await tx.portfolio.findFirst({
            where: {
              userId: order.userId,
              symbol: order.symbol,
            },
          });

          if (!portfolio) {
            throw new Error(`No ${order.symbol} in portfolio at execution time`);
          }

          const portfolioQuantity = new Decimal(portfolio.quantity.toString());

          if (portfolioQuantity.lt(orderAmount)) {
            throw new Error('Insufficient quantity at execution time');
          }

          // Update transaction status
          await tx.transaction.update({
            where: { id: orderId },
            data: { status: 'COMPLETED' },
          });

          // Update user balance
          const proceeds = orderAmount.times(orderPrice);
          const newBalance = userBalance.plus(proceeds);

          await tx.user.update({
            where: { id: order.userId },
            data: { balance: newBalance },
          });

          // Update portfolio
          const newQuantity = portfolioQuantity.minus(orderAmount);

          if (newQuantity.isZero()) {
            await tx.portfolio.delete({
              where: { id: portfolio.id },
            });
          } else {
            await tx.portfolio.update({
              where: { id: portfolio.id },
              data: { quantity: newQuantity },
            });
          }

          return {
            orderId,
            type: 'SELL',
            symbol: order.symbol,
            quantity: orderAmount.toString(),
            executionPrice: orderPrice.toString(),
            total: proceeds.toString(),
          };
        }
      });

      if (result) {
        console.log(`✅ Limit order ${orderId} executed:`, result);
      }

      return result;
    } catch (error) {
      console.error(`Error executing limit order ${orderId}:`, error.message);
      throw error;
    }
  }

  /**
   * Get user portfolio
   */
  async getPortfolio(userId) {
    try {
      const portfolio = await prisma.portfolio.findMany({
        where: { userId },
      });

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
      const user = await prisma.user.findUnique({
        where: { id: userId },
      });

      if (!user) {
        throw new Error('User not found');
      }

      return new Decimal(user.balance.toString()).toString();
    } catch (error) {
      console.error('Error getting balance:', error.message);
      throw error;
    }
  }

  /**
   * Get transaction history
   */
  async getTransactionHistory(userId, limit = 50) {
    try {
      const transactions = await prisma.transaction.findMany({
        where: { userId },
        orderBy: { id: 'desc' },
        take: limit,
      });

      return transactions.map((t) => ({
        id: t.id,
        symbol: t.symbol,
        type: t.type,
        orderType: t.orderType,
        price: new Decimal(t.price.toString()).toString(),
        amount: new Decimal(t.amount.toString()).toString(),
        status: t.status,
      }));
    } catch (error) {
      console.error('Error getting transaction history:', error.message);
      throw error;
    }
  }

  /**
   * Cancel a pending limit order
   */
  async cancelLimitOrder(orderId, userId) {
    try {
      const result = await prisma.$transaction(async (tx) => {
        const order = await tx.transaction.findUnique({
          where: { id: orderId },
        });

        if (!order) {
          throw new Error('Order not found');
        }

        if (order.userId !== userId) {
          throw new Error('Unauthorized');
        }

        if (order.status !== 'PENDING') {
          throw new Error('Only pending orders can be cancelled');
        }

        await tx.transaction.update({
          where: { id: orderId },
          data: { status: 'CANCELLED' },
        });

        return {
          success: true,
          orderId,
          message: 'Order cancelled successfully',
        };
      });

      return result;
    } catch (error) {
      console.error('Error cancelling order:', error.message);
      throw error;
    }
  }
}

export default new TradeService();

