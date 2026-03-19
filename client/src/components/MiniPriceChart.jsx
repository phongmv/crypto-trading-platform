import React, { useState, useEffect } from 'react';

/**
 * MiniPriceChart Component
 * Displays a sparkline chart showing the last 7 days of price data
 * Chart is green when price goes up and red when price goes down
 */
const MiniPriceChart = ({ symbol, currentPrice }) => {
  const [priceHistory, setPriceHistory] = useState([]);
  const [change, setChange] = useState(0);
  const [isPositive, setIsPositive] = useState(true);

  // Initialize price history from localStorage
  useEffect(() => {
    const storageKey = `priceHistory_${symbol}`;
    const stored = localStorage.getItem(storageKey);

    if (stored) {
      try {
        const history = JSON.parse(stored);
        setPriceHistory(history);
      } catch (e) {
        setPriceHistory([currentPrice]);
      }
    } else {
      setPriceHistory([currentPrice]);
    }
  }, [symbol]);

  // Update price history with current price
  useEffect(() => {
    if (currentPrice <= 0) return;

    const storageKey = `priceHistory_${symbol}`;
    let history = [...priceHistory];

    // Add new price
    history.push(currentPrice);

    // Keep only last 7 days of data (assuming 1 price per minute, 60*24*7 = 10,080 points)
    // For demo, we'll limit to 168 points (one per hour for 7 days)
    const maxPoints = 168;
    if (history.length > maxPoints) {
      history = history.slice(-maxPoints);
    }

    setPriceHistory(history);

    // Calculate change
    if (history.length > 1) {
      const oldPrice = history[0];
      const newPrice = history[history.length - 1];
      const percentChange = ((newPrice - oldPrice) / oldPrice) * 100;
      setChange(percentChange);
      setIsPositive(percentChange >= 0);
    }

    // Save to localStorage
    localStorage.setItem(storageKey, JSON.stringify(history));
  }, [currentPrice]);

  // Create SVG sparkline
  const createSparkline = () => {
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
  };

  return (
    <div className="w-full">
      {createSparkline()}
      {priceHistory.length > 1 && (
        <div className={`text-xs font-semibold mt-1 ${isPositive ? 'text-emerald-400' : 'text-red-400'}`}>
          {isPositive ? '▲' : '▼'} {Math.abs(change).toFixed(2)}%
        </div>
      )}
    </div>
  );
};

export default MiniPriceChart;

