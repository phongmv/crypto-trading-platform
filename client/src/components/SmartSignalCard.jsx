import React, { useMemo, useState } from 'react';

function signalStyles(signal) {
  switch (signal) {
    case 'BUY':
      return {
        badge: 'bg-galaxy-cyan/15 text-galaxy-cyan border-white/10 shadow-neon-cyan',
        panel: 'bg-galaxy-cyan/10 border-white/10',
      };
    case 'SELL':
      return {
        badge: 'bg-galaxy-magenta/15 text-galaxy-magenta border-white/10 shadow-neon-magenta',
        panel: 'bg-galaxy-magenta/10 border-white/10',
      };
    default:
      return {
        badge: 'bg-white/5 text-galaxy-ink border-white/10',
        panel: 'bg-white/5 border-white/10',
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
    <div className="rounded-2xl galaxy-glass border border-white/10 p-6 shadow-glass">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-white neon-title">🧠 Smart Signal</h3>
          <p className="text-xs text-galaxy-muted mt-1">BTC/ETH 24h momentum + volume → one action</p>
        </div>
        <button
          onClick={fetchSignal}
          disabled={loading}
          className="relative overflow-hidden px-4 py-2 rounded-xl border border-white/10 bg-gradient-to-r from-galaxy-cyan/15 to-galaxy-magenta/10 text-white text-sm font-semibold hover:from-galaxy-cyan/20 hover:to-galaxy-magenta/15 transition-all"
        >
          <span className="relative z-10 inline-flex items-center gap-2">
            {loading ? (
              <>
                <span className="loader-accretion" />
                Thinking...
              </>
            ) : (
              <>⚡ Get signal</>
            )}
          </span>
        </button>
      </div>

      {error && (
        <div className="mt-4 p-4 rounded-xl bg-galaxy-magenta/10 border border-white/10">
          <p className="text-galaxy-magenta text-sm">❌ {error}</p>
        </div>
      )}

      {data && (
        <div className="mt-4 space-y-3">
          <div className={`p-4 rounded-xl border ${styles.panel}`}>
            <div className="flex items-center justify-between gap-3">
              <div className={`px-3 py-1 rounded-full text-xs font-bold border ${styles.badge}`}>
                {data.signal}
              </div>
              <div className="text-xs text-galaxy-muted">
                Confidence: <span className="font-semibold text-white">{data.confidence}%</span>
              </div>
            </div>

            <p className="mt-3 text-sm text-gray-100 leading-relaxed">{data.reasoning}</p>
          </div>

          {/* 24h snapshot */}
          <div className="grid grid-cols-2 gap-3">
            {(data.market?.assets || []).map((a) => (
              <div key={a.symbol} className="rounded-xl galaxy-glass border border-white/10 p-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-white neon-title">{a.symbol}</span>
                  <span className={`text-xs font-semibold ${a.priceChangePercent24h >= 0 ? 'text-galaxy-cyan' : 'text-galaxy-magenta'}`}>
                    {a.priceChangePercent24h >= 0 ? '+' : ''}{a.priceChangePercent24h.toFixed(2)}%
                  </span>
                </div>
                <p className="mt-2 text-xs text-galaxy-muted">
                  Volume(24h): <span className="font-mono text-gray-100">{Number(a.quoteVolume24h).toLocaleString('en-US', { maximumFractionDigits: 0 })}</span>
                </p>
                <p className="text-xs text-galaxy-muted">
                  Last: <span className="font-mono text-gray-100">${Number(a.lastPrice).toLocaleString('en-US', { maximumFractionDigits: 2 })}</span>
                </p>
              </div>
            ))}
          </div>

          {/* Disclaimer */}
          <p className="text-xs text-galaxy-muted mt-2 italic">
            {data.disclaimer || 'Thông tin chỉ mang tính chất tham khảo, không phải lời khuyên đầu tư'}
          </p>
        </div>
      )}

      {!data && !loading && !error && (
        <div className="mt-6 text-center text-sm text-galaxy-muted">
          Click <span className="font-semibold text-white">Get signal</span> to see what AI would do right now.
          <div className="mt-2 text-xs text-galaxy-muted italic">
            Thông tin chỉ mang tính chất tham khảo, không phải lời khuyên đầu tư
          </div>
        </div>
      )}
    </div>
  );
}
