/**
 * Smart Signal: a rule-based BUY/SELL/HOLD signal per coin. The AI only explains the
 * result in words; it never decides the signal.
 */
import prisma from '../db.js';
import priceService from './priceService.js';
import marketDataService from './marketDataService.js';
import { chatJson, isGroqConfigured } from './groqClient.js';

const HIGH_VOLATILITY = 6;
const MAX_WEIGHT_FOR_BUY = 30;

/** +1 when the positive test passes, -1 when the negative one does, otherwise 0. */
function vote(value, positive, negative) {
  if (positive(value)) return 1;
  if (negative(value)) return -1;
  return 0;
}

/**
 * Add up the votes of trend, RSI and 7-day momentum: >= 2 -> BUY, <= -2 -> SELL, else HOLD.
 * Confidence is the share of factors that agree with the signal.
 */
function scoreCoin(ind) {
  const factors = [
    {
      name: 'trend',
      vote: vote(ind.trend, (t) => t === 'UP', (t) => t === 'DOWN'),
      detail: `trend ${ind.trend} (price vs SMA20/SMA50)`,
    },
    {
      name: 'rsi',
      vote: ind.rsi14 == null ? 0 : vote(ind.rsi14, (r) => r < 30, (r) => r > 70),
      detail: `RSI ${ind.rsi14}`,
    },
    {
      name: 'momentum',
      vote: ind.change7d == null ? 0 : vote(ind.change7d, (c) => c > 3, (c) => c < -3),
      detail: `7d change ${ind.change7d}%`,
    },
  ];

  const score = factors.reduce((s, f) => s + f.vote, 0);
  const signal = score >= 2 ? 'BUY' : score <= -2 ? 'SELL' : 'HOLD';
  const n = factors.length;
  const confidence = signal === 'HOLD'
    ? Math.round((1 - Math.abs(score) / n) * 100)
    : Math.round((factors.filter((f) => f.vote === Math.sign(score)).length / n) * 100);

  return { signal, score, confidence, factors };
}

/** Combines market indicators, the user's holdings and the AI explanation. */
class SignalService {
  /** aiCache keeps the last explanation, keyed by snapshot time, to save Groq calls. */
  constructor() {
    this.aiCache = { key: null, data: null };
  }

  /** Which coins the user holds and each one's share (%) of total equity. */
  async getUserExposure(userId) {
    const user = await prisma.user.findUnique({ where: { id: userId }, include: { Portfolio: true } });
    if (!user) return { weights: {}, held: new Set() };

    const values = {};
    let total = Number(user.balance.toString());
    for (const p of user.Portfolio) {
      const v = Number(p.quantity.toString()) * Number(priceService.getPrice(p.symbol).toString());
      values[p.symbol] = v;
      total += v;
    }

    const weights = {};
    for (const [s, v] of Object.entries(values)) weights[s] = total > 0 ? (v / total) * 100 : 0;
    return { weights, held: new Set(Object.keys(values)) };
  }

  /** Warning tailored to the user's portfolio, or null when there is nothing to say. */
  personalNote(coin, exposure) {
    const weight = exposure.weights[coin.symbol];
    if (coin.signal === 'BUY' && weight >= MAX_WEIGHT_FOR_BUY) {
      return `Already ${weight.toFixed(0)}% of your portfolio — adding more raises concentration risk.`;
    }
    if (coin.signal === 'SELL' && exposure.held.has(coin.symbol)) {
      return `You hold ${coin.symbol} (${weight.toFixed(1)}% of portfolio) — consider a stop or trimming.`;
    }
    if (coin.indicators.dailyVolatility >= HIGH_VOLATILITY) {
      return `High volatility (~${coin.indicators.dailyVolatility}%/day) — size positions smaller.`;
    }
    return null;
  }

  /** Ask Groq to explain the computed signals. Returns null when AI is unavailable. */
  async explain(snapshot, coins) {
    if (!isGroqConfigured()) return null;
    if (this.aiCache.key === snapshot.updatedAt) return this.aiCache.data;

    const table = coins
      .filter((c) => !c.stale)
      .map((c) => {
        const i = c.indicators;
        return `${c.symbol}: signal=${c.signal} (${c.confidence}%), trend=${i.trend}, RSI=${i.rsi14}, ` +
          `24h=${i.change24h}%, 7d=${i.change7d}%, vol=${i.dailyVolatility}%/day, corrBTC=${i.correlationToBTC}`;
      })
      .join('\n');

    const system =
      'You are a crypto market analyst. Signals below were computed by a rule-based model from hourly candles ' +
      '(trend from SMA20/SMA50, RSI14, 7-day momentum). Do NOT change any signal or invent data. ' +
      'Explain the signals using only the given numbers. Return JSON: ' +
      '{"summary": "2-3 sentences on the overall market regime and what it means for a retail trader", ' +
      '"reasons": {"<SYMBOL>": "one short sentence explaining that coin\'s signal"}}';
    const user = `Market regime: ${snapshot.regime}\n${table}`;

    try {
      const data = await chatJson({ system, user, temperature: 0.2, maxTokens: 700 });
      const result = {
        summary: String(data.summary || '').trim() || null,
        reasons: data.reasons && typeof data.reasons === 'object' ? data.reasons : {},
      };
      this.aiCache = { key: snapshot.updatedAt, data: result };
      return result;
    } catch (e) {
      console.error('Signal explanation failed:', e.message);
      return null;
    }
  }

  /** Full payload of GET /api/signal for one user. */
  async getSmartSignal(userId) {
    const snapshot = await marketDataService.getSnapshot();
    const exposure = userId ? await this.getUserExposure(userId) : { weights: {}, held: new Set() };

    const coins = Object.values(snapshot.indicators).map((ind) => {
      if (ind.stale) {
        return { symbol: ind.symbol, stale: true, signal: 'N/A', confidence: 0, held: exposure.held.has(ind.symbol) };
      }
      const { signal, confidence, factors } = scoreCoin(ind);
      return {
        symbol: ind.symbol,
        stale: false,
        signal,
        confidence,
        factors,
        indicators: ind,
        held: exposure.held.has(ind.symbol),
        weight: exposure.weights[ind.symbol] != null ? Number(exposure.weights[ind.symbol].toFixed(2)) : 0,
      };
    });

    const ai = await this.explain(snapshot, coins);

    for (const coin of coins) {
      if (coin.stale) {
        coin.reason = 'No recent market data (pair may be delisted on Binance) — no signal.';
        continue;
      }
      coin.reason = ai?.reasons?.[coin.symbol] ||
        coin.factors.filter((f) => f.vote !== 0).map((f) => f.detail).join(', ') ||
        'Indicators are neutral.';
      coin.personalNote = this.personalNote(coin, exposure);
    }

    return {
      marketRegime: snapshot.regime,
      coins,
      summary: ai?.summary || null,
      aiAvailable: Boolean(ai),
      method: 'Rule-based on 1h candles: trend (SMA20/50), RSI(14), 7d momentum. ' +
        'Confidence = share of factors supporting the signal (for HOLD: how evenly they cancel out).',
      updatedAt: snapshot.updatedAt,
      disclaimer: 'For reference only — not investment advice.',
    };
  }
}

export default new SignalService();
