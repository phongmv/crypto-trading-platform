import React, { useEffect, useRef, useState } from 'react';
import { createChart } from 'lightweight-charts';
import io from 'socket.io-client';
import { getCryptoIcon, getCryptoColor, getCryptoBgColor } from '../utils/cryptoIcons';

/**
 * TradingChart Component
 * Displays real-time price chart using lightweight-charts
 * Subscribes to Socket.io price feed for live updates
 * Persists data for each crypto symbol separately
 */
const TradingChart = ({ symbol = 'BTC', height = 400 }) => {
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

  // Chart color scheme (dark theme only)
  const colorScheme = {
    background: '#0f172a',
    textColor: '#d1d5db',
    gridColor: '#1e293b',
    upColor: '#10b981',
    downColor: '#ef4444',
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
    } else if (chartMode === 'area') {
      series = chart.addAreaSeries({
        lineColor: colors.lineColor,
        topColor: colors.areaColor,
        bottomColor: colors.background,
        lineWidth: 2,
      });
    }

    seriesRef.current = series;
  };

  const updateChart = (price) => {
    if (!seriesRef.current) return;

    const numPrice = Number(price);
    if (isNaN(numPrice)) {
      console.error('Invalid price received:', price);
      return;
    }

    const now = Math.floor(Date.now() / 1000);

    // Get data for current symbol
    const symbolData = priceDataRef.current[symbol];
    const lastDataPoint = symbolData[symbolData.length - 1];

    if (lastDataPoint && lastDataPoint.time === now) {
      // Update the last data point instead of adding a new one
      const updatedData = {
        time: now,
        value: numPrice,
      };

      symbolData[symbolData.length - 1] = updatedData;
      seriesRef.current.update(updatedData);
    } else {
      // Add new data point
      const newData = {
        time: now,
        value: numPrice,
      };

      // Keep last 100 data points
      if (symbolData.length >= 100) {
        symbolData.shift();
      }
      symbolData.push(newData);
      seriesRef.current.update(newData);
    }
  };

  // Initialize chart only once when symbol changes
  useEffect(() => {
    if (!containerRef.current) return;

    const chart = createChart(containerRef.current, {
      width: containerRef.current.clientWidth,
      height: height,
      layout: {
        background: { color: colorScheme.background },
        textColor: colorScheme.textColor,
      },
      grid: {
        vertLines: { color: colorScheme.gridColor },
        hLines: { color: colorScheme.gridColor },
      },
      timeScale: {
        timeVisible: true,
        secondsVisible: false,
      },
    });

    chartRef.current = chart;

    // Create series based on chart mode
    createSeries(chart, colorScheme);

    // Load historical data for this symbol
    const symbolData = priceDataRef.current[symbol];
    if (symbolData.length > 0) {
      // Remove duplicates and ensure data is sorted by time
      let uniqueData = [];
      const seenTimes = new Set();

      // Sort data by time first
      const sortedData = [...symbolData].sort((a, b) => a.time - b.time);

      // Remove duplicates, keeping the last occurrence
      for (const item of sortedData) {
        if (!seenTimes.has(item.time)) {
          uniqueData.push(item);
          seenTimes.add(item.time);
        }
      }

      // Set historical data
      if (uniqueData.length > 0) {
        seriesRef.current.setData(uniqueData);
        chartRef.current.timeScale().fitContent();
      }
    }

    // Handle window resize
    const handleResize = () => {
      if (containerRef.current && chartRef.current) {
        chartRef.current.applyOptions({
          width: containerRef.current.clientWidth,
        });
      }
    };
    window.addEventListener('resize', handleResize);

    // Connect to Socket.io
    const socket = io('/', {
      reconnectionDelay: 1000,
      reconnection: true,
      reconnectionAttempts: 10,
      transports: ['websocket', 'polling'],
      upgrade: true,
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      setIsConnected(true);
      console.log('✅ Connected to price feed');
      socket.emit('request:prices');
    });

    socket.on('disconnect', () => {
      setIsConnected(false);
      console.log('❌ Disconnected from price feed');
    });

    socket.on('prices:current', (prices) => {
      if (prices[symbol]) {
        updateChart(prices[symbol]);
      }
    });

    socket.on('prices:update', (priceUpdate) => {
      if (priceUpdate.symbol === symbol) {
        updateChart(priceUpdate.price);
      }
    });

    return () => {
      window.removeEventListener('resize', handleResize);
      socket.off('connect');
      socket.off('disconnect');
      socket.off('prices:current');
      socket.off('prices:update');
      if (chartRef.current) {
        chartRef.current.remove();
      }
    };
  }, [symbol, height]);

  // Update chart styling when mode changes (without recreating chart)
  useEffect(() => {
    if (!chartRef.current || !seriesRef.current) return;

    // Update chart background and text colors
    chartRef.current.applyOptions({
      layout: {
        background: { color: colorScheme.background },
        textColor: colorScheme.textColor,
      },
      grid: {
        vertLines: { color: colorScheme.gridColor },
        hLines: { color: colorScheme.gridColor },
      },
    });

    // Remove old series and create new one with updated colors
    chartRef.current.removeSeries(seriesRef.current);
    createSeries(chartRef.current, colorScheme);

    // Re-plot all historical data for current symbol with new series
    const symbolData = priceDataRef.current[symbol];
    if (symbolData.length > 0) {
      // Remove duplicates and ensure data is sorted by time
      let uniqueData = [];
      const seenTimes = new Set();

      // Sort data by time first
      const sortedData = [...symbolData].sort((a, b) => a.time - b.time);

      // Remove duplicates, keeping the last occurrence
      for (const item of sortedData) {
        if (!seenTimes.has(item.time)) {
          uniqueData.push(item);
          seenTimes.add(item.time);
        }
      }


      // Only set data if we have valid data
      if (uniqueData.length > 0) {
        seriesRef.current.setData(uniqueData);
        chartRef.current.timeScale().fitContent();
      }
    }
  }, [chartMode]);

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
