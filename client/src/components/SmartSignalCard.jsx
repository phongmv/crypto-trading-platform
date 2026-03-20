import React, { useMemo, useState } from 'react';

function signalStyles(signal) {
  switch (signal) {
    case 'BUY':
      return {
        badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
        panel: 'bg-emerald-900/30 border-emerald-700/40',
      };
    case 'SELL':
      return {
        badge: 'bg-red-500/20 text-red-300 border-red-500/30',
        panel: 'bg-red-900/30 border-red-700/40',
      };
    default:
      return {
        badge: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
        panel: 'bg-slate-700/40 border-slate-600',
      };
  }
}

export default function SmartSignalCard() {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  const styles = useMemo(() => signalStyles(data?.signal), [data?.signal]);

  const fetchSignal = async () => {
    setLoading(true);
    setError(null);

    try {
      const resp = await fetch('/api/signal');
      const json = await resp.json();

      if (!resp.ok || !json?.success) {
        throw new Error(json?.error || 'Failed to fetch smart signal');
      }

      setData(json.data);
    } catch (e) {
      setError(e.message);
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-slate-800 rounded-lg border border-slate-700 p-6 shadow-lg">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-white">🧠 Smart Signal</h3>
          <p className="text-xs text-gray-400 mt-1">AI market signal based on BTC/ETH 24h momentum</p>
        </div>
        <button
          onClick={fetchSignal}
          disabled={loading}
          className="px-4 py-2 bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 disabled:from-gray-600 disabled:to-gray-700 text-white rounded-lg font-medium text-sm transition-all transform hover:scale-105 disabled:scale-100 flex items-center gap-2"
        >
          {loading ? (
            <>
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              Thinking...
            </>
          ) : (
            <>⚡ Get signal</>
          )}
        </button>
      </div>

      {error && (
        <div className="mt-4 p-4 bg-red-900/40 border border-red-700/40 rounded-lg">
          <p className="text-red-200 text-sm">❌ {error}</p>
        </div>
      )}

      {data && (
        <div className="mt-4 space-y-3">
          <div className={`p-4 rounded-lg border ${styles.panel}`}>
            <div className="flex items-center justify-between gap-3">
              <div className={`px-3 py-1 rounded-full text-xs font-bold border ${styles.badge}`}>
                {data.signal}
              </div>
              <div className="text-xs text-gray-300">
                Confidence: <span className="font-semibold text-white">{data.confidence}%</span>
              </div>
            </div>

            <p className="mt-3 text-sm text-gray-100 leading-relaxed">{data.reasoning}</p>
          </div>

          {/* 24h snapshot */}
          <div className="grid grid-cols-2 gap-3">
            {(data.market?.assets || []).map((a) => (
              <div key={a.symbol} className="bg-slate-700/40 border border-slate-600 rounded-lg p-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-white">{a.symbol}</span>
                  <span className={`text-xs font-semibold ${a.priceChangePercent24h >= 0 ? 'text-emerald-300' : 'text-red-300'}`}>
                    {a.priceChangePercent24h >= 0 ? '+' : ''}{a.priceChangePercent24h.toFixed(2)}%
                  </span>
                </div>
                <p className="mt-2 text-xs text-gray-300">
                  Volume(24h): <span className="font-mono text-gray-100">{Number(a.quoteVolume24h).toLocaleString('en-US', { maximumFractionDigits: 0 })}</span>
                </p>
                <p className="text-xs text-gray-300">
                  Last: <span className="font-mono text-gray-100">${Number(a.lastPrice).toLocaleString('en-US', { maximumFractionDigits: 2 })}</span>
                </p>
              </div>
            ))}
          </div>

          {/* Disclaimer */}
          <p className="text-xs text-gray-400 mt-2 italic">
            {data.disclaimer || 'Thông tin chỉ mang tính chất tham khảo, không phải lời khuyên đầu tư'}
          </p>
        </div>
      )}

      {!data && !loading && !error && (
        <div className="mt-6 text-center text-sm text-gray-400">
          Click <span className="font-semibold text-gray-200">Get signal</span> to see what AI would do right now.
          <div className="mt-2 text-xs text-gray-500 italic">
            Thông tin chỉ mang tính chất tham khảo, không phải lời khuyên đầu tư
          </div>
        </div>
      )}
    </div>
  );
}

