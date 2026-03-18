import React, { useEffect, useRef, useState } from 'react';
import { createChart } from 'lightweight-charts';
import io from 'socket.io-client';
import { getCryptoIcon, getCryptoColor, getCryptoBgColor } from '../utils/cryptoIcons';

/**
 * TradingChart Component
 * Displays real-time price chart using lightweight-charts
 * Subscribes to Socket.io price feed for live updates
 */
const TradingChart = ({ symbol = 'BTC', height = 400 }) => {
  const containerRef = useRef(null);
  const chartRef = useRef(null);
  const seriesRef = useRef(null);
  const socketRef = useRef(null);
  const [priceData, setPriceData] = useState([]);
  const [isConnected, setIsConnected] = useState(false);
  const [timezone, setTimezone] = useState('');
  const [localTime, setLocalTime] = useState('');
  const [chartMode, setChartMode] = useState('candlestick'); // candlestick, line, bar, area
  const [theme, setTheme] = useState('dark'); // dark, light, professional

  // Chart color schemes based on theme
  const colorSchemes = {
    dark: {
      background: '#0f172a',
      textColor: '#d1d5db',
      gridColor: '#1e293b',
      upColor: '#10b981',
      downColor: '#ef4444',
      lineColor: '#3b82f6',
      areaColor: 'rgba(59, 130, 246, 0.1)',
    },
    light: {
      background: '#ffffff',
      textColor: '#1f2937',
      gridColor: '#e5e7eb',
      upColor: '#059669',
      downColor: '#dc2626',
      lineColor: '#2563eb',
      areaColor: 'rgba(37, 99, 235, 0.1)',
    },
    professional: {
      background: '#1a1f2e',
      textColor: '#c5cfe9',
      gridColor: '#2d3748',
      upColor: '#00d9a3',
      downColor: '#ff6b6b',
      lineColor: '#4a9eff',
      areaColor: 'rgba(74, 158, 255, 0.15)',
    },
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

  useEffect(() => {
    // Initialize chart
    if (!containerRef.current) return;

    const colors = colorSchemes[theme];

    const chart = createChart(containerRef.current, {
      width: containerRef.current.clientWidth,
      height: height,
      layout: {
        background: { color: colors.background },
        textColor: colors.textColor,
      },
      grid: {
        vertLines: { color: colors.gridColor },
        hLines: { color: colors.gridColor },
      },
      timeScale: {
        timeVisible: true,
        secondsVisible: false,
        timeFormatter: (businessDayOrTimestamp) => {
          const locale = navigator.language || 'en-US';
          const timestamp = typeof businessDayOrTimestamp === 'number'
            ? businessDayOrTimestamp
            : businessDayOrTimestamp.timestamp;
          const date = new Date(timestamp * 1000);
          return date.toLocaleString(locale, {
            timeZone: timezone,
            month: 'short',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
          });
        },
      },
    });

    chartRef.current = chart;

    // Create series based on chart mode
    let series;
    if (chartMode === 'candlestick') {
      series = chart.addCandlestickSeries({
        upColor: colors.upColor,
        downColor: colors.downColor,
        borderUpColor: colors.upColor,
        borderDownColor: colors.downColor,
        wickUpColor: colors.upColor,
        wickDownColor: colors.downColor,
      });
    } else if (chartMode === 'line') {
      series = chart.addLineSeries({
        color: colors.lineColor,
        lineWidth: 2,
      });
    } else if (chartMode === 'bar') {
      series = chart.addBarSeries({
        upColor: colors.upColor,
        downColor: colors.downColor,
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
  }, [symbol, height, chartMode, theme, timezone]);

  const updateChart = (price) => {
    if (!seriesRef.current) return;

    const numPrice = Number(price);
    if (isNaN(numPrice)) {
      console.error('Invalid price received:', price);
      return;
    }

    const now = Math.floor(Date.now() / 1000);

    if (chartMode === 'candlestick' || chartMode === 'bar') {
      const newCandle = {
        time: now,
        open: numPrice,
        high: numPrice * 1.001,
        low: numPrice * 0.999,
        close: numPrice,
      };
      setPriceData((prev) => [...prev.slice(-99), newCandle]);
      seriesRef.current.update(newCandle);
    } else if (chartMode === 'line' || chartMode === 'area') {
      const newPoint = {
        time: now,
        value: numPrice,
      };
      setPriceData((prev) => [...prev.slice(-99), newPoint]);
      seriesRef.current.update(newPoint);
    }
  };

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
          {['candlestick', 'line', 'bar', 'area'].map((mode) => (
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

        {/* Theme Selector */}
        <div className="flex gap-1 ml-auto">
          {['dark', 'light', 'professional'].map((thm) => (
            <button
              key={thm}
              onClick={() => setTheme(thm)}
              className={`px-3 py-1 rounded text-xs font-semibold transition-all ${
                theme === thm
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-700 text-gray-300 hover:bg-slate-600'
              }`}
            >
              {thm.charAt(0).toUpperCase() + thm.slice(1)}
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

