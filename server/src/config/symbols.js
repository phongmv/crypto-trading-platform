/**
 * Coins the platform can trade. Single source of truth for the price feed, the market
 * data indicators and the order book. Every coin is quoted against USDT on Binance.
 */
export const SUPPORTED_SYMBOLS = ['BTC', 'ETH', 'SOL', 'XRP', 'ADA', 'DOGE', 'MATIC', 'LINK'];

/** Convert a coin to its Binance pair, e.g. BTC -> BTCUSDT. */
export const toPair = (symbol) => `${symbol}USDT`;
