import React, { useState, useEffect, useRef, useMemo } from 'react';

/**
 * MiniPriceChart Component
 * Displays a sparkline chart showing real-time price data
 * Chart is green when price goes up and red when price goes down
 * Updates in real-time as prices change
 * Uses React.memo to prevent unnecessary re-renders
 */
const MiniPriceChart = ({ symbol, currentPrice }) => {
  const [priceHistory, setPriceHistory] = useState([]);
  const [change, setChange] = useState(0);
  const [isPositive, setIsPositive] = useState(true);
  const lastRecordedPriceRef = useRef(null);
  const lastRecordTimeRef = useRef(null);

  // Initialize price history from localStorage on mount/symbol change
  useEffect(() => {
    const storageKey = `priceHistory_${symbol}`;
    const stored = localStorage.getItem(storageKey);

    if (stored) {
      try {
        const history = JSON.parse(stored);
        setPriceHistory(history);
        if (history.length > 0) {
          lastRecordedPriceRef.current = history[history.length - 1];
        }
      } catch (e) {
        setPriceHistory([currentPrice]);
        lastRecordedPriceRef.current = currentPrice;
      }
    } else {
      setPriceHistory([currentPrice]);
      lastRecordedPriceRef.current = currentPrice;
    }

    lastRecordTimeRef.current = Date.now();
  }, [symbol]);

  // Update price history with current price in real-time
  useEffect(() => {
    if (currentPrice <= 0) return;

    const now = Date.now();

    // Only add price if it's different from the last recorded price OR if enough time has passed (500ms)
    // This prevents duplicate entries while still capturing all real price changes
    if (lastRecordedPriceRef.current !== currentPrice || (lastRecordTimeRef.current && now - lastRecordTimeRef.current >= 500)) {
      const storageKey = `priceHistory_${symbol}`;

      setPriceHistory((prevHistory) => {
        let history = [...prevHistory];

        // Add new price only if it's different
        if (history.length === 0 || history[history.length - 1] !== currentPrice) {
          history.push(currentPrice);

          // Keep only last 60 data points (real-time responsive chart)
          const maxPoints = 60;
          if (history.length > maxPoints) {
            history = history.slice(-maxPoints);
          }

          // Calculate change from oldest to newest
          if (history.length > 1) {
            const oldPrice = history[0];
            const newPrice = history[history.length - 1];
            const percentChange = ((newPrice - oldPrice) / oldPrice) * 100;
            setChange(percentChange);
            setIsPositive(percentChange >= 0);
          }

          // Save to localStorage
          localStorage.setItem(storageKey, JSON.stringify(history));

          return history;
        }

        return history;
      });

      lastRecordedPriceRef.current = currentPrice;
      lastRecordTimeRef.current = now;
    }
  }, [currentPrice, symbol]);

  // Create SVG sparkline
  const sparklineElement = useMemo(() => {
    if (priceHistory.length < 2) {
      return null;
    }

    const width = 280;
    const height = 40;
    const padding = 4;
    const graphWidth = width - padding * 2;
    const graphHeight = height - padding * 2;

    const minPrice = Math.min(...priceHistory);
    const maxPrice = Math.max(...priceHistory);
    const priceRange = maxPrice - minPrice || 1;

    // Create points for the sparkline
    const points = priceHistory.map((price, index) => {
      const x = padding + (index / (priceHistory.length - 1)) * graphWidth;
      const y = padding + graphHeight - ((price - minPrice) / priceRange) * graphHeight;
      return `${x},${y}`;
    });

    const color = isPositive ? '#10b981' : '#ef4444'; // green or red

    return (
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="w-full">
        {/* Grid lines */}
        <line x1={padding} y1={padding + graphHeight / 2} x2={width - padding} y2={padding + graphHeight / 2}
              stroke="currentColor" strokeWidth="0.5" opacity="0.2" />

        {/* Sparkline */}
        <polyline
          points={points.join(' ')}
          fill="none"
          stroke={color}
          strokeWidth="2"
          vectorEffect="non-scaling-stroke"
        />

        {/* Fill under line */}
        <polygon
          points={`${padding},${graphHeight + padding} ${points.join(' ')} ${width - padding},${graphHeight + padding}`}
          fill={color}
          opacity="0.1"
        />
      </svg>
    );
  }, [priceHistory, isPositive]);

  return (
    <div className="w-full">
      {sparklineElement}
      {priceHistory.length > 1 && (
        <div className={`text-xs font-semibold mt-1 ${isPositive ? 'text-emerald-400' : 'text-red-400'}`}>
          {isPositive ? '▲' : '▼'} {Math.abs(change).toFixed(2)}%
        </div>
      )}
    </div>
  );
};

export default React.memo(MiniPriceChart);

