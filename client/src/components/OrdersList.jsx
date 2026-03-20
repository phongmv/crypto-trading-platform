import React, { useState, useEffect } from 'react';
import { apiGet, apiPost } from '../utils/apiHelper';
import io from 'socket.io-client';

/**
 * OrdersList Component
 * Displays user's active and pending orders
 */
const OrdersList = ({ refreshTrigger = 0 }) => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [confirmState, setConfirmState] = useState({ open: false, order: null });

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

  const requestCancelOrder = (order) => {
    setConfirmState({ open: true, order });
  };

  const closeConfirm = () => {
    setConfirmState({ open: false, order: null });
  };

  const handleConfirmCancel = async () => {
    if (!confirmState.order) return;

    const orderToCancel = confirmState.order;
    const orderId = orderToCancel.id;
    closeConfirm();

    try {
      const response = await apiPost(`/api/orders/${orderId}/cancel`, {});
      const data = await response.json();

      if (response.ok) {
        setMessage('Order cancelled successfully');
        setOrders((prev) => prev.filter((o) => o.id !== orderId));
        setTimeout(() => setMessage(''), 3000);

        // Push toast notification
        try {
          const socket = io('/', {
            transports: ['websocket', 'polling'],
            upgrade: true,
          });

          const qty = Number.parseFloat(orderToCancel.quantity);
          const tp = Number.parseFloat(orderToCancel.targetPrice);

          socket.emit('order:cancelled', {
            symbol: orderToCancel.symbol,
            tradeType: orderToCancel.tradeType,
            quantity: Number.isFinite(qty) ? qty : 0,
            targetPrice: Number.isFinite(tp) ? tp : 0,
            condition: orderToCancel.condition,
            timestamp: new Date().toLocaleTimeString(),
          });

          setTimeout(() => socket.close(), 300);
        } catch (socketError) {
          console.error('Error emitting cancel notification:', socketError);
        }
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
    <>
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
                        onClick={() => requestCancelOrder(order)}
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

      {/* Galaxy Confirm Modal */}
      {confirmState.open && (
        <div className="fixed inset-0 z-[9998] bg-black/60 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl galaxy-glass border border-white/10 shadow-glass overflow-hidden">
            <div className="p-6 border-b border-white/10 flex items-start justify-between gap-4">
              <div>
                <h3 className="text-xl font-bold text-white neon-title">Cancel order?</h3>
                <p className="text-xs text-galaxy-muted mt-1">This action can’t be undone.</p>
              </div>
              <button
                onClick={closeConfirm}
                className="text-galaxy-muted hover:text-white transition-colors"
                aria-label="Close"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="rounded-2xl bg-white/5 border border-white/10 p-4">
                <div className="flex justify-between text-sm">
                  <span className="text-galaxy-muted">Symbol</span>
                  <span className="text-white font-semibold">{confirmState.order?.symbol}</span>
                </div>
                <div className="flex justify-between text-sm mt-2">
                  <span className="text-galaxy-muted">Type</span>
                  <span className={confirmState.order?.tradeType === 'BUY' ? 'text-galaxy-cyan font-semibold' : 'text-galaxy-magenta font-semibold'}>
                    {confirmState.order?.tradeType}
                  </span>
                </div>
                <div className="flex justify-between text-sm mt-2">
                  <span className="text-galaxy-muted">Target</span>
                  <span className="text-white font-mono tabular-nums">${Number(confirmState.order?.targetPrice || 0).toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm mt-2">
                  <span className="text-galaxy-muted">Quantity</span>
                  <span className="text-white font-mono tabular-nums">{Number(confirmState.order?.quantity || 0).toFixed(8)}</span>
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={closeConfirm}
                  className="flex-1 py-2 rounded-xl border border-white/10 bg-white/5 text-white hover:bg-white/8 transition-all"
                >
                  Keep
                </button>
                <button
                  type="button"
                  onClick={handleConfirmCancel}
                  className="flex-1 py-2 rounded-xl border border-white/10 bg-gradient-to-r from-galaxy-magenta/18 to-transparent text-white hover:from-galaxy-magenta/24 transition-all shadow-neon-magenta"
                >
                  Cancel order
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default OrdersList;
