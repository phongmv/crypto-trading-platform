import React, { useEffect, useRef, useState } from 'react';
import { createChart } from 'lightweight-charts';
import { getCryptoIcon, getCryptoColor, getCryptoBgColor } from '../utils/cryptoIcons';
import { getSocket } from '../utils/socket';

/**
 * TradingChart Component
 * Displays real-time price chart using lightweight-charts
 * Subscribes to Socket.io price feed for live updates
 * Persists data for each crypto symbol separately
 */
const TradingChart = ({ symbol = 'BTC', height = 400, orders = [] }) => {
  const containerRef = useRef(null);
  const chartRef = useRef(null);
  const seriesRef = useRef(null);
  const socketRef = useRef(null);
  // Store price data for each symbol separately
  const priceDataRef = useRef({
    BTC: [],
    ETH: [],
    SOL: [],
    XRP: [],
    ADA: [],
    DOGE: [],
    MATIC: [],
    LINK: [],
  });
  const [isConnected, setIsConnected] = useState(false);
  const [timezone, setTimezone] = useState('');
  const [localTime, setLocalTime] = useState('');
  const [chartMode, setChartMode] = useState('area'); // area, line

  // Series colors (dark theme only)
  const colorScheme = {
    lineColor: '#3b82f6',
    areaColor: 'rgba(59, 130, 246, 0.1)',
  };

  // Get user's timezone and locale
  useEffect(() => {
    // Get timezone from device
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    setTimezone(tz);

    // Get device locale
    const locale = navigator.language || 'en-US';

    // Update local time every second using device settings
    const timer = setInterval(() => {
      const now = new Date();
      const timeString = now.toLocaleTimeString(locale, {
        timeZone: tz,
      });
      setLocalTime(timeString);
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // Helper function to create series based on chart mode
  const createSeries = (chart, colors) => {
    let series;

    if (chartMode === 'line') {
      series = chart.addLineSeries({
        color: colors.lineColor,
        lineWidth: 2,
      });
    } else {
      // area
      series = chart.addAreaSeries({
        lineColor: colors.lineColor,
        topColor: colors.areaColor,
        bottomColor: 'rgba(10, 10, 18, 0.0)',
        lineWidth: 2,
      });
    }

    seriesRef.current = series;
    return series;
  };

  /** Append a price point (max 200 per coin); ticks within the same second overwrite. */
  const updateChart = (price) => {
    const series = seriesRef.current;
    if (!series) return;

    const numPrice = Number(price);
    if (!Number.isFinite(numPrice)) return;

    const now = Math.floor(Date.now() / 1000);

    // Ensure per-symbol store exists
    if (!priceDataRef.current[symbol]) priceDataRef.current[symbol] = [];
    const symbolData = priceDataRef.current[symbol];

    const last = symbolData[symbolData.length - 1];
    const newPoint = { time: now, value: numPrice };

    if (last && last.time === now) {
      symbolData[symbolData.length - 1] = newPoint;
    } else {
      if (symbolData.length >= 200) symbolData.shift();
      symbolData.push(newPoint);
    }

    series.update(newPoint);
  };

  // Initialize chart when symbol/height changes
  useEffect(() => {
    if (!containerRef.current) return;

    // Cleanup any previous chart instance before creating a new one
    if (chartRef.current) {
      try {
        chartRef.current.remove();
      } catch (_) {
        // ignore
      }
      chartRef.current = null;
      seriesRef.current = null;
    }

    const chart = createChart(containerRef.current, {
      width: containerRef.current.clientWidth,
      height,
      layout: {
        background: { color: '#0a0a12' },
        textColor: '#cbd5e1',
      },
      grid: {
        vertLines: { color: 'rgba(255,255,255,0.06)' },
        hLines: { color: 'rgba(255,255,255,0.06)' },
      },
      rightPriceScale: {
        borderVisible: false,
      },
      timeScale: {
        borderVisible: false,
        timeVisible: true,
        secondsVisible: false,
      },
      crosshair: {
        vertLine: {
          color: 'rgba(0,255,255,0.15)',
          width: 1,
        },
        horzLine: {
          color: 'rgba(255,0,255,0.12)',
          width: 1,
        },
      },
    });

    chartRef.current = chart;

    // Create series based on chart mode
    const series = createSeries(chart, colorScheme);

    // Load historical data for this symbol
    const symbolData = priceDataRef.current[symbol] || [];
    if (symbolData.length > 0) {
      const sorted = [...symbolData].sort((a, b) => a.time - b.time);
      series.setData(sorted);
      chart.timeScale().fitContent();
    }

    // Keep the chart as wide as its container.
    const handleResize = () => {
      if (containerRef.current && chartRef.current) {
        chartRef.current.applyOptions({ width: containerRef.current.clientWidth });
      }
    };
    window.addEventListener('resize', handleResize);

    const socket = getSocket();
    socketRef.current = socket;

    // Live prices: snapshot on connect, then one event per tick.
    const onConnect = () => {
      setIsConnected(true);
      socket.emit('request:prices');
    };

    const onDisconnect = () => {
      setIsConnected(false);
    };

    const onPricesCurrent = (prices) => {
      if (prices?.[symbol]) updateChart(prices[symbol]);
    };

    const onPricesUpdate = (priceUpdate) => {
      if (priceUpdate?.symbol === symbol) updateChart(priceUpdate.price);
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('prices:current', onPricesCurrent);
    socket.on('prices:update', onPricesUpdate);

    // If already connected, request immediately
    if (socket.connected) {
      onConnect();
    }

    return () => {
      window.removeEventListener('resize', handleResize);
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('prices:current', onPricesCurrent);
      socket.off('prices:update', onPricesUpdate);

      if (chartRef.current) {
        try {
          chartRef.current.remove();
        } catch (_) {
          // ignore
        }
        chartRef.current = null;
        seriesRef.current = null;
      }
    };
  }, [symbol, height, chartMode]);

  // Dashed lines for this symbol's open orders, like an exchange chart.
  useEffect(() => {
    const series = seriesRef.current;
    if (!series) return undefined;
    const lines = orders
      .filter((o) => o.symbol === symbol)
      .map((o) => series.createPriceLine({
        price: Number(o.price),
        color: o.side === 'BUY' ? '#22d3ee' : '#f472b6',
        lineWidth: 1,
        lineStyle: 2,
        axisLabelVisible: true,
        title: `${o.type === 'STOP' ? 'Stop' : 'Limit'} ${o.side} ${Number(o.quantity)}`,
      }));
    return () => lines.forEach((l) => {
      try { series.removePriceLine(l); } catch (_) { /* series already removed */ }
    });
  }, [orders, symbol, height, chartMode]);

  return (
    <div className="w-full">
      {/* Chart Header */}
      <div className="flex items-center justify-between mb-4 px-4 py-3 bg-slate-800 rounded-lg">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-full ${getCryptoBgColor(symbol)} flex items-center justify-center`}>
            <div className={`${getCryptoColor(symbol)}`}>
              {getCryptoIcon(symbol, 20)}
            </div>
          </div>
          <div>
            <h3 className={`text-xl font-bold ${getCryptoColor(symbol)}`}>{symbol}/USD</h3>
            <p className="text-xs text-gray-400 mt-1">
              {timezone} • {localTime}
            </p>
          </div>
        </div>
        <div
          className={`flex items-center gap-2 ${
            isConnected ? 'text-emerald-400' : 'text-red-400'
          }`}
        >
          <div
            className={`w-2 h-2 rounded-full ${
              isConnected ? 'bg-emerald-400' : 'bg-red-400'
            }`}
          ></div>
          <span className="text-sm">
            {isConnected ? 'Live' : 'Disconnected'}
          </span>
        </div>
      </div>

      {/* Chart Mode Selector */}
      <div className="flex gap-2 mb-3 px-2">
        <div className="flex gap-1">
          {['area', 'line'].map((mode) => (
            <button
              key={mode}
              onClick={() => setChartMode(mode)}
              className={`px-3 py-1 rounded text-xs font-semibold transition-all ${
                chartMode === mode
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-700 text-gray-300 hover:bg-slate-600'
              }`}
            >
              {mode.charAt(0).toUpperCase() + mode.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Chart Container */}
      <div
        ref={containerRef}
        className="rounded-lg overflow-hidden border border-slate-700"
      ></div>
    </div>
  );
};

export default TradingChart;
