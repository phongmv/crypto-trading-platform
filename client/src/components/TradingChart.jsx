import React, { useEffect, useRef, useState } from 'react';
import { createChart } from 'lightweight-charts';
import io from 'socket.io-client';

/**
 * TradingChart Component
 * Displays real-time price chart using lightweight-charts
 * Subscribes to Socket.io price feed for live updates
 */
const TradingChart = ({ symbol = 'BTC', height = 400 }) => {
  const containerRef = useRef(null);
  const chartRef = useRef(null);
  const candleSeriesRef = useRef(null);
  const socketRef = useRef(null);
  const [priceData, setPriceData] = useState([]);
  const [isConnected, setIsConnected] = useState(false);
  const [timezone, setTimezone] = useState('');
  const [localTime, setLocalTime] = useState('');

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

    const chart = createChart(containerRef.current, {
      width: containerRef.current.clientWidth,
      height: height,
      layout: {
        background: { color: '#0f172a' },
        textColor: '#d1d5db',
      },
      grid: {
        vertLines: { color: '#1e293b' },
        hLines: { color: '#1e293b' },
      },
      timeScale: {
        timeVisible: true,
        secondsVisible: false,
        // Format time based on user's device timezone and locale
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
    const candleSeries = chart.addCandlestickSeries({
      upColor: '#10b981',
      downColor: '#ef4444',
      borderUpColor: '#10b981',
      borderDownColor: '#ef4444',
      wickUpColor: '#10b981',
      wickDownColor: '#ef4444',
    });
    candleSeriesRef.current = candleSeries;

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
      // Request current prices after reconnecting
      socket.emit('request:prices');
    });

    socket.on('disconnect', () => {
      setIsConnected(false);
      console.log('❌ Disconnected from price feed');
    });

    // Subscribe to price updates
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

    // Cleanup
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

  const updateChart = (price) => {
    if (!candleSeriesRef.current) return;

    // Convert price to number in case it's received as a string from socket.io
    const numPrice = Number(price);
    if (isNaN(numPrice)) {
      console.error('Invalid price received:', price);
      return;
    }

    const now = Math.floor(Date.now() / 1000);
    const newCandle = {
      time: now,
      open: numPrice,
      high: numPrice * 1.001,
      low: numPrice * 0.999,
      close: numPrice,
    };

    setPriceData((prev) => [...prev.slice(-99), newCandle]);
    candleSeriesRef.current.update(newCandle);
  };

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-2 px-4 py-2 bg-slate-800 rounded-lg">
        <div>
          <h3 className="text-xl font-bold text-white">{symbol}/USD</h3>
          <p className="text-xs text-gray-400 mt-1">
            {timezone} • {localTime}
          </p>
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
      <div
        ref={containerRef}
        className="rounded-lg overflow-hidden border border-slate-700"
      ></div>
    </div>
  );
};

export default TradingChart;

