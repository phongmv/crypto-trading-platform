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
      <div className="w-full bg-slate-800 rounded-lg p-6 border border-slate-700">
        <div className="flex items-center justify-center h-32">
          <div className="animate-spin">
            <div className="w-8 h-8 border-4 border-slate-600 border-t-blue-500 rounded-full"></div>
          </div>
        </div>
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <div className="w-full bg-slate-800 rounded-lg p-6 border border-slate-700">
        <h2 className="text-2xl font-bold text-white mb-4">Active Orders</h2>
        <div className="text-center py-8">
          <p className="text-gray-400 text-lg">No active orders</p>
          <p className="text-gray-500 text-sm mt-2">Set an order to automatically buy or sell when price reaches your target</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full bg-slate-800 rounded-lg border border-slate-700 overflow-hidden">
      <div className="p-6 border-b border-slate-700">
        <h2 className="text-2xl font-bold text-white">Active Orders</h2>
        <p className="text-gray-400 text-sm mt-1">
          {orders.length} active order{orders.length !== 1 ? 's' : ''}
        </p>
      </div>

      {message && (
        <div className="px-6 pt-4">
          <div className="p-3 rounded-lg text-sm font-medium bg-blue-500/20 text-blue-300 border border-blue-500/30">
            {message}
          </div>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-slate-700">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-300 uppercase tracking-wider">
                Symbol
              </th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-300 uppercase tracking-wider">
                Type
              </th>
              <th className="px-6 py-3 text-right text-xs font-semibold text-gray-300 uppercase tracking-wider">
                Condition
              </th>
              <th className="px-6 py-3 text-right text-xs font-semibold text-gray-300 uppercase tracking-wider">
                Target Price
              </th>
              <th className="px-6 py-3 text-right text-xs font-semibold text-gray-300 uppercase tracking-wider">
                Quantity
              </th>
              <th className="px-6 py-3 text-right text-xs font-semibold text-gray-300 uppercase tracking-wider">
                Total Value
              </th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-300 uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-3 text-center text-xs font-semibold text-gray-300 uppercase tracking-wider">
                Action
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-700">
            {orders.map((order) => {
              const targetPrice = parseFloat(order.targetPrice);
              const quantity = parseFloat(order.quantity);
              const totalValue = targetPrice * quantity;
              const isBuy = order.tradeType === 'BUY';

              return (
                <tr
                  key={order.id}
                  className="hover:bg-slate-700/50 transition-colors"
                >
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="text-white font-semibold">{order.symbol}</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-block px-3 py-1 rounded-full text-sm font-semibold ${
                      isBuy
                        ? 'bg-emerald-500/20 text-emerald-400'
                        : 'bg-red-500/20 text-red-400'
                    }`}>
                      {order.tradeType}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <span className="text-gray-300 font-mono">
                      {order.condition}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <span className="text-gray-300 font-mono">
                      ${targetPrice.toFixed(2)}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <span className="text-gray-300 font-mono">
                      {quantity.toFixed(8)}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <span className="text-blue-400 font-mono font-semibold">
                      ${totalValue.toFixed(2)}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-block px-2 py-1 rounded text-xs font-semibold ${
                      order.status === 'ACTIVE'
                        ? 'bg-yellow-500/20 text-yellow-400'
                        : order.status === 'FILLED'
                        ? 'bg-emerald-500/20 text-emerald-400'
                        : 'bg-red-500/20 text-red-400'
                    }`}>
                      {order.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <button
                      onClick={() => handleCancelOrder(order.id)}
                      disabled={order.status !== 'ACTIVE'}
                      className="px-3 py-1 bg-red-600/20 hover:bg-red-600/30 text-red-400 border border-red-500/30 rounded text-sm font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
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
