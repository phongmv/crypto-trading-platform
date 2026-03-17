import { PrismaClient } from '@prisma/client';
import priceService from '../services/priceService.js';
import logger from '../utils/logger.js';

const prisma = new PrismaClient();

/**
 * System health check
 */
export class HealthCheck {
  /**
   * Check database connectivity
   */
  static async checkDatabase() {
    try {
      await prisma.$queryRaw`SELECT 1`;
      return { status: 'healthy', service: 'database' };
    } catch (error) {
      return {
        status: 'unhealthy',
        service: 'database',
        error: error.message,
      };
    }
  }

  /**
   * Check price service
   */
  static checkPriceService() {
    const prices = priceService.getAllPrices();
    const hasAllPrices = prices.BTC !== '0' && prices.ETH !== '0' && prices.SOL !== '0';

    if (hasAllPrices) {
      return { status: 'healthy', service: 'price-service', prices };
    } else {
      return {
        status: 'degraded',
        service: 'price-service',
        message: 'Waiting for price data',
      };
    }
  }

  /**
   * Get all health checks
   */
  static async getHealth() {
    const dbHealth = await HealthCheck.checkDatabase();
    const priceHealth = HealthCheck.checkPriceService();

    const overallStatus =
      dbHealth.status === 'healthy' && priceHealth.status !== 'unhealthy'
        ? 'healthy'
        : 'unhealthy';

    return {
      timestamp: new Date().toISOString(),
      status: overallStatus,
      services: {
        database: dbHealth,
        priceService: priceHealth,
      },
    };
  }

  /**
   * Get metrics
   */
  static async getMetrics() {
    try {
      const [userCount, portfolioCount, transactionCount] = await Promise.all([
        prisma.user.count(),
        prisma.portfolio.count(),
        prisma.transaction.count(),
      ]);

      const prices = priceService.getAllPrices();

      return {
        timestamp: new Date().toISOString(),
        database: {
          users: userCount,
          portfolios: portfolioCount,
          transactions: transactionCount,
        },
        prices,
      };
    } catch (error) {
      logger.error('Error getting metrics:', error);
      throw error;
    }
  }

  /**
   * Get pending orders
   */
  static async getPendingOrders() {
    try {
      const pendingOrders = await prisma.transaction.findMany({
        where: {
          status: 'PENDING',
          orderType: 'LIMIT',
        },
        include: {
          User: {
            select: {
              id: true,
              email: true,
            },
          },
        },
        orderBy: { id: 'asc' },
      });

      return {
        timestamp: new Date().toISOString(),
        count: pendingOrders.length,
        orders: pendingOrders.map((order) => ({
          id: order.id,
          user: order.User.email,
          symbol: order.symbol,
          type: order.type,
          amount: order.amount.toString(),
          triggerPrice: order.price.toString(),
          createdAt: order.createdAt,
        })),
      };
    } catch (error) {
      logger.error('Error getting pending orders:', error);
      throw error;
    }
  }

  /**
   * Get user portfolio summary
   */
  static async getUserPortfolioSummary(userId) {
    try {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        include: {
          Portfolio: true,
          Transaction: true,
        },
      });

      if (!user) {
        return null;
      }

      const prices = priceService.getAllPrices();
      let portfolioValue = 0;
      let totalGainLoss = 0;

      const portfolio = user.Portfolio.map((p) => {
        const currentPrice = prices[p.symbol];
        const avgPrice = parseFloat(p.avgPrice.toString());
        const quantity = parseFloat(p.quantity.toString());
        const position = quantity * parseFloat(currentPrice);
        const gainLoss = (parseFloat(currentPrice) - avgPrice) * quantity;

        portfolioValue += position;
        totalGainLoss += gainLoss;

        return {
          symbol: p.symbol,
          quantity: quantity.toString(),
          avgPrice: avgPrice.toString(),
          currentPrice: currentPrice,
          positionValue: position.toString(),
          gainLoss: gainLoss.toString(),
        };
      });

      const balance = parseFloat(user.balance.toString());
      const totalValue = balance + portfolioValue;

      return {
        userId,
        email: user.email,
        balance: balance.toString(),
        portfolio,
        portfolioValue: portfolioValue.toString(),
        totalValue: totalValue.toString(),
        totalGainLoss: totalGainLoss.toString(),
        portfolioPercentage: (
          ((totalValue - 10000) / 10000) *
          100
        ).toFixed(2),
        transactionCount: user.Transaction.length,
      };
    } catch (error) {
      logger.error('Error getting user portfolio summary:', error);
      throw error;
    }
  }

  /**
   * Get trading statistics
   */
  static async getTradingStats() {
    try {
      const transactions = await prisma.transaction.findMany({
        where: { status: 'COMPLETED' },
      });

      const completedCount = transactions.length;
      const buyCount = transactions.filter((t) => t.type === 'BUY').length;
      const sellCount = transactions.filter((t) => t.type === 'SELL').length;

      const totalVolume = transactions.reduce((sum, t) => {
        return sum + parseFloat(t.amount.toString()) * parseFloat(t.price.toString());
      }, 0);

      const marketOrders = transactions.filter((t) => t.orderType === 'MARKET').length;
      const limitOrders = transactions.filter((t) => t.orderType === 'LIMIT').length;

      const pendingOrders = await prisma.transaction.count({
        where: { status: 'PENDING' },
      });

      return {
        timestamp: new Date().toISOString(),
        completed: {
          total: completedCount,
          buys: buyCount,
          sells: sellCount,
          marketOrders,
          limitOrders,
        },
        pending: pendingOrders,
        totalVolume: totalVolume.toFixed(2),
        averageOrderValue: (totalVolume / (completedCount || 1)).toFixed(2),
      };
    } catch (error) {
      logger.error('Error getting trading stats:', error);
      throw error;
    }
  }
}

export default HealthCheck;

