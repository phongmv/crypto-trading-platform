import React, { useState, useEffect } from 'react';
import io from 'socket.io-client';

/**
 * TradeForm Component
 * Allows users to execute BUY/SELL trades
 * Displays real-time price and estimated total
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

  // Calculate estimated total
  useEffect(() => {
    if (amount && currentPrice) {
      const total = parseFloat(amount) * currentPrice;
      setEstimatedTotal(total);
    } else {
      setEstimatedTotal(0);
    }
  }, [amount, currentPrice]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage({ type: '', text: '' });

    if (!amount || parseFloat(amount) <= 0) {
      setMessage({ type: 'error', text: 'Please enter a valid amount' });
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
    <div className="w-full max-w-md bg-slate-800 rounded-lg p-6 border border-slate-700">
      <h2 className="text-2xl font-bold text-white mb-6">Trade</h2>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Symbol Selection */}
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Symbol
          </label>
          <select
            value={symbol}
            onChange={(e) => setSymbol(e.target.value)}
            className="w-full px-4 py-2 bg-slate-700 text-white border border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="BTC">Bitcoin (BTC)</option>
            <option value="ETH">Ethereum (ETH)</option>
            <option value="SOL">Solana (SOL)</option>
          </select>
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

        {/* Amount Input */}
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Amount ({symbol})
          </label>
          <input
            type="number"
            step="0.0001"
            min="0"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.0"
            className="w-full px-4 py-2 bg-slate-700 text-white placeholder-gray-500 border border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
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
          disabled={loading || !amount}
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

