import React, { useState, useEffect } from 'react';
import io from 'socket.io-client';
import { getCryptoIcon, getCryptoColor } from '../utils/cryptoIcons';

/**
 * TradeForm Component
 * Allows users to execute BUY/SELL trades
 * Displays real-time price and estimated total
 * Supports all 8 cryptocurrencies: BTC, ETH, SOL, XRP, ADA, DOGE, MATIC, LINK
 */
const TradeForm = ({ userId = 1, onTradeSuccess = null }) => {
  const [symbol, setSymbol] = useState('BTC');
  const [type, setType] = useState('BUY');
  const [amount, setAmount] = useState('');
  const [currentPrice, setCurrentPrice] = useState(0);
  const [estimatedTotal, setEstimatedTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [userBalance, setUserBalance] = useState(0);
  const [portfolioHoldings, setPortfolioHoldings] = useState({});
  const [validationError, setValidationError] = useState('');

  const cryptoList = ['BTC', 'ETH', 'SOL', 'XRP', 'ADA', 'DOGE', 'MATIC', 'LINK'];

  // Fetch user balance and portfolio
  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const token = localStorage.getItem('token');

        // Fetch balance
        const balanceRes = await fetch(`/api/balance/${userId}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (balanceRes.ok) {
          const balanceData = await balanceRes.json();
          setUserBalance(parseFloat(balanceData.balance));
        }

        // Fetch portfolio
        const portfolioRes = await fetch(`/api/portfolio/${userId}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (portfolioRes.ok) {
          const portfolioData = await portfolioRes.json();
          const holdings = {};
          if (portfolioData.data) {
            portfolioData.data.forEach(item => {
              holdings[item.symbol] = parseFloat(item.quantity);
            });
          }
          setPortfolioHoldings(holdings);
        }
      } catch (error) {
        console.error('Error fetching user data:', error);
      }
    };

    fetchUserData();

    // Refresh every 5 seconds to keep data in sync
    const interval = setInterval(fetchUserData, 5000);
    return () => clearInterval(interval);
  }, [userId]);

  // Connect to Socket.io for real-time prices
  useEffect(() => {
    const socket = io('/', {
      transports: ['websocket', 'polling'],
      upgrade: true,
    });

    socket.on('prices:update', (priceUpdate) => {
      if (priceUpdate.symbol === symbol) {
        setCurrentPrice(Number(priceUpdate.price));
      }
    });

    return () => {
      socket.off('prices:update');
      socket.close();
    };
  }, [symbol]);

  // Calculate estimated total and validate
  useEffect(() => {
    setValidationError('');

    if (!amount || parseFloat(amount) <= 0) {
      setEstimatedTotal(0);
      return;
    }

    const parsedAmount = parseFloat(amount);
    const total = parsedAmount * currentPrice;
    setEstimatedTotal(total);

    // Validation for BUY
    if (type === 'BUY') {
      if (total > userBalance) {
        setValidationError(`Insufficient balance. Need: $${total.toFixed(2)}, Available: $${userBalance.toFixed(2)}`);
      }
    }

    // Validation for SELL
    if (type === 'SELL') {
      const holding = portfolioHoldings[symbol] || 0;
      if (parsedAmount > holding) {
        setValidationError(`Insufficient ${symbol}. You have: ${holding.toFixed(8)}, Need: ${parsedAmount.toFixed(8)}`);
      }
    }
  }, [amount, currentPrice, type, userBalance, portfolioHoldings, symbol]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage({ type: '', text: '' });

    if (!amount || parseFloat(amount) <= 0) {
      setMessage({ type: 'error', text: 'Please enter a valid amount' });
      return;
    }

    // Check validation error
    if (validationError) {
      setMessage({ type: 'error', text: validationError });
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        `/api/trade`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId,
            symbol,
            type,
            quantity: parseFloat(amount),
            price: currentPrice,
          }),
        }
      );

      // Check content type
      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        setMessage({
          type: 'error',
          text: 'Server error: Invalid response format',
        });
        setLoading(false);
        return;
      }

      const data = await response.json();

      if (response.ok) {
        setMessage({
          type: 'success',
          text: `${type} order executed! Transaction ID: ${data.data.transactionId}`,
        });
        setAmount('');
        if (onTradeSuccess) onTradeSuccess(data.data);
      } else {
        setMessage({ type: 'error', text: data.error || 'Trade failed' });
      }
    } catch (error) {
      console.error('Trade error:', error);
      setMessage({
        type: 'error',
        text: error.message || 'Network error occurred',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full">
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Symbol Selection */}
        <div>
          <label className="block text-sm font-medium text-galaxy-muted mb-2">
            Cryptocurrency (8 Available)
          </label>
          <div className="grid grid-cols-4 gap-2">
            {cryptoList.map((sym) => (
              <button
                key={sym}
                type="button"
                onClick={() => setSymbol(sym)}
                className={`p-2 rounded-xl border transition-all flex flex-col items-center gap-1 ${
                  symbol === sym
                    ? 'bg-white/5 border-galaxy-cyan/60 shadow-neon-cyan'
                    : 'bg-white/5 border-white/10 hover:border-white/20'
                }`}
              >
                <div className={`w-5 h-5 flex items-center justify-center ${getCryptoColor(sym)}`}>
                  {getCryptoIcon(sym, 16)}
                </div>
                <span className={`text-xs font-semibold ${symbol === sym ? 'text-white' : 'text-galaxy-muted'}`}>
                  {sym}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Current Price Display */}
        <div className="rounded-xl px-4 py-3 galaxy-glass border border-white/10">
          <div className="flex justify-between items-center">
            <span className="text-sm text-galaxy-muted">Current Price</span>
            <span className="text-lg font-bold text-galaxy-cyan neon-number font-mono tabular-nums">
              ${Number(currentPrice).toFixed(2)}
            </span>
          </div>
        </div>

        {/* Trade Type Selection */}
        <div>
          <label className="block text-sm font-medium text-galaxy-muted mb-2">
            Order Type
          </label>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setType('BUY')}
              className={`flex-1 py-2 rounded-xl font-semibold transition-all border border-white/10 ${
                type === 'BUY'
                  ? 'bg-galaxy-cyan/15 text-white shadow-neon-cyan'
                  : 'bg-white/5 text-galaxy-muted hover:bg-white/8'
              }`}
            >
              BUY
            </button>
            <button
              type="button"
              onClick={() => setType('SELL')}
              className={`flex-1 py-2 rounded-xl font-semibold transition-all border border-white/10 ${
                type === 'SELL'
                  ? 'bg-galaxy-magenta/15 text-white shadow-neon-magenta'
                  : 'bg-white/5 text-galaxy-muted hover:bg-white/8'
              }`}
            >
              SELL
            </button>
          </div>
        </div>

        {/* Amount Input with Balance/Portfolio Info */}
        <div>
          <div className="flex justify-between items-center mb-2">
            <label className="block text-sm font-medium text-galaxy-muted">
              Amount ({symbol})
            </label>
            <span className="text-xs text-galaxy-muted font-mono tabular-nums">
              {type === 'BUY'
                ? `Balance: $${userBalance.toFixed(2)}`
                : `Available: ${(portfolioHoldings[symbol] || 0).toFixed(8)} ${symbol}`}
            </span>
          </div>
          <input
            type="number"
            step="0.0001"
            min="0"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.0"
            className={`w-full px-4 py-2 rounded-xl bg-white/5 text-white placeholder-white/25 border outline-none transition focus:ring-2 ${
              validationError
                ? 'border-galaxy-magenta focus:ring-galaxy-magenta/20'
                : 'border-white/10 focus:ring-galaxy-cyan/20 focus:border-galaxy-cyan'
            }`}
          />
        </div>

        {/* Estimated Total */}
        <div className="rounded-xl px-4 py-3 galaxy-glass border border-white/10">
          <div className="flex justify-between items-center">
            <span className="text-sm text-galaxy-muted">Estimated Total</span>
            <span className="text-lg font-bold text-white font-mono tabular-nums">
              ${estimatedTotal.toFixed(2)}
            </span>
          </div>
        </div>

        {/* Validation Error Display */}
        {validationError && (
          <div className="p-3 rounded-xl text-sm font-medium bg-galaxy-magenta/12 text-galaxy-magenta border border-white/10">
            ⚠️ {validationError}
          </div>
        )}

        {/* Message Display */}
        {message.text && (
          <div
            className={`p-3 rounded-xl text-sm font-medium border border-white/10 ${
              message.type === 'success'
                ? 'bg-galaxy-cyan/12 text-galaxy-cyan'
                : 'bg-galaxy-magenta/12 text-galaxy-magenta'
            }`}
          >
            {message.text}
          </div>
        )}

        {/* Submit Button */}
        <button
          type="submit"
          disabled={loading || !amount || !!validationError}
          className={`w-full py-3 rounded-xl font-bold text-white transition-all border border-white/10 disabled:opacity-60 disabled:cursor-not-allowed ${
            type === 'BUY'
              ? 'bg-gradient-to-r from-galaxy-cyan/18 to-transparent hover:from-galaxy-cyan/22 shadow-glass'
              : 'bg-gradient-to-r from-galaxy-magenta/18 to-transparent hover:from-galaxy-magenta/22 shadow-glass'
          }`}
        >
          {loading ? (
            <span className="flex items-center justify-center gap-2">
              <span className="loader-accretion" />
              Processing...
            </span>
          ) : (
            `${type} ${amount || '0'} ${symbol}`
          )}
        </button>
      </form>
    </div>
  );
};

export default TradeForm;
