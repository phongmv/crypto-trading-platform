import express from 'express';
import { Server } from 'socket.io';
import http from 'http';
import { PrismaClient } from '@prisma/client';
import priceService from './services/priceService.js';
import tradeService from './services/tradeService.js';
import OrderService from './services/orderService.js';
import authService from './services/authService.js';
import portfolioHealthService from './services/portfolioHealthService.js';
import signalService from './services/signalService.js';
import HealthCheck from './utils/healthCheck.js';
import Decimal from 'decimal.js';
import dotenv from 'dotenv';
import cors from 'cors';
import {
  errorHandler,
  validateMarketOrder,
  validateTrade,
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
const orderService = new OrderService(prisma);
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
 * GET /api/signal
 * AI Market Signal based on BTC/ETH 24h change and volume
 */
app.get('/api/signal', asyncHandler(async (req, res) => {
  const signal = await signalService.getSmartSignal();
  res.json({ success: true, data: signal });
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
 * GET /api/portfolio/:userId/health
 * Get portfolio health check with AI risk assessment
 * - Analyzes portfolio allocation
 * - Provides market trend assessment
 * - AI-powered risk advisory
 * - Results cached for 5 minutes
 */
app.get(
  '/api/portfolio/:userId/health',
  validateUserIdParam,
  asyncHandler(async (req, res) => {
    const { userId } = req.params;
    const parsedUserId = parseInt(userId);

    try {
      // Get current prices from price service
      const currentPrices = priceService.getAllPrices();

      // Get portfolio health analysis
      const health = await portfolioHealthService.getPortfolioHealth(parsedUserId, currentPrices);

      res.json({
        success: true,
        data: health
      });
    } catch (error) {
      console.error('Error getting portfolio health:', error);

      const isGroqKeyError = error.message.includes('GROQ_API_KEY_MISSING');
      const statusCode = isGroqKeyError ? 401 : 500;
      const userMessage = isGroqKeyError
        ? 'API configuration error: Please ensure GROQ_API_KEY is set in server/.env file'
        : error.message || 'Failed to analyze portfolio health';

      res.status(statusCode).json({
        success: false,
        error: userMessage,
        hint: isGroqKeyError ? 'Get your API key from: https://console.groq.com/keys' : undefined
      });
    }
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

    // Invalidate cached portfolio health for this user (data changed)
    portfolioHealthService.clearCache(parsedUserId);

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

    // Emit transaction creation event for real-time Transaction History
    if (result?.transactionId) {
      io.emit('transaction:created', {
        userId: parsedUserId,
        transaction: {
          id: result.transactionId,
          symbol: result.symbol,
          type: result.type,
          orderType: 'MARKET',
          price: result.price,
          amount: result.quantity,
          total: result.total,
          status: 'COMPLETED',
          createdAt: result.createdAt,
        },
      });
    }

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
    const parsedUserId = parseInt(userId);

    const result = await tradeService.executeMarketOrder(
      parsedUserId,
      symbol,
      type,
      new Decimal(amount)
    );

    // Invalidate cached portfolio health for this user (portfolio/balance changes)
    portfolioHealthService.clearCache(parsedUserId);

    // Broadcast order execution to all connected clients
    io.emit('order:executed', {
      type: 'market',
      ...result,
    });

    // Emit transaction creation event for real-time Transaction History
    if (result?.transactionId) {
      io.emit('transaction:created', {
        userId: parsedUserId,
        transaction: {
          id: result.transactionId,
          symbol: result.symbol,
          type: result.type,
          orderType: 'MARKET',
          price: result.price,
          amount: result.quantity,
          total: result.total,
          status: 'COMPLETED',
          createdAt: result.createdAt || new Date().toISOString(),
        },
      });
    }

    res.json({ success: true, data: result });
  })
);


/**
 * Cancel limit order
 */
app.post(
  '/api/orders/:orderId/cancel',
  verifyToken,
  asyncHandler(async (req, res) => {
    const orderId = parseInt(req.params.orderId);
    const userId = parseInt(req.user.id);

    const order = await orderService.cancelOrder(orderId, userId);

    io.emit('order:cancelled', {
      orderId: order.id,
      symbol: order.symbol,
      tradeType: order.tradeType,
      quantity: order.quantity?.toString?.() ?? String(order.quantity ?? ''),
      targetPrice: order.targetPrice?.toString?.() ?? String(order.targetPrice ?? ''),
      condition: order.condition,
      timestamp: new Date().toLocaleTimeString(),
    });

    res.json({ success: true, data: order });
  })
);

/**
 * Set an automatic order (buy/sell when price crosses a threshold)
 * Examples:
 * - SOL ABOVE 94 -> BUY
 * - BTC BELOW 80000 -> SELL
 */
app.post(
  '/api/set-order',
  verifyToken,
  asyncHandler(async (req, res) => {
    const { symbol, tradeType, condition, targetPrice, quantity } = req.body;
    const userId = parseInt(req.user.id);

    // Validate inputs
    if (!symbol || !['BTC', 'ETH', 'SOL'].includes(symbol)) {
      return res.status(400).json({ success: false, error: 'Invalid symbol' });
    }
    if (!tradeType || !['BUY', 'SELL'].includes(tradeType)) {
      return res.status(400).json({ success: false, error: 'Invalid trade type' });
    }
    if (!condition || !['ABOVE', 'BELOW'].includes(condition)) {
      return res.status(400).json({ success: false, error: 'Invalid condition (ABOVE/BELOW)' });
    }

    const parsedTargetPrice = Number(targetPrice);
    const parsedQuantity = Number(quantity);

    if (!Number.isFinite(parsedTargetPrice) || parsedTargetPrice <= 0) {
      return res.status(400).json({ success: false, error: 'Invalid target price' });
    }
    if (!Number.isFinite(parsedQuantity) || parsedQuantity <= 0) {
      return res.status(400).json({ success: false, error: 'Invalid quantity' });
    }

    const order = await orderService.createOrder(
      userId,
      symbol,
      tradeType,
      condition,
      parsedTargetPrice,
      parsedQuantity
    );

    // Immediately evaluate in case the market already matches the condition
    try {
      const current = priceService.getPrice(symbol).toString();
      await orderService.checkAndExecuteOrders(symbol, parseFloat(current));
    } catch (e) {
      console.error('Immediate order evaluation failed:', e?.message || e);
    }

    // Broadcast new order to all clients
    io.emit('order:created', {
      ...order,
    });

    res.status(201).json({
      success: true,
      data: order,
    });
  })
);

/**
 * Debug endpoint - Check database and PendingOrder table
 */
app.get('/api/debug/db-check', asyncHandler(async (req, res) => {
  try {
    // Test database connection
    await prisma.$queryRaw`SELECT 1`;

    // Check if PendingOrder table exists
    const result = await prisma.$queryRaw`
      SELECT COUNT(*) as count FROM information_schema.TABLES 
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'PendingOrder'
    `;

    const tableExists = (result?.[0]?.count || 0) > 0;

    // Try to count orders
    let orderCount = 0;
    let orderError = null;

    if (tableExists) {
      try {
        orderCount = await prisma.pendingOrder.count();
      } catch (e) {
        orderError = e.message;
      }
    }

    res.json({
      success: true,
      database: 'connected',
      pendingOrderTableExists: tableExists,
      orderCount: orderCount,
      error: orderError,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
}));

/**
 * Get user's active orders
 */
app.get(
  '/api/orders',
  verifyToken,
  asyncHandler(async (req, res) => {
    const userId = parseInt(req.user.id);
    const orders = await orderService.getUserOrders(userId);

    res.json({
      success: true,
      data: orders,
    });
  })
);

/**
 * Get order history
 */
app.get(
  '/api/orders/history/:limit?',
  verifyToken,
  asyncHandler(async (req, res) => {
    const userId = parseInt(req.user.id);
    const limit = req.params.limit ? parseInt(req.params.limit) : 50;
    const orders = await orderService.getOrderHistory(userId, limit);

    res.json({
      success: true,
      data: orders,
    });
  })
);


/**
 * Update an order
 */
app.put(
  '/api/orders/:orderId',
  verifyToken,
  asyncHandler(async (req, res) => {
    const orderId = parseInt(req.params.orderId);
    const userId = parseInt(req.user.id);
    const { triggerPrice, targetPrice, quantity } = req.body;

    const order = await orderService.updateOrder(orderId, userId, {
      targetPrice: targetPrice || triggerPrice,
      quantity,
    });

    // Broadcast order update
    io.emit('order:updated', {
      ...order,
    });

    res.json({
      success: true,
      data: order,
    });
  })
);

/**
 * GET /api/transactions
 * Fetch all transactions for the logged-in user
 * Query: page (1..), limit (10..20), symbol (optional), type (BUY/SELL optional)
 */
app.get(
  '/api/transactions',
  verifyToken,
  asyncHandler(async (req, res) => {
    const userId = parseInt(req.user.id);
    const { page, limit, symbol, type } = req.query;

    const result = await tradeService.getTransactionsPaginated(userId, {
      page,
      limit,
      symbol,
      type,
    });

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
   * Handle client request for prices (e.g., after WiFi reconnect)
   */
  socket.on('request:prices', () => {
    console.log(`📡 Client ${socket.id} requested prices`);
    socket.emit('prices:current', priceService.getAllPrices());
  });

  socket.on('disconnect', () => {
    console.log(`🔌 User disconnected: ${socket.id}`);
  });
});

/**
 * Subscribe to price updates from PriceService
 * Broadcast all price updates to all connected Socket.IO clients in real-time
 */
priceService.subscribe((priceUpdate) => {
  // Broadcast to ALL connected clients
  io.emit('prices:update', priceUpdate);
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

    // Set order checker callback
    priceService.setOrderChecker(async (symbol, currentPrice) => {
      try {
        const executedOrders = await orderService.checkAndExecuteOrders(symbol, currentPrice);
        if (executedOrders.length > 0) {
          console.log(`📊 ${executedOrders.length} order(s) executed for ${symbol}`);

          // For each executed order, emit updated portfolio and balance to its user
          for (const order of executedOrders) {
            try {
              // Invalidate cached portfolio health for this user (auto-executed order changes holdings/balance)
              portfolioHealthService.clearCache(order.userId);

              // Fetch updated portfolio for the user
              const updatedPortfolio = await prisma.portfolio.findMany({
                where: { userId: order.userId },
              });

              // Fetch updated balance for the user
              const updatedUser = await prisma.user.findUnique({
                where: { id: order.userId },
              });

              // Emit portfolio update to all connected clients (they can filter by userId)
              io.emit('portfolio:updated', {
                userId: order.userId,
                symbol,
                portfolio: updatedPortfolio,
                balance: updatedUser.balance.toString(),
                executedOrderId: order.id,
              });

              // Also emit order execution event for UI notifications
              io.emit('order:executed', {
                orderId: order.id,
                symbol: order.symbol,
                tradeType: order.tradeType,
                quantity: order.quantity.toString(),
                targetPrice: order.targetPrice ? order.targetPrice.toString() : null,
                condition: order.condition,
              });
            } catch (error) {
              console.error(`Error emitting portfolio update for order ${order.id}:`, error);
            }
          }
        }
      } catch (error) {
        console.error('Error checking and executing orders:', error);
      }
    });

    // Start HTTP server
    server.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
      console.log(`📊 Price service active`);
      console.log(`🤖 Automatic order execution active`);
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
  priceService.close();
  await prisma.$disconnect();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('SIGINT received, shutting down gracefully');
  priceService.close();
  await prisma.$disconnect();
  process.exit(0);
});

startServer();
