import express from 'express';
import { Server } from 'socket.io';
import http from 'http';
import { PrismaClient } from '@prisma/client';
import priceService from './services/priceService.js';
import tradeService from './services/tradeService.js';
import authService from './services/authService.js';
import HealthCheck from './utils/healthCheck.js';
import Decimal from 'decimal.js';
import dotenv from 'dotenv';
import cors from 'cors';
import {
  errorHandler,
  validateMarketOrder,
  validateLimitOrder,
  validateTrade,
  validateCancelOrder,
  validateUserIdParam,
  requestLogger,
  corsConfig,
  asyncHandler,
} from './middleware/validation.js';
import {
  verifyToken,
  validateSignup,
  validateLogin,
} from './middleware/authMiddleware.js';

dotenv.config();

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    methods: ['GET', 'POST'],
    credentials: true,
    allowEIO3: true,
  },
  transports: ['websocket', 'polling'],
  allowEIO3: true,
});

const prisma = new PrismaClient();
const PORT = process.env.PORT || 5001;

// Middleware
app.use(cors(corsConfig));
app.use(express.json());
app.use(requestLogger);

// Routes

/**
 * Authentication Routes
 */

/**
 * POST /auth/signup
 * Register a new user with $10,000 starting balance
 */
app.post('/auth/signup', validateSignup, asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const result = await authService.register(email, password);
  res.status(201).json(result);
}));

/**
 * POST /auth/login
 * Login user and return JWT token
 */
app.post('/auth/login', validateLogin, asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const result = await authService.login(email, password);
  res.json(result);
}));

/**
 * GET /auth/verify
 * Verify JWT token and get user data
 */
app.get('/auth/verify', verifyToken, asyncHandler(async (req, res) => {
  const result = await authService.getUserById(req.user.userId);
  res.json(result);
}));

/**
 * Health check endpoint
 */
app.get('/health', asyncHandler(async (req, res) => {
  const health = await HealthCheck.getHealth();
  const statusCode = health.status === 'healthy' ? 200 : 503;
  res.status(statusCode).json(health);
}));

/**
 * Get system metrics
 */
app.get('/api/metrics', asyncHandler(async (req, res) => {
  const metrics = await HealthCheck.getMetrics();
  res.json({ success: true, data: metrics });
}));

/**
 * Get pending orders
 */
app.get('/api/admin/pending-orders', asyncHandler(async (req, res) => {
  const orders = await HealthCheck.getPendingOrders();
  res.json({ success: true, data: orders });
}));

/**
 * Get trading statistics
 */
app.get('/api/admin/trading-stats', asyncHandler(async (req, res) => {
  const stats = await HealthCheck.getTradingStats();
  res.json({ success: true, data: stats });
}));

/**
 * Get user portfolio summary
 */
app.get(
  '/api/portfolio/:userId/summary',
  validateUserIdParam,
  asyncHandler(async (req, res) => {
    const { userId } = req.params;
    const summary = await HealthCheck.getUserPortfolioSummary(parseInt(userId));

    if (!summary) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    res.json({ success: true, data: summary });
  })
);

/**
 * Get current prices
 */
app.get('/api/prices', asyncHandler((req, res) => {
  try {
    const prices = priceService.getAllPrices();
    res.status(200).json(prices);
  } catch (error) {
    console.error('Error getting prices:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get prices: ' + error.message
    });
  }
}));

/**
 * Get user portfolio
 */
app.get(
  '/api/portfolio/:userId',
  validateUserIdParam,
  asyncHandler(async (req, res) => {
    const { userId } = req.params;
    const portfolio = await tradeService.getPortfolio(parseInt(userId));
    res.json({ success: true, data: portfolio });
  })
);

/**
 * Get user balance
 */
app.get(
  '/api/balance/:userId',
  validateUserIdParam,
  asyncHandler(async (req, res) => {
    const { userId } = req.params;
    const balance = await tradeService.getBalance(parseInt(userId));
    res.json({ success: true, balance });
  })
);

/**
 * Get transaction history
 */
app.get(
  '/api/transactions/:userId',
  validateUserIdParam,
  asyncHandler(async (req, res) => {
    const { userId } = req.params;
    const limit = req.query.limit ? parseInt(req.query.limit) : 50;
    const transactions = await tradeService.getTransactionHistory(
      parseInt(userId),
      limit
    );
    res.json({ success: true, data: transactions });
  })
);

/**
 * Execute a trade (BUY or SELL) with full transaction support
 * POST /api/trade
 * Body: { userId, symbol, type, quantity, price }
 * This endpoint ensures:
 * - Balance validation before deduction
 * - Atomic balance and portfolio updates
 * - Accurate decimal calculations using decimal.js
 * - Proper average price calculation for portfolio updates
 */
app.post(
  '/api/trade',
  validateTrade,
  asyncHandler(async (req, res) => {
    const { userId, symbol, type, quantity, price } = req.body;
    const parsedUserId = parseInt(userId);

    const result = await tradeService.executeTrade(
      parsedUserId,
      symbol,
      type,
      new Decimal(quantity),
      new Decimal(price)
    );

    // Fetch updated portfolio for the user
    const updatedPortfolio = await prisma.portfolio.findMany({
      where: { userId: parsedUserId },
    });

    // Broadcast trade execution with updated portfolio to all connected clients
    io.emit('trade:executed', {
      ...result,
      userId: parsedUserId,
      portfolio: updatedPortfolio,
    });

    res.status(201).json({ success: true, data: result });
  })
);

/**
 * Create market order
 */
app.post(
  '/api/orders/market',
  validateMarketOrder,
  asyncHandler(async (req, res) => {
    const { userId, symbol, type, amount } = req.body;

    const result = await tradeService.executeMarketOrder(
      parseInt(userId),
      symbol,
      type,
      new Decimal(amount)
    );

    // Broadcast order execution to all connected clients
    io.emit('order:executed', {
      type: 'market',
      ...result,
    });

    res.json({ success: true, data: result });
  })
);

/**
 * Create limit order
 */
app.post(
  '/api/orders/limit',
  validateLimitOrder,
  asyncHandler(async (req, res) => {
    const { userId, symbol, type, quantity, triggerPrice } = req.body;

    const result = await tradeService.createLimitOrder(
      parseInt(userId),
      symbol,
      type,
      new Decimal(quantity),
      new Decimal(triggerPrice)
    );

    // Broadcast order creation to all connected clients
    io.emit('order:pending', {
      type: 'limit',
      ...result,
    });

    res.json({ success: true, data: result });
  })
);

/**
 * Cancel limit order
 */
app.post(
  '/api/orders/:orderId/cancel',
  validateCancelOrder,
  asyncHandler(async (req, res) => {
    const { orderId } = req.params;
    const { userId } = req.body;

    const result = await tradeService.cancelLimitOrder(
      parseInt(orderId),
      parseInt(userId)
    );

    io.emit('order:cancelled', { orderId: parseInt(orderId) });

    res.json({ success: true, data: result });
  })
);

// Socket.io connections
io.on('connection', (socket) => {
  console.log(`🔗 User connected: ${socket.id}`);

  /**
   * Send current prices to client
   */
  socket.emit('prices:current', priceService.getAllPrices());

  /**
   * Subscribe client to price updates
   */
  const unsubscribe = priceService.subscribe((priceUpdate) => {
    socket.emit('prices:update', priceUpdate);
  });

  /**
   * Handle client request for prices (e.g., after WiFi reconnect)
   */
  socket.on('request:prices', () => {
    console.log(`📡 Client ${socket.id} requested prices`);
    socket.emit('prices:current', priceService.getAllPrices());
  });

  socket.on('disconnect', () => {
    console.log(`🔌 User disconnected: ${socket.id}`);
    unsubscribe();
  });
});

// 404 handler for undefined routes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'Route not found',
    path: req.path,
    method: req.method,
  });
});

// Error handling middleware (must be last)
app.use(errorHandler);

/**
 * Start server
 */
async function startServer() {
  try {
    // Test database connection
    await prisma.$queryRaw`SELECT 1`;
    console.log('✅ Database connected');

    // Start price service
    priceService.start();

    // Start limit order monitoring
    tradeService.startLimitOrderMonitoring();

    // Start HTTP server
    server.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
      console.log(`📊 Price service active`);
      console.log(`💹 Limit order monitoring active`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error.message);
    process.exit(1);
  }
}

/**
 * Handle graceful shutdown
 */
process.on('SIGTERM', async () => {
  console.log('SIGTERM received, shutting down gracefully');
  tradeService.stopLimitOrderMonitoring();
  priceService.close();
  await prisma.$disconnect();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('SIGINT received, shutting down gracefully');
  tradeService.stopLimitOrderMonitoring();
  priceService.close();
  await prisma.$disconnect();
  process.exit(0);
});

startServer();

