import React, { useState } from 'react';
import { apiPost } from '../utils/apiHelper';
import io from 'socket.io-client';
import { getCryptoIcon, getCryptoColor, getCryptoBgColor } from '../utils/cryptoIcons';

/**
 * OrderForm Component
 * Allows users to set automatic buy/sell orders when price crosses a threshold.
 * Supports all 8 cryptocurrencies: BTC, ETH, SOL, XRP, ADA, DOGE, MATIC, LINK
 */
const OrderForm = ({ onOrderSuccess = null }) => {
  const [symbol, setSymbol] = useState('BTC');
  const [type, setType] = useState('BUY');
  const [condition, setCondition] = useState('ABOVE');
  const [targetPrice, setTargetPrice] = useState('');
  const [quantity, setQuantity] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  const cryptoList = ['BTC', 'ETH', 'SOL', 'XRP', 'ADA', 'DOGE', 'MATIC', 'LINK'];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage({ type: '', text: '' });

    // Validate inputs
    if (!targetPrice || parseFloat(targetPrice) <= 0) {
      setMessage({ type: 'error', text: 'Please enter a valid target price' });
      return;
    }

    if (!quantity || parseFloat(quantity) <= 0) {
      setMessage({ type: 'error', text: 'Please enter a valid quantity' });
      return;
    }

    setLoading(true);

    try {
      const response = await apiPost('/api/set-order', {
        symbol,
        tradeType: type,
        condition,
        targetPrice: parseFloat(targetPrice),
        quantity: parseFloat(quantity),
      });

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
          text: `Order set successfully! Will ${type.toLowerCase()} ${quantity} ${symbol} when price is ${condition.toLowerCase()} $${targetPrice}`,
        });

        // Emit notification event for the newly created order
        try {
          const socket = io('/', {
            transports: ['websocket', 'polling'],
            upgrade: true,
          });

          socket.emit('order:created:notify', {
            symbol,
            tradeType: type,
            quantity: parseFloat(quantity),
            targetPrice: parseFloat(targetPrice),
            condition,
            timestamp: new Date().toLocaleTimeString(),
          });
        } catch (socketError) {
          console.error('Error emitting order notification:', socketError);
        }

        setTargetPrice('');
        setQuantity('');
        if (onOrderSuccess) onOrderSuccess(data.data);
      } else {
        setMessage({ type: 'error', text: data.error || 'Order failed' });
      }
    } catch (error) {
      console.error('Order error:', error);
      setMessage({
        type: 'error',
        text: error.message || 'Network error occurred',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full bg-slate-800 rounded-lg p-6 border border-slate-700">
      <h2 className="text-2xl font-bold text-white mb-4">Set Automatic Order</h2>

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

        {/* Trade Type Selection */}
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Trade Action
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
              Buy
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
              Sell
            </button>
          </div>
        </div>

        {/* Condition Selection */}
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Condition
          </label>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setCondition('ABOVE')}
              className={`flex-1 py-2 rounded-lg font-semibold transition-colors ${
                condition === 'ABOVE'
                  ? 'bg-purple-600 text-white'
                  : 'bg-slate-700 text-gray-300 hover:bg-slate-600'
              }`}
            >
              Above (≥)
            </button>
            <button
              type="button"
              onClick={() => setCondition('BELOW')}
              className={`flex-1 py-2 rounded-lg font-semibold transition-colors ${
                condition === 'BELOW'
                  ? 'bg-purple-600 text-white'
                  : 'bg-slate-700 text-gray-300 hover:bg-slate-600'
              }`}
            >
              Below (≤)
            </button>
          </div>
        </div>

        {/* Target Price Input */}
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Target Price (USD)
          </label>
          <input
            type="number"
            step="0.01"
            min="0"
            value={targetPrice}
            onChange={(e) => setTargetPrice(e.target.value)}
            placeholder="e.g., 94"
            className="w-full px-4 py-2 bg-slate-700 text-white placeholder-gray-500 border border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          <p className="text-xs text-gray-400 mt-1">
            Example: SOL {condition === 'ABOVE' ? '≥' : '≤'} 94
          </p>
        </div>

        {/* Quantity Input */}
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Quantity ({symbol})
          </label>
          <input
            type="number"
            step="0.0001"
            min="0"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            placeholder="0.0"
            className="w-full px-4 py-2 bg-slate-700 text-white placeholder-gray-500 border border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        {/* Order Summary */}
        {targetPrice && quantity && (
          <div className="bg-slate-700 rounded-lg p-4">
            <p className="text-sm text-gray-400">Order Summary</p>
            <p className="text-white font-semibold mt-2">
              {type} {quantity} {symbol} when price is {condition} ${targetPrice}
            </p>
            <p className="text-xs text-gray-500 mt-3">
              💡 Note: When this order executes, your balance (for BUY) or portfolio holdings (for SELL) will be validated. Order will only execute if conditions are met.
            </p>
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
          disabled={loading || !targetPrice || !quantity}
          className={`w-full py-3 rounded-lg font-bold text-white transition-all ${
            type === 'BUY'
              ? 'bg-emerald-500 hover:bg-emerald-600 disabled:bg-gray-600'
              : 'bg-red-500 hover:bg-red-600 disabled:bg-gray-600'
          } disabled:cursor-not-allowed`}
        >
          {loading ? 'Setting Order...' : `Set ${type} Order`}
        </button>
      </form>
    </div>
  );
};

export default OrderForm;

