import React, { useState, useEffect } from 'react';
import { apiJson } from '../utils/apiHelper';
import { useAiTranslation, TranslationStatus } from './useAiTranslation';

/** Hook: reveals text one character at a time. */
function useTypewriter(text, speed = 20) {
  const [displayedText, setDisplayedText] = useState('');

  useEffect(() => {
    if (!text) {
      setDisplayedText('');
      return;
    }
    let index = 0;
    const interval = setInterval(() => {
      index++;
      setDisplayedText(text.substring(0, index));
      if (index >= text.length) clearInterval(interval);
    }, speed);
    return () => clearInterval(interval);
  }, [text, speed]);

  return displayedText;
}

const RISK_STYLE = {
  LOW: { text: 'text-galaxy-cyan', bar: 'bg-galaxy-cyan', box: 'bg-galaxy-cyan/10 shadow-neon-cyan' },
  MEDIUM: { text: 'text-yellow-300', bar: 'bg-yellow-300', box: 'bg-yellow-300/10' },
  HIGH: { text: 'text-galaxy-magenta', bar: 'bg-galaxy-magenta', box: 'bg-galaxy-magenta/10 shadow-neon-magenta' },
};

/** Format a USD amount. */
const money = (v) => `$${Number(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
/** Number with an explicit + sign and an optional suffix. */
const signed = (v, suffix = '') => `${v >= 0 ? '+' : ''}${Number(v).toFixed(2)}${suffix}`;

/** Small tile with a label, a value and a sub-line. */
function Stat({ label, value, sub, tone = 'text-white' }) {
  return (
    <div className="rounded-2xl galaxy-glass border border-white/10 p-3">
      <p className="text-galaxy-muted text-xs">{label}</p>
      <p className={`font-extrabold text-lg font-mono tabular-nums ${tone}`}>{value}</p>
      {sub && <p className="text-[11px] text-galaxy-muted mt-0.5">{sub}</p>}
    </div>
  );
}

/** Risk score, key figures, positions and AI advice for the user's portfolio. */
function PortfolioHealthCard({ userId, lang = 'en' }) {
  const [loading, setLoading] = useState(false);
  const [health, setHealth] = useState(null);
  const [error, setError] = useState(null);
  const { tr, translating, translateError } = useAiTranslation(
    health ? [health.assessment, ...(health.actions || [])] : [],
    lang,
  );
  const assessment = tr(health?.assessment || '');
  const displayedText = useTypewriter(assessment);

  /** Load the report from GET /api/portfolio/:userId/health. */
  const fetchPortfolioHealth = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await apiJson(`/api/portfolio/${userId}/health`);
      if (!result.ok) {
        setError(result.error || 'Failed to fetch portfolio health');
        setHealth(null);
        return;
      }
      setHealth(result.data.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const style = RISK_STYLE[health?.risk?.label] || RISK_STYLE.LOW;

  return (
    <div className="rounded-2xl galaxy-glass border border-white/10 p-6 shadow-glass galaxy-warp">
      <div className="flex justify-between items-center mb-4">
        <div>
          <h3 className="text-lg font-bold text-white neon-title">Portfolio Health</h3>
          <p className="text-xs text-galaxy-muted mt-1">Risk computed from real volatility &amp; correlation, explained by AI</p>
        </div>
        <button
          onClick={fetchPortfolioHealth}
          disabled={loading}
          className="px-4 py-2 rounded-xl border border-white/10 bg-gradient-to-r from-galaxy-cyan/18 to-galaxy-magenta/12 hover:from-galaxy-cyan/22 hover:to-galaxy-magenta/16 disabled:opacity-60 text-white font-semibold text-sm transition-all flex items-center gap-2"
        >
          {loading ? (<><span className="loader-accretion" />Analyzing...</>) : (<>{health ? 'Refresh' : 'Check now'}</>)}
        </button>
      </div>

      {error && (
        <div className="mt-4 p-4 rounded-2xl border border-white/10 bg-galaxy-magenta/10">
          <p className="text-galaxy-magenta text-sm">Error: {error}</p>
        </div>
      )}

      {health && (
        <div className="space-y-4">
          {/* Risk score */}
          <div className={`rounded-2xl border border-white/10 p-4 ${style.box}`}>
            <div className="flex items-end justify-between">
              <div>
                <p className="text-xs text-galaxy-muted">Risk score</p>
                <p className={`text-3xl font-extrabold font-mono ${style.text}`}>
                  {health.risk.score}<span className="text-base text-galaxy-muted">/100</span>
                </p>
              </div>
              <span className={`px-3 py-1 rounded-full text-xs font-bold border border-white/10 ${style.text}`}>
                {health.risk.label}
              </span>
            </div>
            <div className="mt-3 h-2 rounded-full bg-white/5 overflow-hidden border border-white/10">
              <div className={`h-full ${style.bar} transition-all`} style={{ width: `${health.risk.score}%` }} />
            </div>
            {health.risk.components && (
              <p className="mt-2 text-[11px] text-galaxy-muted font-mono">
                volatility {health.risk.components.volatility} · concentration {health.risk.components.concentration} · correlation {health.risk.components.correlation}
              </p>
            )}
          </div>

          {/* Key numbers */}
          <div className="grid grid-cols-2 gap-3 text-sm">
            <Stat label="Total equity" value={money(health.totalEquity)} sub={`Cash ${money(health.cash)}`} />
            <Stat
              label="In crypto"
              value={`${health.cryptoExposure.toFixed(1)}%`}
              sub={`Market: ${health.marketRegime}`}
            />
            {health.metrics && (
              <>
                <Stat
                  label="Unrealized P&L"
                  value={signed(health.metrics.totalPnl)}
                  sub={signed(health.metrics.totalPnlPercent, '%')}
                  tone={health.metrics.totalPnl >= 0 ? 'text-galaxy-cyan' : 'text-galaxy-magenta'}
                />
                <Stat
                  label="1-day loss (95% VaR)"
                  value={money(health.metrics.var95)}
                  sub={`≈ ${health.metrics.var95Percent}% of equity on a bad day`}
                  tone="text-galaxy-magenta"
                />
              </>
            )}
          </div>

          {/* Positions */}
          {health.positions.length > 0 && (
            <div className="space-y-2">
              <p className="text-galaxy-muted text-xs font-semibold">Positions (share of total equity)</p>
              {health.positions.map((p) => (
                <div key={p.symbol} className="flex items-center gap-3">
                  <span className="text-sm text-white font-semibold w-12">{p.symbol}</span>
                  <div className="flex-1 bg-white/5 rounded-full h-2 overflow-hidden border border-white/10">
                    <div
                      className={`h-full rounded-full ${p.weight > 40 ? 'bg-galaxy-magenta' : p.weight > 25 ? 'bg-yellow-300' : 'bg-galaxy-cyan'}`}
                      style={{ width: `${Math.min(100, p.weight)}%` }}
                    />
                  </div>
                  <span className="text-xs text-white font-mono w-12 text-right">{p.weight.toFixed(1)}%</span>
                  <span className={`text-xs font-mono w-16 text-right ${p.pnlPercent >= 0 ? 'text-galaxy-cyan' : 'text-galaxy-magenta'}`}>
                    {signed(p.pnlPercent, '%')}
                  </span>
                </div>
              ))}
              {health.positions.some((p) => p.estimated) && (
                <p className="text-[11px] text-galaxy-muted italic">* Some coins lack recent market data; their risk is estimated.</p>
              )}
            </div>
          )}

          {/* Assessment */}
          <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
            <p className="text-sm leading-relaxed text-gray-100">
              {displayedText}
              {displayedText.length < assessment.length && (
                <span className="inline-block w-2 h-4 ml-1 bg-current animate-pulse" />
              )}
            </p>
            {health.actions?.length > 0 && (
              <ul className="mt-3 space-y-1.5">
                {health.actions.map((a, i) => (
                  <li key={i} className="text-sm text-white flex gap-2">
                    <span className="text-galaxy-cyan">→</span>
                    <span>{tr(a)}</span>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-2">
              <TranslationStatus translating={translating} translateError={translateError} />
            </div>
            {!health.aiAvailable && !health.isEmptyPortfolio && (
              <p className="mt-2 text-[11px] text-galaxy-muted italic">AI unavailable — showing rule-based guidance.</p>
            )}
          </div>

          <p className="text-xs text-galaxy-muted">
            Updated {new Date(health.timestamp).toLocaleTimeString()} · cached 5 min, refreshed after each trade.
          </p>
        </div>
      )}

      {!health && !loading && !error && (
        <div className="text-center py-8">
          <p className="text-galaxy-muted text-sm">Click "Check now" to analyze your portfolio risk</p>
        </div>
      )}
    </div>
  );
}

export default PortfolioHealthCard;
