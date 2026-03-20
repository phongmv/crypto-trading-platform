import React, { useState, useEffect } from 'react';
import { apiGet, apiPost } from '../utils/apiHelper';

/**
 * OrdersList Component
 * Displays user's active and pending orders
 */
const OrdersList = ({ refreshTrigger = 0 }) => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  // Fetch orders on mount and when refreshTrigger changes
  useEffect(() => {
    fetchOrders();
  }, [refreshTrigger]);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const response = await apiGet('/api/orders');

      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        console.error('Invalid response format for orders endpoint');
        setLoading(false);
        return;
      }

      const data = await response.json();
      if (data.success) {
        setOrders(data.data || []);
      } else {
        setMessage(data.error || 'Failed to load orders');
      }
    } catch (error) {
      console.error('Failed to fetch orders:', error);
      setMessage('Failed to load orders');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelOrder = async (orderId) => {
    if (!window.confirm('Are you sure you want to cancel this order?')) {
      return;
    }

    try {
      const response = await apiPost(`/api/orders/${orderId}/cancel`, {});

      const data = await response.json();

      if (response.ok) {
        setMessage('Order cancelled successfully');
        setOrders(orders.filter(order => order.id !== orderId));
        setTimeout(() => setMessage(''), 3000);
      } else {
        setMessage(data.error || 'Failed to cancel order');
      }
    } catch (error) {
      console.error('Error cancelling order:', error);
      setMessage('Network error occurred');
    }
  };

  if (loading) {
    return (
      <div className="w-full rounded-2xl galaxy-glass border border-white/10 p-6 shadow-glass">
        <div className="flex items-center justify-center h-32">
          <div className="loader-accretion" />
        </div>
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <div className="w-full rounded-2xl galaxy-glass border border-white/10 p-6 shadow-glass">
        <h2 className="text-2xl font-bold text-white neon-title mb-2">Active Orders</h2>
        <p className="text-xs text-galaxy-muted mb-6">Automate your entries and exits</p>
        <div className="text-center py-8">
          <p className="text-galaxy-muted text-lg">No active orders</p>
          <p className="text-galaxy-muted text-sm mt-2">Set an order to buy/sell when price hits your target.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full rounded-2xl galaxy-glass border border-white/10 overflow-hidden shadow-glass">
      <div className="p-6 border-b border-white/10">
        <h2 className="text-2xl font-bold text-white neon-title">Active Orders</h2>
        <p className="text-galaxy-muted text-sm mt-1">
          {orders.length} active order{orders.length !== 1 ? 's' : ''}
        </p>
      </div>

      {message && (
        <div className="px-6 pt-4">
          <div className="p-3 rounded-xl text-sm font-medium bg-galaxy-cyan/10 text-galaxy-cyan border border-white/10">
            {message}
          </div>
        </div>
      )}

      <div className="overflow-x-auto overflow-y-hidden">
        <table className="w-full min-w-[980px] table-fixed">
          <thead className="bg-white/5">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-semibold text-galaxy-muted uppercase tracking-wider">Symbol</th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-galaxy-muted uppercase tracking-wider">Type</th>
              <th className="px-6 py-3 text-right text-xs font-semibold text-galaxy-muted uppercase tracking-wider">Condition</th>
              <th className="px-6 py-3 text-right text-xs font-semibold text-galaxy-muted uppercase tracking-wider">Target</th>
              <th className="px-6 py-3 text-right text-xs font-semibold text-galaxy-muted uppercase tracking-wider">Qty</th>
              <th className="px-6 py-3 text-right text-xs font-semibold text-galaxy-muted uppercase tracking-wider">Value</th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-galaxy-muted uppercase tracking-wider">Status</th>
              <th className="px-6 py-3 text-center text-xs font-semibold text-galaxy-muted uppercase tracking-wider">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {orders.map((order) => {
              const targetPrice = parseFloat(order.targetPrice);
              const quantity = parseFloat(order.quantity);
              const totalValue = targetPrice * quantity;
              const isBuy = order.tradeType === 'BUY';

              return (
                <tr key={order.id} className="hover:bg-galaxy-surface/40 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="text-white font-semibold">{order.symbol}</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold border ${
                      isBuy
                        ? 'bg-galaxy-cyan/12 text-galaxy-cyan border-white/10 shadow-neon-cyan'
                        : 'bg-galaxy-magenta/12 text-galaxy-magenta border-white/10 shadow-neon-magenta'
                    }`}>
                      {order.tradeType}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <span className="text-galaxy-ink/90 font-mono tabular-nums">{order.condition}</span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <span className="text-galaxy-ink/90 font-mono tabular-nums">${targetPrice.toFixed(2)}</span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <span className="text-galaxy-ink/90 font-mono tabular-nums">{quantity.toFixed(8)}</span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <span className="text-galaxy-cyan font-mono font-semibold tabular-nums">${totalValue.toFixed(2)}</span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-block px-2 py-1 rounded-lg text-xs font-semibold border border-white/10 ${
                      order.status === 'ACTIVE'
                        ? 'bg-white/5 text-galaxy-ink'
                        : order.status === 'FILLED'
                        ? 'bg-galaxy-cyan/10 text-galaxy-cyan'
                        : 'bg-galaxy-magenta/10 text-galaxy-magenta'
                    }`}>
                      {order.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <button
                      onClick={() => handleCancelOrder(order.id)}
                      disabled={order.status !== 'ACTIVE'}
                      className="px-3 py-1 rounded-xl border border-white/10 bg-galaxy-magenta/10 text-galaxy-magenta hover:bg-galaxy-magenta/15 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Cancel
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default OrdersList;
