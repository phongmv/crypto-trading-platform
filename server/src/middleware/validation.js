/**
 * Shared Express middleware: error handling, parameter validation, logging and CORS.
 */
/**
 * Last middleware: turn any thrown error into JSON.
 * Prisma P2002 (duplicate) -> 409, P2025 (not found) -> 404, otherwise err.status or 500.
 */
export const errorHandler = (err, req, res, next) => {
  console.error('Error:', err.message);

  if (err.code === 'P2002') {
    return res.status(409).json({ success: false, error: 'Unique constraint violation', field: err.meta?.target?.[0] });
  }

  if (err.code === 'P2025') {
    return res.status(404).json({ success: false, error: 'Resource not found' });
  }

  res.status(err.status || 500).json({ success: false, error: err.message || 'Internal server error' });
};

/** Reject requests whose :userId is not a positive integer. */
export const validateUserIdParam = (req, res, next) => {
  const { userId } = req.params;
  if (!userId || !Number.isInteger(parseInt(userId)) || parseInt(userId) <= 0) {
    return res.status(400).json({ success: false, error: 'Invalid userId' });
  }
  next();
};

/** Log method, path, status and duration of every request. */
export const requestLogger = (req, res, next) => {
  const startTime = Date.now();
  res.on('finish', () => {
    console.log(`${req.method} ${req.path} - ${res.statusCode} - ${Date.now() - startTime}ms`);
  });
  next();
};

/** Only the configured front-end origin may call the API from a browser. */
export const corsConfig = {
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  credentials: true,
  optionsSuccessStatus: 200,
};

/** Wrap an async handler so a rejected promise reaches errorHandler. */
export const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};
