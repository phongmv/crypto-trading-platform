import React, { useState, useEffect } from 'react';
import TradingChart from './components/TradingChart';
import OrderPanel from './components/OrderPanel';
import PortfolioTable from './components/PortfolioTable';
import OrdersList from './components/OrdersList';
import NotificationCenter from './components/NotificationCenter';
import AIInsightsTabs from './components/AIInsightsTabs';
import LivePricesTicker from './components/LivePricesTicker';
import LoginPage from './pages/LoginPage';
import { authenticateSocket, logoutSocket } from './utils/socket';
import useAnimatedNumber from './components/useAnimatedNumber';
import TransactionHistory from './components/TransactionHistory';
import { TradingProvider, useTrading } from './contexts/TradingContext';

/** Root component: restores the session and switches between login and dashboard. */
function App() {
  const [user, setUser] = useState(null);

  // Restore the session saved in localStorage after a page reload.
  useEffect(() => {
    const token = localStorage.getItem('token');
    const storedUser = localStorage.getItem('user');
    if (!token || !storedUser) return;
    try {
      setUser(JSON.parse(storedUser));
      authenticateSocket();
    } catch (error) {
      console.error('Failed to restore session:', error);
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    }
  }, []);

  /** Save the user in state and join their private socket room. */
  const handleLoginSuccess = (userData) => {
    setUser(userData);
    authenticateSocket();
  };

  /** Leave the socket room and clear the stored session. */
  const handleLogout = () => {
    logoutSocket();
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  };

  if (!user) return <LoginPage onLoginSuccess={handleLoginSuccess} />;

  return (
    <TradingProvider key={user.id}>
      <Dashboard user={user} onLogout={handleLogout} />
    </TradingProvider>
  );
}

/** Main screen; selectedSymbol is shared by the chart, order panel and price list. */
function Dashboard({ user, onLogout }) {
  const { account, openOrders } = useTrading();
  const [selectedSymbol, setSelectedSymbol] = useState('BTC');
  const animatedAvailable = useAnimatedNumber(account.available, { durationMs: 500 });

  return (
    <div className="galaxy-bg min-h-screen text-galaxy-ink">
      <NotificationCenter />

      <header className="sticky top-0 z-50 w-full">
        <div className="w-full px-4 sm:px-6 lg:px-8 py-4 galaxy-glass galaxy-warp">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-galaxy-cyan/30 to-galaxy-magenta/20 border border-white/10 shadow-neon-cyan flex items-center justify-center">
                <span className="text-white font-bold text-lg neon-title">₿</span>
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white neon-title">CryptoTrade</h1>
                <p className="text-xs text-galaxy-muted hidden sm:block">Professional Paper Trading Dashboard</p>
              </div>
            </div>

            <div className="flex items-center gap-3 sm:gap-4">
              <div className="hidden md:block">
                <p className="text-xs text-galaxy-muted">Logged in as</p>
                <p className="text-sm font-semibold text-white">{user.email}</p>
              </div>
              <div className="px-4 py-2 rounded-xl galaxy-glass border border-white/10">
                <p className="text-xs text-galaxy-muted">Available USDT</p>
                <p className="text-lg font-bold text-galaxy-cyan neon-number">${animatedAvailable.toFixed(2)}</p>
                {account.locked > 0 && (
                  <p className="text-[11px] text-galaxy-muted">+ ${account.locked.toFixed(2)} in orders</p>
                )}
              </div>
              <button
                onClick={onLogout}
                className="px-4 py-2 rounded-xl border border-white/10 bg-gradient-to-r from-galaxy-magenta/20 to-transparent text-galaxy-magenta hover:from-galaxy-magenta/30 transition-all"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="flex gap-4 px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex-1 min-w-0 space-y-8">
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
            <div className="xl:col-span-2 rounded-2xl galaxy-glass border border-white/10 p-4 shadow-glass galaxy-warp">
              <TradingChart symbol={selectedSymbol} height={420} orders={openOrders} />
            </div>
            <OrderPanel symbol={selectedSymbol} onSymbolChange={setSelectedSymbol} />
          </div>

          <OrdersList onSelectSymbol={setSelectedSymbol} />
          <PortfolioTable userId={user.id} />
          <AIInsightsTabs userId={user.id} />
          <TransactionHistory />
        </div>

        <div className="hidden lg:block w-72 sticky top-20 h-[calc(100vh-120px)] z-30">
          <LivePricesTicker selectedSymbol={selectedSymbol} onSelectSymbol={setSelectedSymbol} />
        </div>
      </main>

      <footer className="mt-12 border-t border-white/10 galaxy-glass">
        <div className="px-4 sm:px-6 lg:px-8 py-6 text-center text-galaxy-muted">
          <p className="text-sm">© 2026 CryptoTrade Dashboard. Paper trading with live Binance prices · 0.1% fee per fill.</p>
        </div>
      </footer>
    </div>
  );
}

export default App;
