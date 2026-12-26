import dotenv from 'dotenv';

dotenv.config();

/**
 * Central application configuration, read once from environment variables (.env).
 */
const config = {
  // Server configuration
  server: {
    port: parseInt(process.env.PORT || '5001'),
    nodeEnv: process.env.NODE_ENV || 'development',
    clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  },

  // Database configuration
  database: {
    url: process.env.DATABASE_URL,
    maxConnections: parseInt(process.env.DB_MAX_CONNECTIONS || '10'),
  },

  // JWT configuration
  jwt: {
    secret: process.env.JWT_SECRET || 'dev-secret-key',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  },

  // Trading configuration
  trading: {
    defaultBalance: 10000,
    minOrderSize: 5,
    maxOrderSize: 1000000,
    takerFee: 0.001,
    makerFee: 0.001,
  },

  // Binance market data (public endpoints, no API key required)
  binance: {
    restUrl: 'https://api.binance.com/api/v3',
    wsUrl: 'wss://stream.binance.com:9443',
    reconnectInterval: 5000, // first retry delay; doubles on each failure
    maxReconnectDelay: 60000,
    restFallbackInterval: 2000, // how often to check whether the REST fallback is needed
    staleAfter: 5000, // no WebSocket tick for this long -> poll REST
  },

  // Logging configuration
  logging: {
    level: process.env.LOG_LEVEL || 'info',
    format: process.env.LOG_FORMAT || 'json',
  },

  /** Check required settings; logs each problem and returns false if any is missing. */
  validate: function() {
    const errors = [];

    if (!this.database.url) {
      errors.push('DATABASE_URL is not set');
    }

    if (process.env.NODE_ENV === 'production') {
      if (!process.env.JWT_SECRET) {
        errors.push('JWT_SECRET is required in production');
      }
    }

    if (errors.length > 0) {
      console.error('Configuration errors:');
      errors.forEach((err) => console.error(`  - ${err}`));
      return false;
    }

    return true;
  },

  // Utility method to check if running in development
  isDevelopment: () => config.server.nodeEnv === 'development',

  // Utility method to check if running in production
  isProduction: () => config.server.nodeEnv === 'production',
};

export default config;

