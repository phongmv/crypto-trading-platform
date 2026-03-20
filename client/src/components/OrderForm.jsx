import React, { useState } from 'react';
import { apiPost } from '../utils/apiHelper';
import io from 'socket.io-client';
import { getCryptoIcon, getCryptoColor } from '../utils/cryptoIcons';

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

        {/* Trade Type Selection */}
        <div>
          <label className="block text-sm font-medium text-galaxy-muted mb-2">
            Trade Action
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
              Buy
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
              Sell
            </button>
          </div>
        </div>

        {/* Condition Selection */}
        <div>
          <label className="block text-sm font-medium text-galaxy-muted mb-2">
            Condition
          </label>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setCondition('ABOVE')}
              className={`flex-1 py-2 rounded-xl font-semibold transition-all border border-white/10 ${
                condition === 'ABOVE'
                  ? 'bg-white/5 text-white shadow-neon-cyan'
                  : 'bg-white/5 text-galaxy-muted hover:bg-white/8'
              }`}
            >
              Above (≥)
            </button>
            <button
              type="button"
              onClick={() => setCondition('BELOW')}
              className={`flex-1 py-2 rounded-xl font-semibold transition-all border border-white/10 ${
                condition === 'BELOW'
                  ? 'bg-white/5 text-white shadow-neon-magenta'
                  : 'bg-white/5 text-galaxy-muted hover:bg-white/8'
              }`}
            >
              Below (≤)
            </button>
          </div>
        </div>

        {/* Target Price Input */}
        <div>
          <label className="block text-sm font-medium text-galaxy-muted mb-2">
            Target Price (USD)
          </label>
          <input
            type="number"
            step="0.01"
            min="0"
            value={targetPrice}
            onChange={(e) => setTargetPrice(e.target.value)}
            placeholder="e.g., 94"
            className="w-full px-4 py-2 rounded-xl bg-white/5 text-white placeholder-white/25 border border-white/10 focus:ring-2 focus:ring-galaxy-cyan/20 focus:border-galaxy-cyan outline-none transition"
          />
          <p className="text-xs text-galaxy-muted mt-1">
            Example: SOL {condition === 'ABOVE' ? '≥' : '≤'} 94
          </p>
        </div>

        {/* Quantity Input */}
        <div>
          <label className="block text-sm font-medium text-galaxy-muted mb-2">
            Quantity ({symbol})
          </label>
          <input
            type="number"
            step="0.0001"
            min="0"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            placeholder="0.0"
            className="w-full px-4 py-2 rounded-xl bg-white/5 text-white placeholder-white/25 border border-white/10 focus:ring-2 focus:ring-galaxy-cyan/20 focus:border-galaxy-cyan outline-none transition"
          />
        </div>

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
          disabled={loading || !targetPrice || !quantity}
          className={`w-full py-3 rounded-xl font-bold text-white transition-all border border-white/10 ${
            type === 'BUY'
              ? 'bg-gradient-to-r from-galaxy-cyan/18 to-transparent hover:from-galaxy-cyan/22 shadow-glass'
              : 'bg-gradient-to-r from-galaxy-magenta/18 to-transparent hover:from-galaxy-magenta/22 shadow-glass'
          } disabled:opacity-60 disabled:cursor-not-allowed`}
        >
          {loading ? 'Setting Order...' : `Set ${type} Order`}
        </button>
      </form>
    </div>
  );
};

export default OrderForm;
