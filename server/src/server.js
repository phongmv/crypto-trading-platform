/**
 * Server entry point: wires Express, Socket.IO, the services and the price feed together.
 * Order of start-up: validate config -> connect DB -> load open orders -> start prices -> listen.
 */
import express from 'express';
import { Server } from 'socket.io';
import http from 'http';
import cors from 'cors';
import config from './config/index.js';
import prisma from './db.js';
import priceService from './services/priceService.js';
import OrderService from './services/orderService.js';
import authService from './services/authService.js';
import portfolioHealthService from './services/portfolioHealthService.js';
import HealthCheck from './utils/healthCheck.js';
import { errorHandler, requestLogger, corsConfig, asyncHandler } from './middleware/validation.js';
import authRoutes from './routes/auth.js';
import createOrderRoutes from './routes/orders.js';
import portfolioRoutes from './routes/portfolio.js';
import translateRoutes from './routes/translate.js';

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: config.server.clientUrl,
    methods: ['GET', 'POST'],
    credentials: true,
  },
  transports: ['websocket', 'polling'],
  allowEIO3: true,
});

const orderService = new OrderService(prisma);
const PORT = config.server.port;
/** Name of the private Socket.IO room of one user. */
const userRoom = (userId) => `user:${userId}`;

// Private events go only to the owner's sockets; prices are the only broadcast.
orderService.setEmitter((userId, event, payload) => {
  const room = io.to(userRoom(userId));
  room.emit(event, payload);

  if (event === 'order:filled') {
    const { fill } = payload;
    portfolioHealthService.clearCache(userId);
    room.emit('transaction:created', {
      userId,
      transaction: {
        id: fill.transactionId, symbol: fill.symbol, type: fill.type, orderType: fill.orderType,
        price: fill.price, amount: fill.quantity, total: fill.total, fee: fill.fee,
        status: 'COMPLETED', createdAt: fill.createdAt,
      },
    });
  }
  room.emit('account:updated', { userId });
});

app.use(cors(corsConfig));
app.use(express.json());
app.use(requestLogger);

app.use('/auth', authRoutes);
app.use('/api', createOrderRoutes(orderService));
app.use('/api', portfolioRoutes);
app.use('/api', translateRoutes);

/** GET /health - 200 when the database is reachable, otherwise 503. */
app.get('/health', asyncHandler(async (req, res) => {
  const health = await HealthCheck.getHealth();
  res.status(health.status === 'healthy' ? 200 : 503).json(health);
}));

/**
 * Socket.IO: every client receives prices; a client that sends a valid JWT through
 * 'auth' also joins its private room and receives its own order and account events.
 */
io.on('connection', (socket) => {
  socket.emit('prices:current', priceService.getAllPrices());

  socket.on('request:prices', () => {
    socket.emit('prices:current', priceService.getAllPrices());
  });

  // Leave any previous user's room first, so switching accounts never leaks events.
  socket.on('auth', async (token) => {
    for (const room of socket.rooms) {
      if (room.startsWith('user:')) socket.leave(room);
    }
    try {
      const decoded = await authService.verifyToken(String(token || ''));
      const userId = decoded?.id ?? decoded?.userId;
      if (!userId) throw new Error('Invalid token payload');
      socket.join(userRoom(userId));
      socket.emit('auth:ok', { userId });
    } catch (e) {
      socket.emit('auth:error', { error: e.message });
    }
  });

  socket.on('auth:logout', () => {
    for (const room of socket.rooms) {
      if (room.startsWith('user:')) socket.leave(room);
    }
  });
});

/** Broadcast every price tick to all connected clients. */
priceService.subscribe((priceUpdate) => {
  io.emit('prices:update', priceUpdate);
});

/** Unknown route -> 404 JSON. */
app.use((req, res) => {
  res.status(404).json({ success: false, error: 'Route not found', path: req.path, method: req.method });
});

app.use(errorHandler);

/** Start everything in dependency order; exit with code 1 if any step fails. */
async function startServer() {
  if (!config.validate()) process.exit(1);
  try {
    await prisma.$queryRaw`SELECT 1`;
    console.log('Database connected');

    await orderService.init();
    priceService.start();
    priceService.setOrderChecker((symbol, price) => {
      orderService.checkOrders(symbol, price).catch((e) => console.error('Order check failed:', e.message));
    });

    server.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
}

/** Close external connections before the process ends (Ctrl+C or docker stop). */
async function shutdown(signal) {
  console.log(`${signal} received, shutting down gracefully`);
  priceService.close();
  await prisma.$disconnect();
  process.exit(0);
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

startServer();
