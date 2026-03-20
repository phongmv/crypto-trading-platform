import React, { useState, useEffect } from 'react';

/**
 * Hook for typewriter effect
 * Displays text character by character
 */
function useTypewriter(text, speed = 50) {
  const [displayedText, setDisplayedText] = useState('');

  useEffect(() => {
    if (!text) {
      setDisplayedText('');
      return;
    }

    let index = 0;
    const interval = setInterval(() => {
      if (index < text.length) {
        setDisplayedText(text.substring(0, index + 1));
        index++;
      } else {
        clearInterval(interval);
      }
    }, speed);

    return () => clearInterval(interval);
  }, [text, speed]);

  return displayedText;
}

/**
 * Portfolio Health Check Component
 * Displays portfolio health status with AI-powered risk assessment
 */
function PortfolioHealthCard({ userId }) {
  const [loading, setLoading] = useState(false);
  const [health, setHealth] = useState(null);
  const [error, setError] = useState(null);
  const displayedText = useTypewriter(health?.aiAnalysis?.text || '', 30);

  const fetchPortfolioHealth = async () => {
    setLoading(true);
    setError(null);
    setHealth(null);

    try {
      const response = await fetch(`/api/portfolio/${userId}/health`);
      const data = await response.json();

      if (!response.ok) {
        const errorMsg = data.error || 'Failed to fetch portfolio health';

        // Check if it's an API key error
        if (response.status === 401 || errorMsg.includes('API configuration')) {
          setError(
            `⚠️ API Configuration Error: ${errorMsg}\n\n` +
            `Please set your GROQ_API_KEY in server/.env file.\n` +
            `Get it from: https://console.groq.com/keys`
          );
          return;
        }

        setError(errorMsg);
        return;
      }

      setHealth(data.data);
    } catch (err) {
      setError(err.message);
      console.error('Error fetching portfolio health:', err);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Determine styling based on risk level (Galaxy theme)
   */
  const getRiskTone = (text) => {
    if (!text) return 'neutral';
    const lowerText = text.toLowerCase();

    if (
      lowerText.includes('high risk') ||
      lowerText.includes('very risky') ||
      lowerText.includes('danger') ||
      lowerText.includes('overconcentrated') ||
      lowerText.includes('too concentrated') ||
      lowerText.includes('warning')
    ) {
      return 'high';
    }

    if (
      lowerText.includes('medium risk') ||
      lowerText.includes('moderate risk') ||
      lowerText.includes('some risk') ||
      lowerText.includes('consider')
    ) {
      return 'medium';
    }

    if (
      lowerText.includes('low risk') ||
      lowerText.includes('safer') ||
      lowerText.includes('well diversified') ||
      lowerText.includes('balanced')
    ) {
      return 'low';
    }

    return 'neutral';
  };

  const tone = getRiskTone(health?.aiAnalysis?.text);
  const toneBox =
    tone === 'high'
      ? 'bg-galaxy-magenta/10 text-galaxy-magenta border-white/10 shadow-neon-magenta'
      : tone === 'medium'
        ? 'bg-white/5 text-white border-white/10'
        : tone === 'low'
          ? 'bg-galaxy-cyan/10 text-galaxy-cyan border-white/10 shadow-neon-cyan'
          : 'bg-white/5 text-galaxy-ink border-white/10';

  return (
    <div className="rounded-2xl galaxy-glass border border-white/10 p-6 shadow-glass galaxy-warp">
      {/* Header */}
      <div className="flex justify-between items-center mb-4">
        <div>
          <h3 className="text-lg font-bold text-white neon-title">Portfolio Health</h3>
          <p className="text-xs text-galaxy-muted mt-1">
            AI-powered portfolio risk check
          </p>
        </div>
        <button
          onClick={fetchPortfolioHealth}
          disabled={loading}
          className="px-4 py-2 rounded-xl border border-white/10 bg-gradient-to-r from-galaxy-cyan/18 to-galaxy-magenta/12 hover:from-galaxy-cyan/22 hover:to-galaxy-magenta/16 disabled:opacity-60 text-white font-semibold text-sm transition-all flex items-center gap-2"
        >
          {loading ? (
            <>
              <span className="loader-accretion" />
              Analyzing...
            </>
          ) : (
            <>Check now</>
          )}
        </button>
      </div>

      {/* Error State */}
      {error && (
        <div className="mt-4 p-4 rounded-2xl border border-white/10 bg-galaxy-magenta/10">
          <p className="text-galaxy-magenta text-sm whitespace-pre-wrap leading-relaxed">
            Error: {error}
          </p>
          {error.includes('API Configuration') && (
            <div className="mt-3 pt-3 border-t border-white/10">
              <p className="text-white text-xs font-semibold mb-2">How to fix:</p>
              <ol className="text-galaxy-ink text-xs space-y-1 list-decimal list-inside">
                <li>Visit: <span className="font-mono text-galaxy-cyan">https://console.groq.com/keys</span></li>
                <li>Create a new API key</li>
                <li>Copy the API key</li>
                <li>Set <span className="font-mono">GROQ_API_KEY</span> in <span className="font-mono">server/.env</span></li>
                <li>Restart the backend server</li>
              </ol>
            </div>
          )}
        </div>
      )}

      {/* Portfolio Allocation Display */}
      {health && (
        <div className="space-y-4">
          {/* Portfolio Summary */}
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-2xl galaxy-glass border border-white/10 p-4">
              <p className="text-galaxy-muted text-xs">Portfolio value</p>
              <p className="text-white font-extrabold text-xl font-mono tabular-nums neon-number">
                ${parseFloat(health.totalValue).toLocaleString('en-US', { maximumFractionDigits: 2 })}
              </p>
            </div>
            <div className="rounded-2xl galaxy-glass border border-white/10 p-4">
              <p className="text-galaxy-muted text-xs">Market trend</p>
              <p className={`font-extrabold text-xl ${health.marketTrend === 'Bullish' ? 'text-galaxy-cyan' : 'text-galaxy-magenta'}`}>
                {health.marketTrend === 'Bullish' ? 'Bullish' : 'Bearish'}
              </p>
            </div>
          </div>

          {/* Allocation Breakdown */}
          <div className="space-y-2">
            <p className="text-galaxy-muted text-xs font-semibold">Asset allocation</p>
            <div className="space-y-2">
              {Object.entries(health.portfolioAllocation)
                .sort((a, b) => b[1] - a[1])
                .map(([symbol, percentage]) => {
                  const fill =
                    percentage > 50
                      ? 'bg-galaxy-magenta'
                      : percentage > 30
                        ? 'bg-white/60'
                        : 'bg-galaxy-cyan';

                  return (
                    <div key={symbol} className="flex items-center justify-between gap-3">
                      <span className="text-sm text-white font-semibold w-12">{symbol}</span>
                      <div className="flex-1 bg-white/5 rounded-full h-2 overflow-hidden border border-white/10">
                        <div
                          className={`h-full rounded-full transition-all ${fill}`}
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                      <span className="text-sm text-white font-bold w-14 text-right font-mono tabular-nums">
                        {percentage.toFixed(1)}%
                      </span>
                    </div>
                  );
                })}
            </div>
          </div>

          {/* AI Risk Assessment */}
          <div className={`border rounded-2xl p-4 mt-4 ${toneBox}`}>
            <p className="text-sm leading-relaxed">
              {displayedText}
              {loading || (health.aiAnalysis?.text && displayedText.length < health.aiAnalysis.text.length) ? (
                <span className="inline-block w-2 h-5 ml-1 bg-current animate-pulse" />
              ) : null}
            </p>
          </div>

          {/* Risk Metrics */}
          {health.aiAnalysis && (
            <div className="grid grid-cols-2 gap-3 text-sm mt-4">
              <div className="rounded-2xl galaxy-glass border border-white/10 p-4">
                <p className="text-galaxy-muted text-xs">Max concentration</p>
                <p className="text-white font-extrabold text-xl font-mono tabular-nums">
                  {Number(health.aiAnalysis.maxConcentration ?? 0).toFixed(1)}%
                </p>
              </div>
              <div className="rounded-2xl galaxy-glass border border-white/10 p-4">
                <p className="text-galaxy-muted text-xs">Number of assets</p>
                <p className="text-white font-extrabold text-xl font-mono tabular-nums">
                  {health.aiAnalysis.holdingCount ?? 0}
                </p>
              </div>
            </div>
          )}

          {/* Cache Info */}
          <p className="text-xs text-galaxy-muted mt-3">Cached for 5 minutes</p>

          {/* Empty portfolio help */}
          {health.aiAnalysis?.isEmptyPortfolio && (
            <div className="mt-4 p-4 rounded-2xl border border-white/10 bg-white/5">
              <p className="text-galaxy-ink text-sm">
                Tip: Place your first trade to build a portfolio, then run this health check again.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Empty State */}
      {!health && !loading && !error && (
        <div className="text-center py-8">
          <p className="text-galaxy-muted text-sm mb-4">
            Click "Check now" to analyze your portfolio
          </p>
          <div className="inline-flex items-center gap-2 text-xs text-galaxy-muted">
            <span className="w-2 h-2 rounded-full bg-galaxy-cyan shadow-neon-cyan" />
            Get a quick AI risk summary
          </div>
        </div>
      )}
    </div>
  );
}

export default PortfolioHealthCard;
