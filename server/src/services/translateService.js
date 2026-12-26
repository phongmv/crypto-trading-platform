/**
 * Translates English AI text to Vietnamese through Groq, with an in-memory cache.
 */
import { chatJson, isGroqConfigured } from './groqClient.js';

const MAX_TEXTS = 60;
const MAX_TEXT_LENGTH = 2000;
const MAX_TOTAL_LENGTH = 12000;
const MAX_CACHE_ENTRIES = 1000;

const LANGUAGES = { vi: 'Vietnamese' };

/** Build an Error carrying the HTTP status that errorHandler should return. */
const httpError = (status, message) => Object.assign(new Error(message), { status });

/** Validates, caches and translates batches of texts. */
class TranslateService {
  /** Create an empty translation cache. */
  constructor() {
    // `${target}:${text}` -> translated text. AI insight text repeats often (same coin reasons, disclaimer).
    this.cache = new Map();
  }

  /** Store a translation, evicting the oldest entry when the cache is full. */
  remember(key, value) {
    if (this.cache.size >= MAX_CACHE_ENTRIES) {
      this.cache.delete(this.cache.keys().next().value);
    }
    this.cache.set(key, value);
  }

  /** Enforce the limits on language, number and length of texts (HTTP 400). */
  validate(texts, target) {
    if (!LANGUAGES[target]) throw httpError(400, `Unsupported target language: ${target}`);
    if (!Array.isArray(texts) || texts.length === 0) throw httpError(400, 'texts must be a non-empty array');
    if (texts.length > MAX_TEXTS) throw httpError(400, `At most ${MAX_TEXTS} texts per request`);
    let total = 0;
    for (const t of texts) {
      if (typeof t !== 'string') throw httpError(400, 'Every text must be a string');
      if (t.length > MAX_TEXT_LENGTH) throw httpError(400, `Each text must be at most ${MAX_TEXT_LENGTH} characters`);
      total += t.length;
    }
    if (total > MAX_TOTAL_LENGTH) throw httpError(400, `Texts must total at most ${MAX_TOTAL_LENGTH} characters`);
  }

  /**
   * Translate English UI/AI text. Returns an array the same length and order as `texts`.
   */
  async translate(texts, target = 'vi') {
    this.validate(texts, target);

    const result = texts.map((t) => (t.trim() ? this.cache.get(`${target}:${t}`) : t));
    const missing = [...new Set(texts.filter((t, i) => result[i] === undefined))];
    if (missing.length === 0) return result;

    if (!isGroqConfigured()) throw httpError(503, 'Translation unavailable: GROQ_API_KEY is not configured');

    const language = LANGUAGES[target];
    const system = [
      `You translate text from a crypto trading app from English into natural, concise ${language}.`,
      'Return JSON {"translations": [...]} with exactly one translated string per input, in the same order.',
      'Keep unchanged: coin tickers (BTC, ETH, SOL...), the words BUY, SELL, HOLD, BULLISH, BEARISH, NEUTRAL,',
      'indicator names (RSI, SMA, VaR, P&L), numbers, percentages and dollar amounts.',
      'Translate only; do not add advice, notes or explanations.',
    ].join(' ');
    const chars = missing.reduce((n, t) => n + t.length, 0);

    let data;
    try {
      data = await chatJson({
        system,
        user: JSON.stringify({ texts: missing }),
        temperature: 0,
        maxTokens: Math.min(4000, 200 + chars),
      });
    } catch (e) {
      console.error('Translation failed:', e.message);
      throw httpError(502, 'Translation service failed, please try again');
    }

    const translations = data?.translations;
    if (!Array.isArray(translations) || translations.length !== missing.length) {
      throw httpError(502, 'Translation service returned an unexpected result, please try again');
    }

    missing.forEach((text, i) => {
      const out = String(translations[i] ?? '').trim();
      if (out) this.remember(`${target}:${text}`, out);
    });

    return texts.map((t, i) => result[i] ?? this.cache.get(`${target}:${t}`) ?? t);
  }
}

export default new TranslateService();
