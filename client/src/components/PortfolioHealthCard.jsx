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
          throw new Error(
            `⚠️ API Configuration Error: ${errorMsg}\n\n` +
            `Please set your GROQ_API_KEY in server/.env file.\n` +
            `Get it from: https://console.groq.com/keys`
          );
        }

        throw new Error(errorMsg);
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
   * Determine background color based on risk level
   */
  const getRiskColor = (text) => {
    if (!text) return 'bg-slate-700';

    const lowerText = text.toLowerCase();

    // High risk indicators
    if (
      lowerText.includes('high risk') ||
      lowerText.includes('very risky') ||
      lowerText.includes('danger') ||
      lowerText.includes('overconcentrated') ||
      lowerText.includes('too concentrated') ||
      lowerText.includes('warning')
    ) {
      return 'bg-red-900 border-red-700';
    }

    // Medium risk indicators
    if (
      lowerText.includes('medium risk') ||
      lowerText.includes('moderate risk') ||
      lowerText.includes('some risk') ||
      lowerText.includes('consider')
    ) {
      return 'bg-yellow-900 border-yellow-700';
    }

    // Low risk indicators
    if (
      lowerText.includes('low risk') ||
      lowerText.includes('safer') ||
      lowerText.includes('well diversified') ||
      lowerText.includes('balanced')
    ) {
      return 'bg-green-900 border-green-700';
    }

    return 'bg-blue-900 border-blue-700';
  };

  /**
   * Get text color based on risk level
   */
  const getRiskTextColor = (text) => {
    if (!text) return 'text-gray-300';

    const lowerText = text.toLowerCase();

    if (
      lowerText.includes('high risk') ||
      lowerText.includes('very risky') ||
      lowerText.includes('danger') ||
      lowerText.includes('overconcentrated') ||
      lowerText.includes('too concentrated') ||
      lowerText.includes('warning')
    ) {
      return 'text-red-200';
    }

    if (
      lowerText.includes('medium risk') ||
      lowerText.includes('moderate risk') ||
      lowerText.includes('some risk') ||
      lowerText.includes('consider')
    ) {
      return 'text-yellow-200';
    }

    if (
      lowerText.includes('low risk') ||
      lowerText.includes('safer') ||
      lowerText.includes('well diversified') ||
      lowerText.includes('balanced')
    ) {
      return 'text-green-200';
    }

    return 'text-blue-200';
  };

  return (
    <div className="bg-slate-800 rounded-lg border border-slate-700 p-6 shadow-lg">
      {/* Header */}
      <div className="flex justify-between items-center mb-4">
        <div>
          <h3 className="text-lg font-bold text-white">💚 Portfolio Health</h3>
          <p className="text-xs text-gray-400 mt-1">
            AI-powered portfolio risk check
          </p>
        </div>
        <button
          onClick={fetchPortfolioHealth}
          disabled={loading}
          className="px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 disabled:from-gray-600 disabled:to-gray-700 text-white rounded-lg font-medium text-sm transition-all transform hover:scale-105 disabled:scale-100 flex items-center gap-2"
        >
          {loading ? (
            <>
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              Analyzing...
            </>
          ) : (
            <>
              🔍 Check now
            </>
          )}
        </button>
      </div>

      {/* Error State */}
      {error && (
        <div className="mt-4 p-4 bg-red-900 border border-red-700 rounded-lg">
          <p className="text-red-200 text-sm whitespace-pre-wrap leading-relaxed">
            ❌ Error: {error}
          </p>
          {error.includes('API Configuration') && (
            <div className="mt-3 pt-3 border-t border-red-700">
              <p className="text-red-100 text-xs font-semibold mb-2">💡 How to fix:</p>
              <ol className="text-red-200 text-xs space-y-1 list-decimal list-inside">
                <li>Visit: <span className="font-mono text-blue-300">https://console.groq.com/keys</span></li>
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
            <div className="bg-slate-700 rounded p-3">
              <p className="text-gray-400 text-xs">Portfolio value</p>
              <p className="text-white font-bold text-lg">
                ${parseFloat(health.totalValue).toLocaleString('en-US', { maximumFractionDigits: 2 })}
              </p>
            </div>
            <div className="bg-slate-700 rounded p-3">
              <p className="text-gray-400 text-xs">Market trend</p>
              <p className={`font-bold text-lg ${health.marketTrend === 'Bullish' ? 'text-green-400' : 'text-red-400'}`}>
                {health.marketTrend === 'Bullish' ? '📈 Bullish' : '📉 Bearish'}
              </p>
            </div>
          </div>

          {/* Allocation Breakdown */}
          <div className="space-y-2">
            <p className="text-gray-400 text-xs font-semibold">Asset allocation:</p>
            <div className="space-y-2">
              {Object.entries(health.portfolioAllocation)
                .sort((a, b) => b[1] - a[1])
                .map(([symbol, percentage]) => (
                  <div key={symbol} className="flex items-center justify-between">
                    <span className="text-sm text-gray-300 font-medium">{symbol}</span>
                    <div className="flex-1 mx-3 bg-slate-700 rounded-full h-2 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          percentage > 50
                            ? 'bg-red-500'
                            : percentage > 30
                            ? 'bg-yellow-500'
                            : 'bg-green-500'
                        }`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                    <span className="text-sm text-white font-bold w-12 text-right">
                      {percentage.toFixed(1)}%
                    </span>
                  </div>
                ))}
            </div>
          </div>

          {/* AI Risk Assessment */}
          <div className={`border rounded-lg p-4 mt-4 ${getRiskColor(health.aiAnalysis?.text)}`}>
            <p className={`text-sm leading-relaxed ${getRiskTextColor(health.aiAnalysis?.text)}`}>
              {displayedText}
              {loading || (health.aiAnalysis?.text && displayedText.length < health.aiAnalysis.text.length) && (
                <span className="inline-block w-2 h-5 ml-1 bg-current animate-pulse" />
              )}
            </p>
          </div>

          {/* Risk Metrics */}
          {health.aiAnalysis && (
            <div className="grid grid-cols-2 gap-3 text-sm mt-4">
              <div className="bg-slate-700 rounded p-3">
                <p className="text-gray-400 text-xs">Max concentration</p>
                <p className="text-white font-bold text-lg">
                  {Number(health.aiAnalysis.maxConcentration ?? 0).toFixed(1)}%
                </p>
              </div>
              <div className="bg-slate-700 rounded p-3">
                <p className="text-gray-400 text-xs">Number of assets</p>
                <p className="text-white font-bold text-lg">
                  {health.aiAnalysis.holdingCount ?? 0}
                </p>
              </div>
            </div>
          )}

          {/* Cache Info */}
          <p className="text-xs text-gray-500 mt-3">⏱️ Cached for 5 minutes</p>

          {/* Empty portfolio help */}
          {health.aiAnalysis?.isEmptyPortfolio && (
            <div className="mt-4 p-4 bg-slate-700/40 border border-slate-600 rounded-lg">
              <p className="text-gray-200 text-sm">
                Tip: Place your first trade to build a portfolio, then run this health check again.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Empty State */}
      {!health && !loading && !error && (
        <div className="text-center py-8">
          <p className="text-gray-400 text-sm mb-4">
            Click "Check now" to analyze your portfolio
          </p>
          <div className="inline-flex items-center gap-2 text-xs text-gray-500">
            <span>💡</span>
            Get a quick AI risk summary
          </div>
        </div>
      )}
    </div>
  );
}

export default PortfolioHealthCard;
