/**
 * Main entry points for the trading platform services
 * Use these exports for easy importing in your code
 */

export { default as priceService } from './services/priceService.js';
export { default as tradeService } from './services/tradeService.js';
export { default as logger } from './utils/logger.js';
export { default as HealthCheck } from './utils/healthCheck.js';
export { default as config } from './config/index.js';

// Utilities
export * as helpers from './utils/helpers.js';
export * as constants from './utils/constants.js';

// Middleware
export {
  errorHandler,
  validateMarketOrder,
  validateLimitOrder,
  validateCancelOrder,
  validateUserIdParam,
  requestLogger,
  corsConfig,
  asyncHandler,
} from './middleware/validation.js';

export default {
  priceService: (await import('./services/priceService.js')).default,
  tradeService: (await import('./services/tradeService.js')).default,
  logger: (await import('./utils/logger.js')).default,
  HealthCheck: (await import('./utils/healthCheck.js')).default,
  config: (await import('./config/index.js')).default,
};

