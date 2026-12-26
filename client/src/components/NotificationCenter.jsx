import React, { useState, useEffect, useRef } from 'react';
import { getSocket } from '../utils/socket';

const TYPE_LABEL = { MARKET: 'Market', LIMIT: 'Limit', STOP: 'Stop' };
const TOAST_MS = 6000;

/** Build a notification from an order event (filled, created or rejected). */
function toNotification(kind, order, fill) {
  return {
    id: `${kind}-${order.id}-${Date.now()}`,
    kind,
    symbol: order.symbol,
    side: order.side,
    type: order.type,
    quantity: fill?.quantity ?? order.quantity,
    price: fill?.price ?? order.price,
    fee: fill?.fee,
    condition: order.condition,
    reason: order.rejectReason,
    timestamp: new Date().toLocaleTimeString(),
  };
}

/** Notification title, e.g. 'Limit Buy filled'. */
function titleFor(n) {
  const what = `${TYPE_LABEL[n.type] || ''} ${n.side === 'BUY' ? 'Buy' : 'Sell'}`.trim();
  if (n.kind === 'created') return `${what} order placed`;
  if (n.kind === 'rejected') return `${what} order rejected`;
  return `${what} filled`;
}

/**
 * Toasts (and browser notifications) for this user's order events.
 */
const NotificationCenter = () => {
  const [notifications, setNotifications] = useState([]);
  const pushEnabled = useRef(false);

  // Ask once for permission to show browser notifications.
  useEffect(() => {
    if (!('Notification' in window)) return;
    if (Notification.permission === 'granted') pushEnabled.current = true;
    else if (Notification.permission !== 'denied') {
      Notification.requestPermission().then((p) => { pushEnabled.current = p === 'granted'; });
    }
  }, []);

  useEffect(() => {
    const socket = getSocket();

    /** Show a toast for 6 seconds, plus a browser notification when the tab is hidden. */
    const push = (n) => {
      setNotifications((prev) => [n, ...prev].slice(0, 5));
      setTimeout(() => setNotifications((prev) => prev.filter((x) => x.id !== n.id)), TOAST_MS);
      // Only fills and rejections happen while the user may be looking elsewhere.
      if (pushEnabled.current && n.kind !== 'created' && document.hidden) {
        try {
          new Notification(titleFor(n), {
            body: n.kind === 'rejected'
              ? `${n.symbol}: ${n.reason}`
              : `${Number(n.quantity)} ${n.symbol} @ $${Number(n.price)}`,
            tag: n.id,
          });
        } catch (_) { /* notifications unsupported */ }
      }
    };

    const onFilled = ({ order, fill }) => push(toNotification('filled', order, fill));
    const onCreated = (order) => push(toNotification('created', order));
    const onRejected = (order) => push(toNotification('rejected', order));

    socket.on('order:filled', onFilled);
    socket.on('order:created', onCreated);
    socket.on('order:rejected', onRejected);
    return () => {
      socket.off('order:filled', onFilled);
      socket.off('order:created', onCreated);
      socket.off('order:rejected', onRejected);
    };
  }, []);

  return (
    <div className="fixed top-4 right-4 z-[9999] space-y-2 pointer-events-none">
      {notifications.map((n) => <Toast key={n.id} n={n} />)}
    </div>
  );
};

/** One toast card. */
function Toast({ n }) {
  const tone = n.kind === 'rejected'
    ? { outer: 'bg-galaxy-magenta/10', accent: 'text-galaxy-magenta', icon: '!' }
    : n.kind === 'created'
      ? { outer: 'bg-white/5', accent: 'text-white', icon: '◷' }
      : n.side === 'BUY'
        ? { outer: 'bg-galaxy-cyan/10', accent: 'text-galaxy-cyan', icon: '✓' }
        : { outer: 'bg-galaxy-magenta/10', accent: 'text-galaxy-magenta', icon: '✓' };

  const priceLabel = n.kind === 'filled' ? 'Filled at' : n.type === 'STOP' ? 'Stop' : 'Price';

  return (
    <div className={`galaxy-glass ${tone.outer} border border-white/10 rounded-2xl p-4 shadow-glass animate-slide-in pointer-events-auto w-80`}>
      <div className="flex items-start justify-between mb-2">
        <div>
          <h3 className="font-bold text-sm text-white">{titleFor(n)}</h3>
          <p className="text-xs text-galaxy-muted">{n.timestamp}</p>
        </div>
        <span className={`text-lg font-bold ${tone.accent}`}>{tone.icon}</span>
      </div>
      {n.kind === 'rejected' ? (
        <p className="text-xs text-galaxy-ink">{n.symbol}: {n.reason}</p>
      ) : (
        <div className="space-y-1 text-sm">
          <div className="flex justify-between">
            <span className="text-galaxy-muted">Amount</span>
            <span className="font-mono text-white">{Number(n.quantity)} {n.symbol}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-galaxy-muted">{priceLabel}</span>
            <span className={`font-mono font-semibold ${tone.accent}`}>${Number(n.price).toLocaleString('en-US', { maximumFractionDigits: 6 })}</span>
          </div>
          {n.fee && (
            <div className="flex justify-between">
              <span className="text-galaxy-muted">Fee</span>
              <span className="font-mono text-galaxy-muted">${Number(n.fee).toFixed(4)}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default NotificationCenter;
