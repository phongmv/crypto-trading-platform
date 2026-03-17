import dotenv from 'dotenv';

dotenv.config();

const config = {
  // Server configuration
  server: {
    port: parseInt(process.env.PORT || '5000'),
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
    minOrderSize: 10,
    maxOrderSize: 1000000,
    takerFee: 0.001,
    makerFee: 0.001,
    limitOrderCheckInterval: 5000, // 5 seconds
  },

  // Price service configuration
  priceService: {
    reconnectInterval: 5000,
    maxReconnectAttempts: 10,
    symbols: ['BTC', 'ETH', 'SOL'],
  },

  // Binance API configuration
  binance: {
    apiKey: process.env.BINANCE_API_KEY || '',
    apiSecret: process.env.BINANCE_API_SECRET || '',
    wsUrl: 'wss://stream.binance.com:9443',
  },

  // Logging configuration
  logging: {
    level: process.env.LOG_LEVEL || 'info',
    format: process.env.LOG_FORMAT || 'json',
  },

  // Validation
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

