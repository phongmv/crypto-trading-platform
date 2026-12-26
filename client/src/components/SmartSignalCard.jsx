import React, { useState } from 'react';
import { apiJson } from '../utils/apiHelper';
import { getCryptoIcon, getCryptoColor } from '../utils/cryptoIcons';
import { useAiTranslation, TranslationStatus } from './useAiTranslation';

const SIGNAL_BADGE = {
  BUY: 'bg-galaxy-cyan/15 text-galaxy-cyan shadow-neon-cyan',
  SELL: 'bg-galaxy-magenta/15 text-galaxy-magenta shadow-neon-magenta',
  HOLD: 'bg-white/5 text-galaxy-ink',
  'N/A': 'bg-white/5 text-galaxy-muted',
};

const REGIME_STYLE = {
  BULLISH: 'text-galaxy-cyan',
  BEARISH: 'text-galaxy-magenta',
  NEUTRAL: 'text-white',
  UNKNOWN: 'text-galaxy-muted',
};

const TREND_ARROW = { UP: '▲', DOWN: '▼', SIDEWAYS: '◆' };

/** RSI colour: above 70 overbought, below 30 oversold. */
function rsiTone(rsi) {
  if (rsi == null) return 'text-galaxy-muted';
  if (rsi > 70) return 'text-galaxy-magenta';
  if (rsi < 30) return 'text-galaxy-cyan';
  return 'text-gray-100';
}

/** Signed percentage, or a dash when missing. */
function pct(v) {
  if (v == null) return '—';
  return `${v >= 0 ? '+' : ''}${v.toFixed(1)}%`;
}

/** One coin; click to expand the reason and indicators. */
function CoinRow({ coin, tr }) {
  const [open, setOpen] = useState(false);
  const ind = coin.indicators || {};

  return (
    <div className={`rounded-xl border border-white/10 ${coin.held ? 'bg-white/[0.06]' : 'bg-white/[0.02]'}`}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full grid grid-cols-[1fr_auto] sm:grid-cols-[110px_80px_1fr_70px_70px] items-center gap-2 px-3 py-2 text-left"
      >
        <span className="flex items-center gap-2 min-w-0">
          <span className={getCryptoColor(coin.symbol)}>{getCryptoIcon(coin.symbol, 16)}</span>
          <span className="font-semibold text-white">{coin.symbol}</span>
          {coin.held && (
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-galaxy-cyan/15 text-galaxy-cyan">HELD</span>
          )}
        </span>
        <span className={`justify-self-end sm:justify-self-start px-2 py-0.5 rounded-full text-xs font-bold border border-white/10 ${SIGNAL_BADGE[coin.signal]}`}>
          {coin.signal}
        </span>
        <span className="hidden sm:block text-xs text-galaxy-muted font-mono">
          {coin.stale ? 'no data' : `${coin.confidence}% conf.`}
        </span>
        <span className={`hidden sm:block text-xs font-mono text-right ${rsiTone(ind.rsi14)}`}>
          {ind.rsi14 != null ? `RSI ${ind.rsi14.toFixed(0)}` : '—'}
        </span>
        <span className={`hidden sm:block text-xs font-mono text-right ${ind.change7d >= 0 ? 'text-galaxy-cyan' : 'text-galaxy-magenta'}`}>
          {pct(ind.change7d)}
        </span>
      </button>

      {open && (
        <div className="px-3 pb-3 text-xs space-y-2 border-t border-white/5 pt-2">
          <p className="text-gray-100 leading-relaxed">{tr(coin.reason)}</p>
          {coin.personalNote && <p className="text-yellow-300/90">⚠ {tr(coin.personalNote)}</p>}
          {!coin.stale && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-galaxy-muted font-mono">
              <span>Trend: <span className="text-white">{TREND_ARROW[ind.trend]} {ind.trend}</span></span>
              <span>24h: <span className="text-white">{pct(ind.change24h)}</span></span>
              <span>Vol/day: <span className="text-white">{ind.dailyVolatility}%</span></span>
              <span>Corr BTC: <span className="text-white">{ind.correlationToBTC}</span></span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/** Smart Signal tab: market regime and a signal for each coin. */
export default function SmartSignalCard({ lang = 'en' }) {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  const { tr, translating, translateError } = useAiTranslation(
    data
      ? [data.summary, data.method, data.disclaimer, ...data.coins.flatMap((c) => [c.reason, c.personalNote])]
      : [],
    lang,
  );

  /** Load signals from GET /api/signal. */
  const fetchSignal = async () => {
    setLoading(true);
    setError(null);

    try {
      const result = await apiJson('/api/signal');
      if (!result.ok || !result.data?.success) {
        throw new Error(result.error || 'Failed to fetch smart signal');
      }
      setData(result.data.data);
    } catch (e) {
      setError(e.message);
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-2xl galaxy-glass border border-white/10 p-6 shadow-glass">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-white neon-title">🧠 Smart Signal</h3>
          <p className="text-xs text-galaxy-muted mt-1">Trend, RSI and momentum for all coins — explained by AI</p>
        </div>
        <button
          onClick={fetchSignal}
          disabled={loading}
          className="px-4 py-2 rounded-xl border border-white/10 bg-gradient-to-r from-galaxy-cyan/15 to-galaxy-magenta/10 text-white text-sm font-semibold hover:from-galaxy-cyan/20 hover:to-galaxy-magenta/15 transition-all disabled:opacity-60"
        >
          <span className="inline-flex items-center gap-2">
            {loading ? (<><span className="loader-accretion" />Analyzing...</>) : (<>⚡ {data ? 'Refresh' : 'Get signals'}</>)}
          </span>
        </button>
      </div>

      {error && (
        <div className="mt-4 p-4 rounded-xl bg-galaxy-magenta/10 border border-white/10">
          <p className="text-galaxy-magenta text-sm">{error}</p>
        </div>
      )}

      {data && (
        <div className="mt-4 space-y-3">
          <div className="p-4 rounded-xl bg-white/5 border border-white/10">
            <p className="text-xs text-galaxy-muted">
              Market regime (BTC trend):{' '}
              <span className={`font-bold ${REGIME_STYLE[data.marketRegime]}`}>{data.marketRegime}</span>
            </p>
            {data.summary && <p className="mt-2 text-sm text-gray-100 leading-relaxed">{tr(data.summary)}</p>}
            {!data.aiAvailable && (
              <p className="mt-2 text-xs text-galaxy-muted italic">AI explanation unavailable — showing computed indicators only.</p>
            )}
          </div>

          <div className="hidden sm:grid grid-cols-[110px_80px_1fr_70px_70px] gap-2 px-3 text-[11px] uppercase tracking-wider text-galaxy-muted">
            <span>Coin</span><span>Signal</span><span>Confidence</span><span className="text-right">RSI</span><span className="text-right">7d</span>
          </div>
          <div className="space-y-1.5">
            {data.coins.map((coin) => <CoinRow key={coin.symbol} coin={coin} tr={tr} />)}
          </div>

          <TranslationStatus translating={translating} translateError={translateError} />
          <p className="text-xs text-galaxy-muted">
            {lang === 'vi' ? 'Bấm vào một coin để xem chi tiết.' : 'Click a coin for details.'} {tr(data.method)}
          </p>
          <p className="text-xs text-galaxy-muted italic">{tr(data.disclaimer)}</p>
        </div>
      )}

      {!data && !loading && !error && (
        <div className="mt-6 text-center text-sm text-galaxy-muted">
          Click <span className="font-semibold text-white">Get signals</span> to analyze all 8 coins from hourly market data.
        </div>
      )}
    </div>
  );
}
