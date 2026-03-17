import React, { useState, useEffect } from 'react';
import TradingChart from './components/TradingChart';
import TradeForm from './components/TradeForm';
import PortfolioTable from './components/PortfolioTable';
import io from 'socket.io-client';

/**
 * Main App Component
 * Professional Dark Mode Financial Dashboard
 * Real-time cryptocurrency trading with live charts and portfolio
 */
function App() {
  const [userId, setUserId] = useState(1);
  const [balance, setBalance] = useState(0);
  const [selectedSymbol, setSelectedSymbol] = useState('BTC');
  const [isConnected, setIsConnected] = useState(false);
  const [prices, setPrices] = useState({ BTC: 0, ETH: 0, SOL: 0 });

  // Fetch initial balance
  useEffect(() => {
    fetchBalance();
  }, [userId]);

  // Connect to real-time updates
  useEffect(() => {
    const socket = io('/', {
      transports: ['websocket', 'polling'],
      upgrade: true,
    });

    socket.on('connect', () => {
      setIsConnected(true);
      console.log('✅ Connected to server');
    });

    socket.on('disconnect', () => {
      setIsConnected(false);
      console.log('❌ Disconnected from server');
    });

    socket.on('prices:current', (priceData) => {
      const numericPrices = {};
      for (const [symbol, price] of Object.entries(priceData)) {
        numericPrices[symbol] = Number(price);
      }
      setPrices(numericPrices);
    });

    socket.on('prices:update', (priceUpdate) => {
      setPrices((prev) => ({
        ...prev,
        [priceUpdate.symbol]: Number(priceUpdate.price),
      }));
    });

    socket.on('trade:executed', (tradeData) => {
      if (tradeData.userId === userId) {
        fetchBalance();
        console.log('✅ Trade executed:', tradeData);
      }
    });

    return () => {
      socket.off('connect');
      socket.off('disconnect');
      socket.off('prices:current');
      socket.off('prices:update');
      socket.off('trade:executed');
    };
  }, [userId]);

  const fetchBalance = async () => {
    try {
      const response = await fetch(
        `/api/balance/${userId}`
      );
      const data = await response.json();
      if (data.success) {
        setBalance(parseFloat(data.balance));
      }
    } catch (error) {
      console.error('Failed to fetch balance:', error);
    }
  };

  const handleTradeSuccess = () => {
    fetchBalance();
  };

  return (
    <div className="min-h-screen bg-slate-900 text-gray-100">
      {/* Header */}
      <header className="bg-slate-800 border-b border-slate-700 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center">
                <span className="text-white font-bold text-lg">₿</span>
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white">CryptoTrade</h1>
                <p className="text-xs text-gray-400">Professional Trading Dashboard</p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              {/* Connection Status */}
              <div
                className={`flex items-center gap-2 px-3 py-1 rounded-lg ${
                  isConnected
                    ? 'bg-emerald-500/20 text-emerald-400'
                    : 'bg-red-500/20 text-red-400'
                }`}
              >
                <div
                  className={`w-2 h-2 rounded-full ${
                    isConnected ? 'bg-emerald-400' : 'bg-red-400'
                  }`}
                ></div>
                <span className="text-sm font-semibold">
                  {isConnected ? 'Connected' : 'Offline'}
                </span>
              </div>

              {/* User Balance */}
              <div className="bg-slate-700 rounded-lg px-4 py-2">
                <p className="text-xs text-gray-400">Balance</p>
                <p className="text-lg font-bold text-blue-400">
                  ${balance.toFixed(2)}
                </p>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Quick Price Ticker */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          {Object.entries(prices).map(([symbol, price]) => (
            <button
              key={symbol}
              onClick={() => setSelectedSymbol(symbol)}
              className={`p-4 rounded-lg border-2 transition-all ${
                selectedSymbol === symbol
                  ? 'bg-blue-500/20 border-blue-500'
                  : 'bg-slate-800 border-slate-700 hover:border-slate-600'
              }`}
            >
              <div className="text-sm text-gray-400 mb-1">{symbol}</div>
              <div className="text-2xl font-bold text-white">
                ${parseFloat(price).toFixed(2)}
              </div>
            </button>
          ))}
        </div>

        {/* Dashboard Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column: Chart and Form */}
          <div className="lg:col-span-2 space-y-8">
            {/* Trading Chart */}
            <div className="bg-slate-800 rounded-lg p-4 border border-slate-700">
              <TradingChart symbol={selectedSymbol} height={400} />
            </div>

            {/* Trading Form */}
            <TradeForm userId={userId} onTradeSuccess={handleTradeSuccess} />
          </div>

          {/* Right Column: Portfolio */}
          <div className="lg:col-span-1">
            <PortfolioTable userId={userId} />
          </div>
        </div>

        {/* Portfolio Table - Full Width on Mobile */}
        <div className="mt-8 block lg:hidden">
          <PortfolioTable userId={userId} />
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-slate-800 border-t border-slate-700 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 text-center text-gray-400">
          <p className="text-sm">
            © 2026 CryptoTrade Dashboard. Real-time data powered by Socket.io.
            Prices updated every second.
          </p>
        </div>
      </footer>
    </div>
  );
}

export default App;

