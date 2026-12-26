import priceService from '../services/priceService.js';
import logger from '../utils/logger.js';
import prisma from '../db.js';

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
   * Number of ACTIVE orders in total and per coin (no user data).
   */
  static async getPendingOrders() {
    const groups = await prisma.pendingOrder.groupBy({
      by: ['symbol'],
      where: { status: 'ACTIVE' },
      _count: { _all: true },
    });
    return {
      timestamp: new Date().toISOString(),
      count: groups.reduce((n, g) => n + g._count._all, 0),
      bySymbol: Object.fromEntries(groups.map((g) => [g.symbol, g._count._all])),
    };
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
          _count: { select: { Transaction: true } },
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
        transactionCount: user._count.Transaction,
      };
    } catch (error) {
      logger.error('Error getting user portfolio summary:', error);
      throw error;
    }
  }

  /**
   * Platform-wide trading statistics, aggregated by the database.
   */
  static async getTradingStats() {
    const [bySide, byOrderType, pendingOrders] = await Promise.all([
      prisma.transaction.groupBy({ by: ['type'], _count: { _all: true }, _sum: { total: true } }),
      prisma.transaction.groupBy({ by: ['orderType'], _count: { _all: true } }),
      prisma.pendingOrder.count({ where: { status: 'ACTIVE' } }),
    ]);
    const side = (type) => bySide.find((g) => g.type === type)?._count._all || 0;
    const orders = (type) => byOrderType.find((g) => g.orderType === type)?._count._all || 0;
    return {
      completedCount: side('BUY') + side('SELL'),
      buyCount: side('BUY'),
      sellCount: side('SELL'),
      totalVolume: bySide.reduce((sum, g) => sum + Number(g._sum.total || 0), 0),
      marketOrders: orders('MARKET'),
      limitOrders: orders('LIMIT'),
      stopOrders: orders('STOP'),
      pendingOrders,
    };
  }
}

export default HealthCheck;
