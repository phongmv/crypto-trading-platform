/**
 * Technical indicators computed from 200 hourly Binance candles per coin.
 * Used by Smart Signal, Portfolio Health and the delisted-pair check when placing orders.
 */
import config from '../config/index.js';
import { SUPPORTED_SYMBOLS as SYMBOLS, toPair } from '../config/symbols.js';

const KLINES_URL = `${config.binance.restUrl}/klines`;
const CACHE_TTL = 5 * 60 * 1000;
const STALE_AFTER_MS = 3 * 60 * 60 * 1000;

/** Arithmetic mean. */
const mean = (arr) => arr.reduce((a, b) => a + b, 0) / arr.length;

/** Sample standard deviation. */
function stdDev(arr) {
  const m = mean(arr);
  return Math.sqrt(arr.reduce((s, x) => s + (x - m) ** 2, 0) / (arr.length - 1));
}

/** Simple moving average of the last `period` values; null when data is too short. */
function sma(values, period) {
  if (values.length < period) return null;
  return mean(values.slice(-period));
}

/** Relative Strength Index (0-100) with Wilder's smoothing; null when data is too short. */
function rsi(closes, period = 14) {
  if (closes.length <= period) return null;
  let gain = 0;
  let loss = 0;
  for (let i = 1; i <= period; i++) {
    const d = closes[i] - closes[i - 1];
    if (d >= 0) gain += d; else loss -= d;
  }
  let avgGain = gain / period;
  let avgLoss = loss / period;
  for (let i = period + 1; i < closes.length; i++) {
    const d = closes[i] - closes[i - 1];
    avgGain = (avgGain * (period - 1) + Math.max(d, 0)) / period;
    avgLoss = (avgLoss * (period - 1) + Math.max(-d, 0)) / period;
  }
  if (avgLoss === 0) return 100;
  return 100 - 100 / (1 + avgGain / avgLoss);
}

/** Hourly log returns keyed by candle open time, so two coins can be aligned. */
function logReturns(candles) {
  const out = new Map();
  for (let i = 1; i < candles.length; i++) {
    out.set(candles[i].openTime, Math.log(candles[i].close / candles[i - 1].close));
  }
  return out;
}

/** Pearson correlation over the hours both coins have; null below 30 shared points. */
function correlation(retA, retB) {
  const xs = [];
  const ys = [];
  for (const [t, a] of retA) {
    if (retB.has(t)) { xs.push(a); ys.push(retB.get(t)); }
  }
  if (xs.length < 30) return null;
  const mx = mean(xs);
  const my = mean(ys);
  let num = 0, dx = 0, dy = 0;
  for (let i = 0; i < xs.length; i++) {
    num += (xs[i] - mx) * (ys[i] - my);
    dx += (xs[i] - mx) ** 2;
    dy += (ys[i] - my) ** 2;
  }
  return dx && dy ? num / Math.sqrt(dx * dy) : null;
}

/** Percentage change from one price to another; null without a start price. */
const pctChange = (from, to) => (from ? ((to - from) / from) * 100 : null);
/** Round to d decimals; null for missing or non-finite values. */
const round = (x, d = 2) => (x == null || !Number.isFinite(x) ? null : Number(x.toFixed(d)));

/** Fetches candles and caches one indicator snapshot for all coins. */
class MarketDataService {
  /** cache: last snapshot; inflight: request in progress, shared by concurrent callers. */
  constructor() {
    this.cache = null;
    this.inflight = null;
  }

  /**
   * External API: GET https://api.binance.com/api/v3/klines (interval=1h, limit=200).
   * Each row is an array: [0] open time, [4] close price, [6] close time.
   */
  async fetchCandles(symbol) {
    const resp = await fetch(`${KLINES_URL}?symbol=${toPair(symbol)}&interval=1h&limit=200`);
    if (!resp.ok) throw new Error(`Binance klines ${resp.status} for ${symbol}`);
    const rows = await resp.json();
    return rows.map((r) => ({ openTime: r[0], close: Number(r[4]), closeTime: r[6] }));
  }

  /**
   * Trend, RSI, 24h/7d change, daily volatility and BTC correlation of one coin.
   * Coins without a recent candle (delisted pairs) are returned as { stale: true }.
   */
  computeIndicators(symbol, candles, btcReturns) {
    const last = candles[candles.length - 1];
    if (!last || Date.now() - last.closeTime > STALE_AFTER_MS) {
      return { symbol, stale: true };
    }

    const closes = candles.map((c) => c.close);
    const price = last.close;
    const sma20 = sma(closes, 20);
    const sma50 = sma(closes, 50);
    const returns = logReturns(candles);
    const dailyVol = stdDev([...returns.values()]) * Math.sqrt(24) * 100;

    let trend = 'SIDEWAYS';
    if (sma20 && sma50) {
      if (price > sma50 && sma20 > sma50) trend = 'UP';
      else if (price < sma50 && sma20 < sma50) trend = 'DOWN';
    }

    return {
      symbol,
      stale: false,
      price,
      sma20: round(sma20, 6),
      sma50: round(sma50, 6),
      trend,
      rsi14: round(rsi(closes)),
      change24h: round(pctChange(closes[closes.length - 25], price)),
      change7d: round(pctChange(closes[closes.length - 169], price)),
      dailyVolatility: round(dailyVol),
      correlationToBTC: symbol === 'BTC' ? 1 : round(correlation(returns, btcReturns)),
    };
  }

  /** Fetch all coins in parallel; a coin that fails is marked stale, the rest still work. */
  async load() {
    const results = await Promise.allSettled(SYMBOLS.map((s) => this.fetchCandles(s)));
    const candlesBySymbol = {};
    SYMBOLS.forEach((s, i) => {
      candlesBySymbol[s] = results[i].status === 'fulfilled' ? results[i].value : [];
    });

    const btcReturns = logReturns(candlesBySymbol.BTC);
    const indicators = {};
    for (const s of SYMBOLS) {
      indicators[s] = this.computeIndicators(s, candlesBySymbol[s], btcReturns);
    }

    const btc = indicators.BTC;
    let regime = 'UNKNOWN';
    if (!btc.stale) {
      regime = btc.trend === 'UP' ? 'BULLISH' : btc.trend === 'DOWN' ? 'BEARISH' : 'NEUTRAL';
    }

    return { regime, indicators, updatedAt: new Date().toISOString() };
  }

  /**
   * Returns { regime, indicators: { [symbol]: {...} }, updatedAt }, cached for 5 minutes.
   */
  async getSnapshot() {
    if (this.cache && Date.now() - this.cache.ts < CACHE_TTL) return this.cache.data;
    if (!this.inflight) {
      this.inflight = this.load()
        .then((data) => {
          this.cache = { data, ts: Date.now() };
          return data;
        })
        .finally(() => { this.inflight = null; });
    }
    return this.inflight;
  }
}

export default new MarketDataService();
