import React from 'react';
import { getCryptoIcon, getCryptoColor, getCryptoBgColor } from '../utils/cryptoIcons';
import { usePrices } from '../contexts/PriceContext';
import MiniPriceChart from './MiniPriceChart';

/**
 * LivePricesTicker Component
 * Right sidebar displaying all live prices in real-time
 * Each cryptocurrency price updates instantly as market data arrives
 */
const LivePricesTicker = ({ selectedSymbol, onSelectSymbol }) => {
  const { prices, isConnected } = usePrices();

  return (
    <div className="rounded-2xl galaxy-glass border border-white/10 overflow-hidden flex flex-col h-full shadow-glass">
      {/* Header - Fixed */}
      <div className="bg-white/5 px-4 py-3 border-b border-white/10 flex-shrink-0">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-white neon-title">Live Prices</h3>
            <p className="text-xs text-galaxy-muted mt-1">Real-time updates</p>
          </div>
          <div
            className={`w-2 h-2 rounded-full transition-colors ${isConnected ? 'bg-galaxy-cyan' : 'bg-galaxy-magenta'
              }`}
            title={isConnected ? 'Connected' : 'Disconnected'}
          />
        </div>
      </div>

      {/* Price List - Scrollable */}
      <div className="space-y-2 p-3 overflow-y-auto flex-1">
        {Object.entries(prices).map(([symbol, price]) => (
          <PriceCard
            key={symbol}
            symbol={symbol}
            price={price}
            isSelected={selectedSymbol === symbol}
            onSelect={onSelectSymbol}
          />
        ))}
      </div>
    </div>
  );
};

/** One coin card. Memoized: only the coin whose price changed re-renders. */
const PriceCard = React.memo(({ symbol, price, isSelected, onSelect }) => {
  return (
    <button
      onClick={() => onSelect(symbol)}
      className={`w-full p-3 rounded-xl border transition-all text-left flex-shrink-0 ${isSelected
        ? 'bg-white/5 border-galaxy-cyan/50 shadow-neon-cyan'
        : 'bg-white/5 border-white/10 hover:border-white/20 hover:bg-galaxy-surface/40'
        }`}
    >
      <div className="flex items-center gap-2 mb-2">
        <div
          className={`w-6 h-6 rounded-full ${getCryptoBgColor(symbol)} flex items-center justify-center flex-shrink-0 border border-white/10`}
        >
          <div className={`${getCryptoColor(symbol)} text-xs`}>
            {getCryptoIcon(symbol, 14)}
          </div>
        </div>
        <span className="text-sm font-semibold text-gray-200">{symbol}</span>
      </div>
      <div
        className={`text-lg font-bold ${getCryptoColor(symbol)} mb-2 font-mono tabular-nums transition-colors duration-300`}
      >
        ${parseFloat(price).toFixed(2)}
      </div>
      <div className={`${getCryptoColor(symbol)}`}>
        <MiniPriceChart symbol={symbol} currentPrice={parseFloat(price)} />
      </div>
    </button>
  );
});

PriceCard.displayName = 'PriceCard';

export default LivePricesTicker;

