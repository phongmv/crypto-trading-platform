/**
 * Error handling middleware
 */
export const errorHandler = (err, req, res, next) => {
  console.error('Error:', err.message);

  // Prisma validation errors
  if (err.code === 'P2002') {
    return res.status(409).json({
      success: false,
      error: 'Unique constraint violation',
      field: err.meta?.target?.[0],
    });
  }

  // Prisma not found errors
  if (err.code === 'P2025') {
    return res.status(404).json({
      success: false,
      error: 'Resource not found',
    });
  }

  // Validation errors
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      error: 'Validation error',
      details: err.details,
    });
  }

  // Generic error
  res.status(err.status || 500).json({
    success: false,
    error: err.message || 'Internal server error',
  });
};

/**
 * Validation middleware for market orders
 */
export const validateMarketOrder = (req, res, next) => {
  const { userId, symbol, type, amount } = req.body;

  if (!userId || !Number.isInteger(userId) || userId <= 0) {
    return res.status(400).json({
      success: false,
      error: 'Invalid userId',
    });
  }

  if (!['BTC', 'ETH', 'SOL', 'XRP', 'ADA', 'DOGE', 'MATIC', 'LINK'].includes(symbol)) {
    return res.status(400).json({
      success: false,
      error: 'Invalid symbol. Must be BTC, ETH, SOL, XRP, ADA, DOGE, MATIC, or LINK',
    });
  }

  if (!['BUY', 'SELL'].includes(type)) {
    return res.status(400).json({
      success: false,
      error: 'Invalid type. Must be BUY or SELL',
    });
  }

  if (!amount || isNaN(amount) || parseFloat(amount) <= 0) {
    return res.status(400).json({
      success: false,
      error: 'Invalid amount. Must be a positive number',
    });
  }

  next();
};

/**
 * Validation middleware for limit orders
 */
export const validateLimitOrder = (req, res, next) => {
  const { userId, symbol, type, quantity, triggerPrice } = req.body;

  if (!userId || !Number.isInteger(userId) || userId <= 0) {
    return res.status(400).json({
      success: false,
      error: 'Invalid userId',
    });
  }

  if (!['BTC', 'ETH', 'SOL', 'XRP', 'ADA', 'DOGE', 'MATIC', 'LINK'].includes(symbol)) {
    return res.status(400).json({
      success: false,
      error: 'Invalid symbol. Must be BTC, ETH, SOL, XRP, ADA, DOGE, MATIC, or LINK',
    });
  }

  if (!['BUY', 'SELL'].includes(type)) {
    return res.status(400).json({
      success: false,
      error: 'Invalid type. Must be BUY or SELL',
    });
  }

  if (!quantity || isNaN(quantity) || parseFloat(quantity) <= 0) {
    return res.status(400).json({
      success: false,
      error: 'Invalid quantity. Must be a positive number',
    });
  }

  if (!triggerPrice || isNaN(triggerPrice) || parseFloat(triggerPrice) <= 0) {
    return res.status(400).json({
      success: false,
      error: 'Invalid triggerPrice. Must be a positive number',
    });
  }

  next();
};

/**
 * Validation middleware for trade endpoint (BUY/SELL)
 */
export const validateTrade = (req, res, next) => {
  const { userId, symbol, type, quantity, price } = req.body;

  if (!userId || !Number.isInteger(userId) || userId <= 0) {
    return res.status(400).json({
      success: false,
      error: 'Invalid userId',
    });
  }

  if (!['BTC', 'ETH', 'SOL', 'XRP', 'ADA', 'DOGE', 'MATIC', 'LINK'].includes(symbol)) {
    return res.status(400).json({
      success: false,
      error: 'Invalid symbol. Must be BTC, ETH, SOL, XRP, ADA, DOGE, MATIC, or LINK',
    });
  }

  if (!['BUY', 'SELL'].includes(type)) {
    return res.status(400).json({
      success: false,
      error: 'Invalid type. Must be BUY or SELL',
    });
  }

  if (!quantity || isNaN(quantity) || parseFloat(quantity) <= 0) {
    return res.status(400).json({
      success: false,
      error: 'Invalid quantity. Must be a positive number',
    });
  }

  if (!price || isNaN(price) || parseFloat(price) <= 0) {
    return res.status(400).json({
      success: false,
      error: 'Invalid price. Must be a positive number',
    });
  }

  next();
};

/**
 * Validation middleware for cancel order
 */
export const validateCancelOrder = (req, res, next) => {
  const { orderId } = req.params;
  const { userId } = req.body;

  if (!orderId || !Number.isInteger(parseInt(orderId)) || parseInt(orderId) <= 0) {
    return res.status(400).json({
      success: false,
      error: 'Invalid orderId',
    });
  }

  if (!userId || !Number.isInteger(userId) || userId <= 0) {
    return res.status(400).json({
      success: false,
      error: 'Invalid userId',
    });
  }

  next();
};

/**
 * Validation middleware for user ID in params
 */
export const validateUserIdParam = (req, res, next) => {
  const { userId } = req.params;

  if (!userId || !Number.isInteger(parseInt(userId)) || parseInt(userId) <= 0) {
    return res.status(400).json({
      success: false,
      error: 'Invalid userId',
    });
  }

  next();
};

/**
 * Request logging middleware
 */
export const requestLogger = (req, res, next) => {
  const startTime = Date.now();

  res.on('finish', () => {
    const duration = Date.now() - startTime;
    console.log(
      `${req.method} ${req.path} - ${res.statusCode} - ${duration}ms`
    );
  });

  next();
};

/**
 * CORS middleware configuration
 */
export const corsConfig = {
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  credentials: true,
  optionsSuccessStatus: 200,
};

/**
 * Safe async handler wrapper
 */
export const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

export default {
  errorHandler,
  validateMarketOrder,
  validateLimitOrder,
  validateTrade,
  validateCancelOrder,
  validateUserIdParam,
  requestLogger,
  corsConfig,
  asyncHandler,
};

