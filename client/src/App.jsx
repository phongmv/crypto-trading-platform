import React, { useState, useEffect } from 'react';
import TradingChart from './components/TradingChart';
import TradeForm from './components/TradeForm';
import OrderForm from './components/OrderForm';
import PortfolioTable from './components/PortfolioTable';
import OrdersList from './components/OrdersList';
import NotificationCenter from './components/NotificationCenter';
import MiniPriceChart from './components/MiniPriceChart';
import PortfolioHealthCard from './components/PortfolioHealthCard';
import SmartSignalCard from './components/SmartSignalCard';
import LoginPage from './pages/LoginPage';
import { getCryptoIcon, getCryptoColor, getCryptoBgColor } from './utils/cryptoIcons';
import io from 'socket.io-client';
import { getInitialLang, setLang as persistLang } from './utils/i18n';

/**
 * Main App Component
 * Professional Dark Mode Financial Dashboard
 * Real-time cryptocurrency trading with live charts and portfolio
 */
function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);
  const [userId, setUserId] = useState(null);
  const [balance, setBalance] = useState(0);
  const [selectedSymbol, setSelectedSymbol] = useState('BTC');
  const [isConnected, setIsConnected] = useState(false);
  const [prices, setPrices] = useState({ BTC: 0, ETH: 0, SOL: 0, XRP: 0, ADA: 0, DOGE: 0, MATIC: 0, LINK: 0 });
  const [isTradeModalOpen, setIsTradeModalOpen] = useState(false);
  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false);
  const [ordersRefreshTrigger, setOrdersRefreshTrigger] = useState(0);
  const [lang, setLang] = useState('en');

  // Check if user is logged in on mount
  useEffect(() => {
    const token = localStorage.getItem('token');
    const storedUser = localStorage.getItem('user');

    if (token && storedUser) {
      try {
        const userData = JSON.parse(storedUser);
        setIsAuthenticated(true);
        setUser(userData);
        setUserId(userData.id);
      } catch (error) {
        console.error('Failed to restore session:', error);
        localStorage.removeItem('token');
        localStorage.removeItem('user');
      }
    }
  }, []);

  // Fetch initial balance when userId changes
  useEffect(() => {
    if (userId) {
      fetchBalance();
    }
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
      // Request current prices on reconnect
      socket.emit('request:prices');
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

    socket.on('portfolio:updated', (portfolioData) => {
      // If this portfolio update is for the current user, update balance
      if (portfolioData.userId === userId) {
        setBalance(parseFloat(portfolioData.balance));
        setOrdersRefreshTrigger((prev) => prev + 1);
        console.log('✅ Portfolio updated from auto-executed order:', portfolioData);
      }
    });

    socket.on('order:executed', (orderData) => {
      // Refresh active orders list when an order is executed
      setOrdersRefreshTrigger((prev) => prev + 1);
      console.log('✅ Order executed:', orderData);
    });

    socket.on('orders:updated', (payload) => {
      // Refresh active orders list
      setOrdersRefreshTrigger((prev) => prev + 1);
      // Refresh balance in case an auto trade was executed for this user
      if (userId) fetchBalance();
      console.log('📌 Orders updated:', payload);
    });

    return () => {
      socket.off('connect');
      socket.off('disconnect');
      socket.off('prices:current');
      socket.off('prices:update');
      socket.off('trade:executed');
      socket.off('portfolio:updated');
      socket.off('order:executed');
      socket.off('orders:updated');
    };
  }, [userId]);

  const fetchBalance = async () => {
    try {
      const response = await fetch(
        `/api/balance/${userId}`
      );

      // Check content type
      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        console.error('Invalid response format for balance endpoint');
        return;
      }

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

  const handleLoginSuccess = (userData, token) => {
    setIsAuthenticated(true);
    setUser(userData);
    setUserId(userData.id);
    setBalance(parseFloat(userData.balance));
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setIsAuthenticated(false);
    setUser(null);
    setUserId(null);
    setBalance(0);
  };

  useEffect(() => {
    setLang(getInitialLang());
  }, []);

  const toggleLang = () => {
    setLang((prev) => {
      const next = prev === 'en' ? 'vi' : 'en';
      persistLang(next);
      return next;
    });
  };

  // Show login page if not authenticated
  if (!isAuthenticated) {
    return <LoginPage onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="min-h-screen bg-slate-900 text-gray-100">
      {/* Notification Center */}
      <NotificationCenter userId={userId} />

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
              {/* User Email */}
              <div className="hidden sm:block">
                <p className="text-xs text-gray-400">Logged in as</p>
                <p className="text-sm font-semibold text-white">{user?.email}</p>
              </div>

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

              {/* Language Toggle Button */}
              <button
                onClick={toggleLang}
                className="px-3 py-2 rounded-lg border border-slate-600 bg-slate-700 hover:bg-slate-600 text-xs font-semibold"
                title="Switch language"
              >
                {lang === 'en' ? 'EN' : 'VI'}
              </button>

              {/* Logout Button */}
              <button
                onClick={handleLogout}
                className="px-4 py-2 bg-red-600/20 hover:bg-red-600/30 text-red-400 border border-red-500/30 rounded-lg font-medium transition-all text-sm"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content with Sticky Ticker */}
      <main className="flex gap-4 px-4 sm:px-6 lg:px-8 py-8">
        {/* Left Content - Main Dashboard */}
        <div className="flex-1 min-w-0">
          {/* Dashboard Grid */}
          <div className="grid grid-cols-1 gap-8">
            {/* Trading Chart - Full Width */}
            <div className="w-full bg-slate-800 rounded-lg p-4 border border-slate-700">
              <TradingChart symbol={selectedSymbol} height={400} />
            </div>

            {/* Smart Signal Card */}
            <SmartSignalCard />

            {/* Portfolio Health Check */}
            <PortfolioHealthCard userId={userId} lang={lang} />

            {/* Portfolio - Full Width with Trade Button */}
            <div className="w-full relative">
              <div className="absolute top-6 right-6 z-10 flex gap-2">
                <button
                  onClick={() => setIsOrderModalOpen(true)}
                  className="px-6 py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-lg transition-all hover:shadow-lg"
                >
                  Set Order
                </button>
                <button
                  onClick={() => setIsTradeModalOpen(true)}
                  className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg transition-all hover:shadow-lg"
                >
                  Trade
                </button>
              </div>
              <PortfolioTable userId={userId} />
            </div>

            {/* Active Orders */}
            <OrdersList refreshTrigger={ordersRefreshTrigger} />
          </div>
        </div>

        {/* Right Sidebar - Sticky Live Price Ticker with Internal Scrolling */}
        <div className="hidden lg:block w-72 sticky top-20 h-[calc(100vh-120px)] z-30">
          <div className="bg-slate-800 rounded-lg border border-slate-700 overflow-hidden flex flex-col h-full">
            {/* Header - Fixed */}
            <div className="bg-slate-700 px-4 py-3 border-b border-slate-600 flex-shrink-0">
              <h3 className="text-sm font-bold text-white">Live Prices</h3>
              <p className="text-xs text-gray-400 mt-1">Click to select</p>
            </div>

            {/* Price List - Scrollable */}
            <div className="space-y-2 p-3 overflow-y-auto flex-1 scrollbar-thin scrollbar-thumb-slate-600 scrollbar-track-slate-700">
              {Object.entries(prices).map(([symbol, price]) => (
                <button
                  key={symbol}
                  onClick={() => setSelectedSymbol(symbol)}
                  className={`w-full p-3 rounded-lg border-2 transition-all text-left flex-shrink-0 ${
                    selectedSymbol === symbol
                      ? `${getCryptoBgColor(symbol)} border-${symbol === 'BTC' ? 'orange' : symbol === 'ETH' ? 'purple' : 'green'}-500`
                      : 'bg-slate-700 border-slate-600 hover:border-slate-500'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-2">
                    <div className={`w-6 h-6 rounded-full ${getCryptoBgColor(symbol)} flex items-center justify-center flex-shrink-0`}>
                      <div className={`${getCryptoColor(symbol)} text-xs`}>
                        {getCryptoIcon(symbol, 14)}
                      </div>
                    </div>
                    <span className="text-sm font-semibold text-gray-200">{symbol}</span>
                  </div>
                  <div className={`text-lg font-bold ${getCryptoColor(symbol)} mb-2`}>
                    ${parseFloat(price).toFixed(2)}
                  </div>
                  <div className={`${getCryptoColor(symbol)}`}>
                    <MiniPriceChart symbol={symbol} currentPrice={parseFloat(price)} />
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </main>

      {/* Trade Modal */}
      {isTradeModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-slate-800 rounded-lg border border-slate-700 max-w-md w-full shadow-2xl">
            <div className="flex justify-between items-center p-6 border-b border-slate-700">
              <h2 className="text-2xl font-bold text-white">Trade</h2>
              <button
                onClick={() => setIsTradeModalOpen(false)}
                className="text-gray-400 hover:text-white transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="p-6">
              <TradeForm
                userId={userId}
                onTradeSuccess={() => {
                  handleTradeSuccess();
                  setIsTradeModalOpen(false);
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Order Modal */}
      {isOrderModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-slate-800 rounded-lg border border-slate-700 max-w-md w-full shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center p-6 border-b border-slate-700 sticky top-0 bg-slate-800">
              <h2 className="text-2xl font-bold text-white">Set Automatic Order</h2>
              <button
                onClick={() => setIsOrderModalOpen(false)}
                className="text-gray-400 hover:text-white transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="p-6">
              <OrderForm
                onOrderSuccess={() => {
                  setOrdersRefreshTrigger((prev) => prev + 1);
                  setIsOrderModalOpen(false);
                }}
              />
            </div>
          </div>
        </div>
      )}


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
