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
      const [userCount, portfolioCount] = await Promise.all([
        prisma.user.count(),
        prisma.portfolio.count(),
      ]);

      const prices = priceService.getAllPrices();

      return {
        timestamp: new Date().toISOString(),
        database: {
          users: userCount,
          portfolios: portfolioCount,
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
      // Transaction history removed; pending orders are handled via PendingOrder.
      // This endpoint now returns an empty list to preserve API shape.
      return {
        timestamp: new Date().toISOString(),
        count: 0,
        orders: [],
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
        transactionCount: 0,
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
      // Transaction history removed
      return {
        completedCount: 0,
        buyCount: 0,
        sellCount: 0,
        totalVolume: 0,
        marketOrders: 0,
        limitOrders: 0,
        pendingOrders: 0,
      };
    } catch (error) {
      logger.error('Error getting trading stats:', error);
      throw error;
    }
  }
}

export default HealthCheck;
