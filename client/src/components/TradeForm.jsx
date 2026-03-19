import React, { useState, useEffect } from 'react';
import io from 'socket.io-client';
import { getCryptoIcon, getCryptoColor, getCryptoBgColor } from '../utils/cryptoIcons';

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
  const [socketRef, setSocketRef] = useState(null);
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
    setSocketRef(socket);

    socket.on('prices:update', (priceUpdate) => {
      if (priceUpdate.symbol === symbol) {
        setCurrentPrice(Number(priceUpdate.price));
      }
    });

    return () => {
      socket.off('prices:update');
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
    <div className="w-full bg-slate-700/30 rounded-lg p-0">
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Symbol Selection */}
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Cryptocurrency (8 Available)
          </label>
          <div className="grid grid-cols-4 gap-2">
            {cryptoList.map((sym) => (
              <button
                key={sym}
                type="button"
                onClick={() => setSymbol(sym)}
                className={`p-2 rounded-lg border-2 transition-all flex flex-col items-center gap-1 ${
                  symbol === sym
                    ? `${getCryptoBgColor(sym)} border-${sym === 'BTC' ? 'orange' : sym === 'ETH' ? 'purple' : sym === 'SOL' ? 'green' : 'blue'}-500`
                    : 'bg-slate-700 border-slate-600 hover:border-slate-500'
                }`}
              >
                <div className={`w-5 h-5 flex items-center justify-center ${getCryptoColor(sym)}`}>
                  {getCryptoIcon(sym, 16)}
                </div>
                <span className={`text-xs font-semibold ${symbol === sym ? getCryptoColor(sym) : 'text-gray-300'}`}>
                  {sym}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Current Price Display */}
        <div className="bg-slate-700 rounded-lg p-3">
          <div className="flex justify-between items-center">
            <span className="text-sm text-gray-400">Current Price</span>
            <span className="text-lg font-bold text-emerald-400">
              ${currentPrice.toFixed(2)}
            </span>
          </div>
        </div>

        {/* Trade Type Selection */}
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Order Type
          </label>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setType('BUY')}
              className={`flex-1 py-2 rounded-lg font-semibold transition-colors ${
                type === 'BUY'
                  ? 'bg-emerald-500 text-white'
                  : 'bg-slate-700 text-gray-300 hover:bg-slate-600'
              }`}
            >
              BUY
            </button>
            <button
              type="button"
              onClick={() => setType('SELL')}
              className={`flex-1 py-2 rounded-lg font-semibold transition-colors ${
                type === 'SELL'
                  ? 'bg-red-500 text-white'
                  : 'bg-slate-700 text-gray-300 hover:bg-slate-600'
              }`}
            >
              SELL
            </button>
          </div>
        </div>

        {/* Amount Input with Balance/Portfolio Info */}
        <div>
          <div className="flex justify-between items-center mb-2">
            <label className="block text-sm font-medium text-gray-300">
              Amount ({symbol})
            </label>
            <span className="text-xs text-gray-400">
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
            className={`w-full px-4 py-2 bg-slate-700 text-white placeholder-gray-500 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
              validationError ? 'border-red-500' : 'border-slate-600'
            }`}
          />
        </div>

        {/* Estimated Total */}
        <div className="bg-slate-700 rounded-lg p-3">
          <div className="flex justify-between items-center">
            <span className="text-sm text-gray-400">Estimated Total</span>
            <span className="text-lg font-bold text-blue-400">
              ${estimatedTotal.toFixed(2)}
            </span>
          </div>
        </div>

        {/* Validation Error Display */}
        {validationError && (
          <div className="p-3 rounded-lg text-sm font-medium bg-red-500/20 text-red-300 border border-red-500/30">
            ⚠️ {validationError}
          </div>
        )}

        {/* Message Display */}
        {message.text && (
          <div
            className={`p-3 rounded-lg text-sm font-medium ${
              message.type === 'success'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                : 'bg-red-500/20 text-red-300 border border-red-500/30'
            }`}
          >
            {message.text}
          </div>
        )}

        {/* Submit Button */}
        <button
          type="submit"
          disabled={loading || !amount || !!validationError}
          className={`w-full py-3 rounded-lg font-bold text-white transition-all ${
            type === 'BUY'
              ? 'bg-emerald-500 hover:bg-emerald-600 disabled:bg-gray-600'
              : 'bg-red-500 hover:bg-red-600 disabled:bg-gray-600'
          } disabled:cursor-not-allowed`}
        >
          {loading ? (
            <span className="flex items-center justify-center gap-2">
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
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

