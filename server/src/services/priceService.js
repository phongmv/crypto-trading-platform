import WebSocket from 'ws';
import Decimal from 'decimal.js';
import config from '../config/index.js';
import { SUPPORTED_SYMBOLS, toPair } from '../config/symbols.js';

const { restUrl, wsUrl, reconnectInterval, maxReconnectDelay, restFallbackInterval, staleAfter } = config.binance;

// Binance pair -> coin, e.g. BTCUSDT -> BTC
const PAIR_TO_SYMBOL = Object.fromEntries(SUPPORTED_SYMBOLS.map((s) => [toPair(s), s]));

/**
 * Keeps the latest price of every supported coin in memory.
 * Source: Binance ticker WebSocket, with REST polling as a fallback when the socket is silent.
 */
class PriceService {
  constructor() {
    this.prices = Object.fromEntries(SUPPORTED_SYMBOLS.map((s) => [s, new Decimal(0)]));
    this.ws = null;
    this.subscribers = [];
    this.orderChecker = null; // (symbol, price) => void, set by server.js
    this.reconnectAttempts = 0;
    this.reconnectTimer = null;
    this.restTimer = null;
    this.lastTickAt = 0; // time of the last WebSocket price
    this.closed = false;
  }

  /** Seed prices once over REST, open the WebSocket and arm the REST fallback. */
  start() {
    this.closed = false;
    this.seedFromRest();
    this.connect();
    this.restTimer = setInterval(() => {
      if (Date.now() - this.lastTickAt > staleAfter) this.seedFromRest();
    }, restFallbackInterval);
  }

  /**
   * External API: GET https://api.binance.com/api/v3/ticker/price?symbols=[...]
   * Fetches the last price of all pairs in one call. Failures are ignored: the next
   * poll or WebSocket tick supplies the price.
   */
  async seedFromRest() {
    try {
      const pairs = encodeURIComponent(JSON.stringify(Object.keys(PAIR_TO_SYMBOL)));
      const res = await fetch(`${restUrl}/ticker/price?symbols=${pairs}`);
      if (!res.ok) return;
      for (const { symbol, price } of await res.json()) this.setPrice(symbol, price);
    } catch {
      // Network error: retried by the fallback timer.
    }
  }

  /**
   * External API: Binance combined stream wss://stream.binance.com:9443/stream
   * Subscribes to <pair>@ticker for every coin; Binance pushes about one tick per second.
   */
  connect() {
    const streams = Object.keys(PAIR_TO_SYMBOL).map((p) => `${p.toLowerCase()}@ticker`).join('/');
    this.ws = new WebSocket(`${wsUrl}/stream?streams=${streams}`);

    this.ws.on('open', () => {
      console.log('Connected to Binance WebSocket');
      this.reconnectAttempts = 0;
    });
    this.ws.on('message', (data) => this.handleMessage(data));
    this.ws.on('error', (error) => console.error('Binance WebSocket error:', error.message));
    this.ws.on('close', () => this.reconnect());
  }

  /** Parse one ticker message; data.s is the pair and data.c the last price. */
  handleMessage(raw) {
    try {
      const { data } = JSON.parse(raw);
      if (!data?.s) return;
      this.lastTickAt = Date.now();
      this.setPrice(data.s, data.c);
    } catch (error) {
      console.error('Error parsing WebSocket message:', error.message);
    }
  }

  /** Reconnect with exponential backoff, capped at maxReconnectDelay. */
  reconnect() {
    if (this.closed) return;
    const delay = Math.min(reconnectInterval * 2 ** this.reconnectAttempts, maxReconnectDelay);
    this.reconnectAttempts++;
    console.log(`Binance WebSocket closed, reconnecting in ${delay}ms (attempt ${this.reconnectAttempts})`);
    this.reconnectTimer = setTimeout(() => this.connect(), delay);
  }

  /** Store a price received for a Binance pair and tell everyone who is listening. */
  setPrice(pair, rawPrice) {
    const symbol = PAIR_TO_SYMBOL[pair];
    if (!symbol) return;
    const price = new Decimal(rawPrice);
    if (price.lte(0)) return;
    this.prices[symbol] = price;
    this.notifySubscribers({ symbol, price: price.toString() });
  }

  /** Current price of a coin as a Decimal; 0 when no price has arrived yet. */
  getPrice(symbol) {
    return this.prices[symbol] || new Decimal(0);
  }

  /** All current prices as strings: { BTC: "65000.1", ... }. */
  getAllPrices() {
    return Object.fromEntries(Object.entries(this.prices).map(([s, p]) => [s, p.toString()]));
  }

  /** Register a listener for { symbol, price } updates. Returns an unsubscribe function. */
  subscribe(callback) {
    this.subscribers.push(callback);
    return () => {
      this.subscribers = this.subscribers.filter((cb) => cb !== callback);
    };
  }

  /** Pass one price update to every subscriber, then to the pending-order checker. */
  notifySubscribers(priceUpdate) {
    for (const callback of this.subscribers) {
      try {
        callback(priceUpdate);
      } catch (error) {
        console.error('Error in price subscriber:', error.message);
      }
    }
    this.orderChecker?.(priceUpdate.symbol, priceUpdate.price);
  }

  /** Set the callback that matches pending orders against each new price. */
  setOrderChecker(callback) {
    this.orderChecker = callback;
  }

  /** Stop all timers and close the WebSocket without reconnecting. */
  close() {
    this.closed = true;
    clearInterval(this.restTimer);
    clearTimeout(this.reconnectTimer);
    this.ws?.close();
  }
}

export default new PriceService();
