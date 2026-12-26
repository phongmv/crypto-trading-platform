/**
 * Portfolio Health: risk score (0-100), 1-day 95% VaR and suggested actions. All numbers are
 * computed here; the AI only words the assessment.
 * score = 50% volatility + 30% concentration + 20% correlation to BTC.
 */
import prisma from '../db.js';
import priceService from './priceService.js';
import marketDataService from './marketDataService.js';
import { chatJson, isGroqConfigured } from './groqClient.js';

const CACHE_TTL = 5 * 60 * 1000;
// Used when a coin has no recent candles (e.g. delisted pair): assume typical altcoin risk.
const FALLBACK_VOL = 6;
const FALLBACK_CORR = 0.7;
const Z_95 = 1.65;

/** Round to d decimals; non-finite values become 0. */
const round = (x, d = 2) => Number((Number.isFinite(x) ? x : 0).toFixed(d));
/** Limit a value to the 0-100 range. */
const clamp = (x) => Math.max(0, Math.min(100, x));

/** Score -> LOW (< 30), MEDIUM (< 60) or HIGH. */
function riskLabel(score) {
  if (score < 30) return 'LOW';
  if (score < 60) return 'MEDIUM';
  return 'HIGH';
}

/** Up to 3 suggestions from fixed rules, used when the AI is unavailable. */
function ruleBasedActions({ positions, cryptoExposure, maxWeight, maxWeightSymbol, risk }) {
  const actions = [];
  if (maxWeight > 40) {
    actions.push(`Trim ${maxWeightSymbol} from ${maxWeight.toFixed(0)}% toward 25–30% of total equity to cut single-asset risk.`);
  }
  if (cryptoExposure > 85) {
    actions.push('Keep at least 15–20% in cash so you can buy dips and survive drawdowns.');
  }
  for (const p of positions.filter((x) => x.pnlPercent <= -15)) {
    actions.push(`${p.symbol} is down ${Math.abs(p.pnlPercent).toFixed(1)}% — decide on a stop-loss level instead of holding blindly.`);
  }
  if (cryptoExposure < 10) {
    actions.push('Portfolio is mostly cash — risk is low; scale in gradually if you want market exposure.');
  }
  if (actions.length === 0) {
    actions.push(risk.label === 'HIGH'
      ? 'Reduce position sizes in the most volatile coins to lower daily swings.'
      : 'Allocation looks balanced — set conditional orders to lock in gains or limit losses.');
  }
  return actions.slice(0, 3);
}

/** Computes and caches the health report of each user. */
class PortfolioHealthService {
  /** cache: userId -> { data, ts }, valid for CACHE_TTL. */
  constructor() {
    this.cache = new Map();
  }

  /** Full payload of GET /api/portfolio/:userId/health. */
  async getPortfolioHealth(userId) {
    const cached = this.cache.get(String(userId));
    if (cached && Date.now() - cached.ts < CACHE_TTL) return cached.data;

    const user = await prisma.user.findUnique({ where: { id: userId }, include: { Portfolio: true } });
    if (!user) throw new Error('User not found');

    const snapshot = await marketDataService.getSnapshot();
    const cash = Number(user.balance.toString());

    if (user.Portfolio.length === 0) {
      const result = {
        isEmptyPortfolio: true,
        totalEquity: round(cash),
        cash: round(cash),
        cryptoValue: 0,
        cryptoExposure: 0,
        positions: [],
        marketRegime: snapshot.regime,
        risk: { score: 0, label: 'LOW' },
        assessment: 'Your portfolio is 100% cash. Place a trade and come back for a health check.',
        actions: [],
        aiAvailable: false,
        timestamp: new Date().toISOString(),
      };
      this.cache.set(String(userId), { data: result, ts: Date.now() });
      return result;
    }

    const rawPositions = user.Portfolio.map((p) => {
      const quantity = Number(p.quantity.toString());
      const avgPrice = Number(p.avgPrice.toString());
      const price = Number(priceService.getPrice(p.symbol).toString());
      const ind = snapshot.indicators[p.symbol];
      const hasData = ind && !ind.stale;
      return {
        symbol: p.symbol,
        quantity,
        avgPrice,
        price,
        value: quantity * price,
        pnl: quantity * (price - avgPrice),
        pnlPercent: avgPrice ? ((price - avgPrice) / avgPrice) * 100 : 0,
        dailyVolatility: hasData ? ind.dailyVolatility : FALLBACK_VOL,
        correlationToBTC: hasData ? (ind.correlationToBTC ?? FALLBACK_CORR) : FALLBACK_CORR,
        estimated: !hasData,
      };
    });

    const cryptoValue = rawPositions.reduce((s, p) => s + p.value, 0);
    const totalEquity = cash + cryptoValue;
    const positions = rawPositions
      .map((p) => ({ ...p, weight: totalEquity ? (p.value / totalEquity) * 100 : 0 }))
      .sort((a, b) => b.value - a.value);

    const cryptoExposure = totalEquity ? (cryptoValue / totalEquity) * 100 : 0;
    const top = positions[0];
    const maxWeight = top?.weight ?? 0;

    // Weighted-sum volatility assumes coins move together — a conservative upper bound.
    const portfolioVolatility = positions.reduce((s, p) => s + (p.weight / 100) * p.dailyVolatility, 0);
    const var95 = (Z_95 * portfolioVolatility / 100) * totalEquity;
    const weightedCorrelation = cryptoValue
      ? positions.reduce((s, p) => s + (p.value / cryptoValue) * p.correlationToBTC, 0)
      : 0;
    const totalPnl = positions.reduce((s, p) => s + p.pnl, 0);
    const costBasis = positions.reduce((s, p) => s + p.quantity * p.avgPrice, 0);

    const components = {
      volatility: clamp((portfolioVolatility / 5) * 100),
      concentration: clamp((maxWeight / 50) * 100),
      correlation: clamp(weightedCorrelation * cryptoExposure),
    };
    const score = Math.round(0.5 * components.volatility + 0.3 * components.concentration + 0.2 * components.correlation);
    const risk = {
      score,
      label: riskLabel(score),
      components: Object.fromEntries(Object.entries(components).map(([k, v]) => [k, Math.round(v)])),
    };

    const metrics = {
      portfolioVolatility: round(portfolioVolatility),
      var95: round(var95),
      var95Percent: round(Z_95 * portfolioVolatility),
      maxWeight: round(maxWeight),
      maxWeightSymbol: top?.symbol ?? null,
      weightedCorrelation: round(weightedCorrelation),
      totalPnl: round(totalPnl),
      totalPnlPercent: round(costBasis ? (totalPnl / costBasis) * 100 : 0),
    };

    const fallbackActions = ruleBasedActions({
      positions, cryptoExposure, maxWeight, maxWeightSymbol: top?.symbol, risk,
    });
    const ai = await this.explain({
      cash, totalEquity, cryptoExposure, positions, metrics, risk,
      regime: snapshot.regime, indicators: snapshot.indicators,
    });

    const result = {
      isEmptyPortfolio: false,
      totalEquity: round(totalEquity),
      cash: round(cash),
      cryptoValue: round(cryptoValue),
      cryptoExposure: round(cryptoExposure),
      positions: positions.map((p) => ({
        ...p,
        value: round(p.value),
        weight: round(p.weight),
        pnl: round(p.pnl),
        pnlPercent: round(p.pnlPercent),
      })),
      metrics,
      marketRegime: snapshot.regime,
      risk,
      assessment: ai?.assessment ||
        `Risk is ${risk.label.toLowerCase()} (${score}/100): ${cryptoExposure.toFixed(0)}% of equity in crypto, ` +
        `a typical bad day (95%) could cost about $${metrics.var95.toFixed(0)}.`,
      actions: ai?.actions?.length ? ai.actions : fallbackActions,
      aiAvailable: Boolean(ai),
      timestamp: new Date().toISOString(),
    };

    this.cache.set(String(userId), { data: result, ts: Date.now() });
    return result;
  }

  /** Ask Groq for an assessment and actions. Returns null when AI is unavailable. */
  async explain({ cash, totalEquity, cryptoExposure, positions, metrics, risk, regime, indicators }) {
    if (!isGroqConfigured()) return null;

    const rows = positions
      .map((p) => `${p.symbol}: weight=${p.weight.toFixed(1)}% of equity, P&L=${p.pnlPercent.toFixed(1)}%, ` +
        `vol=${p.dailyVolatility}%/day, corrBTC=${p.correlationToBTC}`)
      .join('\n');
    const universe = Object.values(indicators)
      .filter((i) => !i.stale)
      .map((i) => `${i.symbol}(corrBTC=${i.correlationToBTC}, vol=${i.dailyVolatility}%)`)
      .join(', ');

    const system =
      'You are a crypto portfolio risk advisor for a paper-trading user. All metrics below are already computed; ' +
      'do NOT recompute or invent numbers, and do not change the risk label. ' +
      'Express targets only as percentages of total equity — never compute dollar amounts. ' +
      'Every tradable coin is listed with its correlation to BTC; do not call a coin diversifying unless its corrBTC < 0.5. ' +
      'Return JSON: {"assessment": "2 sentences explaining the risk level using the given numbers", ' +
      '"actions": ["2-3 specific, actionable steps referencing coins and target percentages"]}';
    const user =
      `Total equity: $${totalEquity.toFixed(2)} (cash $${cash.toFixed(2)}, crypto ${cryptoExposure.toFixed(1)}%)\n` +
      `Risk score: ${risk.score}/100 (${risk.label})\n` +
      `Portfolio daily volatility: ${metrics.portfolioVolatility}%, 1-day VaR95: $${metrics.var95}\n` +
      `Weighted correlation to BTC: ${metrics.weightedCorrelation}\n` +
      `Unrealized P&L: $${metrics.totalPnl} (${metrics.totalPnlPercent}%)\n` +
      `Market regime (BTC trend): ${regime}\nPositions:\n${rows}\nTradable coins: ${universe}`;

    try {
      const data = await chatJson({ system, user, temperature: 0.3, maxTokens: 400 });
      const actions = Array.isArray(data.actions) ? data.actions.map(String).filter(Boolean).slice(0, 3) : [];
      return { assessment: String(data.assessment || '').trim() || null, actions };
    } catch (e) {
      console.error('Portfolio health explanation failed:', e.message);
      return null;
    }
  }

  /** Forget a user's report; called after each fill because the holdings changed. */
  clearCache(userId) {
    this.cache.delete(String(userId));
  }
}

export default new PortfolioHealthService();
