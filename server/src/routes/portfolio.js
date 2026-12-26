/**
 * Prices, portfolio, transactions, AI insights and monitoring routes, mounted at /api.
 * Routes with :userId validate the parameter but always use the id from the JWT, so a user
 * can never read somebody else's data.
 */
import { Router } from 'express';
import tradeService from '../services/tradeService.js';
import priceService from '../services/priceService.js';
import portfolioHealthService from '../services/portfolioHealthService.js';
import signalService from '../services/signalService.js';
import HealthCheck from '../utils/healthCheck.js';
import { validateUserIdParam, asyncHandler } from '../middleware/validation.js';
import { verifyToken } from '../middleware/authMiddleware.js';

const router = Router();

/** GET /api/prices (public) -> { BTC: "65000", ... } */
router.get('/prices', asyncHandler((req, res) => {
  const prices = priceService.getAllPrices();
  res.status(200).json(prices);
}));

/** GET /api/signal -> BUY/SELL/HOLD signal for every coin plus an AI explanation */
router.get('/signal', verifyToken, asyncHandler(async (req, res) => {
  const signal = await signalService.getSmartSignal(parseInt(req.user.id));
  res.json({ success: true, data: signal });
}));

/** GET /api/portfolio/:userId -> holdings with current price and gain/loss */
router.get(
  '/portfolio/:userId',
  verifyToken,
  validateUserIdParam,
  asyncHandler(async (req, res) => {
    const userId = parseInt(req.user.id);
    const portfolio = await tradeService.getPortfolio(userId);
    res.json({ success: true, data: portfolio });
  })
);

/** GET /api/portfolio/:userId/summary -> balance, positions and total account value */
router.get(
  '/portfolio/:userId/summary',
  verifyToken,
  validateUserIdParam,
  asyncHandler(async (req, res) => {
    const userId = parseInt(req.user.id);
    const summary = await HealthCheck.getUserPortfolioSummary(userId);
    if (!summary) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }
    res.json({ success: true, data: summary });
  })
);

/** GET /api/portfolio/:userId/health -> risk score, VaR, assessment and suggested actions */
router.get(
  '/portfolio/:userId/health',
  verifyToken,
  validateUserIdParam,
  asyncHandler(async (req, res) => {
    const health = await portfolioHealthService.getPortfolioHealth(parseInt(req.user.id));
    res.json({ success: true, data: health });
  })
);

/** GET /api/balance/:userId -> cash balance in USDT */
router.get(
  '/balance/:userId',
  verifyToken,
  validateUserIdParam,
  asyncHandler(async (req, res) => {
    const userId = parseInt(req.user.id);
    const balance = await tradeService.getBalance(userId);
    res.json({ success: true, balance });
  })
);

/** GET /api/transactions -> executed trades, paginated (page, limit, symbol, type) */
router.get(
  '/transactions',
  verifyToken,
  asyncHandler(async (req, res) => {
    const userId = parseInt(req.user.id);
    const { page, limit, symbol, type } = req.query;
    const result = await tradeService.getTransactionsPaginated(userId, { page, limit, symbol, type });
    res.json({ success: true, data: result });
  })
);

/** GET /api/metrics -> user and portfolio counts, current prices */
router.get('/metrics', verifyToken, asyncHandler(async (req, res) => {
  const metrics = await HealthCheck.getMetrics();
  res.json({ success: true, data: metrics });
}));

/** GET /api/admin/pending-orders -> number of ACTIVE orders per coin */
router.get('/admin/pending-orders', verifyToken, asyncHandler(async (req, res) => {
  const orders = await HealthCheck.getPendingOrders();
  res.json({ success: true, data: orders });
}));

/** GET /api/admin/trading-stats -> platform-wide trade counts and volume */
router.get('/admin/trading-stats', verifyToken, asyncHandler(async (req, res) => {
  const stats = await HealthCheck.getTradingStats();
  res.json({ success: true, data: stats });
}));

/** GET /api/debug/db-check (used by check-db.sh) -> is the schema installed? */
router.get('/debug/db-check', asyncHandler(async (req, res) => {
  const prisma = (await import('../db.js')).default;
  try {
    await prisma.$queryRaw`SELECT 1`;
    const result = await prisma.$queryRaw`
      SELECT COUNT(*) as count FROM information_schema.TABLES
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'PendingOrder'
    `;
    const tableExists = (result?.[0]?.count || 0) > 0;
    let orderCount = 0;
    let orderError = null;
    if (tableExists) {
      try { orderCount = await prisma.pendingOrder.count(); }
      catch (e) { orderError = e.message; }
    }
    res.json({ success: true, database: 'connected', pendingOrderTableExists: tableExists, orderCount, error: orderError });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
}));

export default router;
