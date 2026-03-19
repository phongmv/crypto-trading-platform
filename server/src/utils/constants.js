/**
 * Supported trading symbols
 */
export const TRADING_SYMBOLS = {
  BTC: 'Bitcoin',
  ETH: 'Ethereum',
  SOL: 'Solana',
  XRP: 'XRP',
  ADA: 'Cardano',
  DOGE: 'Dogecoin',
  MATIC: 'Polygon',
  LINK: 'Chainlink',
};

/**
 * Order types
 */
export const ORDER_TYPES = {
  MARKET: 'MARKET',
  LIMIT: 'LIMIT',
  STOP: 'STOP',
  TRAILING_STOP: 'TRAILING_STOP',
};

/**
 * Trade types
 */
export const TRADE_TYPES = {
  BUY: 'BUY',
  SELL: 'SELL',
};

/**
 * Order statuses
 */
export const ORDER_STATUS = {
  COMPLETED: 'COMPLETED',
  PENDING: 'PENDING',
  CANCELLED: 'CANCELLED',
  REJECTED: 'REJECTED',
  PARTIALLY_FILLED: 'PARTIALLY_FILLED',
};

/**
 * Default starting balance
 */
export const DEFAULT_BALANCE = 10000;

/**
 * Minimum order size (in quote currency)
 */
export const MINIMUM_ORDER_SIZE = 10;

/**
 * Maximum order size (in quote currency)
 */
export const MAXIMUM_ORDER_SIZE = 1000000;

/**
 * Trading fees (in percentage)
 */
export const TRADING_FEES = {
  MAKER: 0.001,  // 0.1%
  TAKER: 0.001,  // 0.1%
};

/**
 * Limit order check interval (in milliseconds)
 */
export const LIMIT_ORDER_CHECK_INTERVAL = 5000; // 5 seconds

/**
 * Price service update interval (in milliseconds)
 */
export const PRICE_UPDATE_INTERVAL = 1000; // 1 second

/**
 * WebSocket reconnection config
 */
export const WS_RECONNECT_CONFIG = {
  initialDelay: 5000,      // 5 seconds
  maxDelay: 300000,        // 5 minutes
  maxAttempts: 10,
};

/**
 * Database transaction timeout (in milliseconds)
 */
export const TX_TIMEOUT = 30000; // 30 seconds

/**
 * Default pagination limit
 */
export const DEFAULT_PAGINATION_LIMIT = 50;

/**
 * Maximum pagination limit
 */
export const MAX_PAGINATION_LIMIT = 1000;

/**
 * Price decimal precision
 */
export const PRICE_PRECISION = 8;

/**
 * Quantity decimal precision
 */
export const QUANTITY_PRECISION = 8;

/**
 * Balance decimal precision
 */
export const BALANCE_PRECISION = 2;

/**
 * Binance WebSocket URL
 */
export const BINANCE_WS_URL = 'wss://stream.binance.com:9443';

/**
 * Binance streams
 */
export const BINANCE_STREAMS = {
  BTC: 'btcusdt@ticker',
  ETH: 'ethusdt@ticker',
  SOL: 'solusdt@ticker',
};

export default {
  TRADING_SYMBOLS,
  ORDER_TYPES,
  TRADE_TYPES,
  ORDER_STATUS,
  DEFAULT_BALANCE,
  MINIMUM_ORDER_SIZE,
  MAXIMUM_ORDER_SIZE,
  TRADING_FEES,
  LIMIT_ORDER_CHECK_INTERVAL,
  PRICE_UPDATE_INTERVAL,
  WS_RECONNECT_CONFIG,
  TX_TIMEOUT,
  DEFAULT_PAGINATION_LIMIT,
  MAX_PAGINATION_LIMIT,
  PRICE_PRECISION,
  QUANTITY_PRECISION,
  BALANCE_PRECISION,
  BINANCE_WS_URL,
  BINANCE_STREAMS,
};

