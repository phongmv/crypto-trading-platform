import dotenv from 'dotenv';

dotenv.config();

const BINANCE_24H_URL = 'https://api.binance.com/api/v3/ticker/24hr';

class SignalService {
  constructor() {
    this.groqApiKey = process.env.GROQ_API_KEY;

    // Model availability changes over time; allow env override and keep a fallback list.
    // Recommended defaults (as of now): llama-3.1-8b-instant / llama-3.3-70b-versatile
    this.preferredModels = [
      process.env.GROQ_SIGNAL_MODEL,
      'llama-3.1-8b-instant',
      'llama-3.3-70b-versatile',
      'mixtral-8x7b-32768',
    ].filter(Boolean);

    this.cache = new Map();
    this.CACHE_TTL = 60 * 1000; // 1 minute cache (signals should be fresh)
  }

  async getSmartSignal() {
    const cacheKey = 'smart-signal';
    const cached = this.getFromCache(cacheKey);
    if (cached) return cached;

    const market = await this.fetchMarketSnapshot();
    const ai = await this.getAISignal(market);

    const payload = {
      market,
      signal: ai.signal,
      reasoning: ai.reasoning,
      confidence: ai.confidence,
      timestamp: new Date().toISOString(),
      disclaimer: 'Thông tin chỉ mang tính chất tham khảo, không phải lời khuyên đầu tư',
    };

    this.saveToCache(cacheKey, payload);
    return payload;
  }

  async fetchMarketSnapshot() {
    const symbols = ['BTCUSDT', 'ETHUSDT'];

    const results = await Promise.all(
      symbols.map(async (symbol) => {
        const url = `${BINANCE_24H_URL}?symbol=${symbol}`;
        const resp = await fetch(url);
        if (!resp.ok) {
          const text = await resp.text().catch(() => '');
          throw new Error(`Binance 24h API error ${resp.status} for ${symbol}: ${text}`);
        }
        const data = await resp.json();
        return {
          symbol: symbol.replace('USDT', ''),
          priceChangePercent24h: Number(data.priceChangePercent),
          quoteVolume24h: Number(data.quoteVolume),
          lastPrice: Number(data.lastPrice),
        };
      })
    );

    return {
      timeframe: '24h',
      assets: results,
    };
  }

  async getAISignal(marketSnapshot) {
    if (!this.groqApiKey) {
      throw new Error('GROQ_API_KEY_MISSING: Please set GROQ_API_KEY in server/.env');
    }

    const btc = marketSnapshot.assets.find((a) => a.symbol === 'BTC');
    const eth = marketSnapshot.assets.find((a) => a.symbol === 'ETH');

    const system =
      'You are a professional crypto trader. Based on the provided 24h market snapshot for BTC and ETH, ' +
      'decide a single actionable signal: BUY, SELL, or HOLD. ' +
      'Return JSON ONLY with keys: signal (BUY|SELL|HOLD), confidence (0-100 integer), reasoning (one concise sentence).';

    const user = `Market snapshot (24h):\n` +
      `BTC: change=${btc?.priceChangePercent24h ?? 0}%, volume=${btc?.quoteVolume24h ?? 0}, last=${btc?.lastPrice ?? 0}\n` +
      `ETH: change=${eth?.priceChangePercent24h ?? 0}%, volume=${eth?.quoteVolume24h ?? 0}, last=${eth?.lastPrice ?? 0}`;

    const lastErrorByModel = [];

    for (const model of this.preferredModels) {
      try {
        const resp = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${this.groqApiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model,
            temperature: 0.2,
            max_tokens: 150,
            messages: [
              { role: 'system', content: system },
              { role: 'user', content: user },
            ],
          }),
        });

        if (!resp.ok) {
          const bodyText = await resp.text().catch(() => '');
          // If model is invalid/decommissioned, try next model.
          if (resp.status === 400 && bodyText.toLowerCase().includes('model') && bodyText.toLowerCase().includes('decommission')) {
            lastErrorByModel.push({ model, error: bodyText });
            continue;
          }
          if (resp.status === 400 && bodyText.toLowerCase().includes('model')) {
            lastErrorByModel.push({ model, error: bodyText });
            continue;
          }
          throw new Error(`Groq API error ${resp.status}: ${bodyText}`);
        }

        const data = await resp.json();
        const content = data?.choices?.[0]?.message?.content?.trim();
        if (!content) {
          throw new Error('Groq returned empty content');
        }

        // Parse JSON output safely
        let parsed;
        try {
          parsed = JSON.parse(content);
        } catch {
          const match = content.match(/\{[\s\S]*}/);
          if (!match) throw new Error(`AI response was not valid JSON: ${content}`);
          parsed = JSON.parse(match[0]);
        }

        const signal = String(parsed.signal || '').toUpperCase();
        const confidence = Number(parsed.confidence);
        const reasoning = String(parsed.reasoning || '').trim();

        const allowed = new Set(['BUY', 'SELL', 'HOLD']);
        if (!allowed.has(signal)) {
          throw new Error(`AI returned invalid signal: ${signal}`);
        }

        return {
          signal,
          confidence: Number.isFinite(confidence) ? Math.max(0, Math.min(100, Math.round(confidence))) : 50,
          reasoning: reasoning || 'No reasoning provided.',
          modelUsed: model,
        };
      } catch (e) {
        lastErrorByModel.push({ model, error: e?.message || String(e) });
      }
    }

    throw new Error(`Groq model fallback failed. Tried: ${JSON.stringify(lastErrorByModel)}`);
  }

  saveToCache(key, data) {
    this.cache.set(key, { data, ts: Date.now() });
    setTimeout(() => this.cache.delete(key), this.CACHE_TTL);
  }

  getFromCache(key) {
    const item = this.cache.get(key);
    if (!item) return null;
    if (Date.now() - item.ts > this.CACHE_TTL) {
      this.cache.delete(key);
      return null;
    }
    return item.data;
  }
}

export default new SignalService();
