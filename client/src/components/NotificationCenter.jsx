import React, { useState, useEffect } from 'react';
import io from 'socket.io-client';

/**
 * NotificationCenter Component
 * Displays toast notifications when orders execute
 * Shows execution details: symbol, type, quantity, price
 * Also sends browser push notifications
 */
const NotificationCenter = ({ userId }) => {
  const [notifications, setNotifications] = useState([]);
  const [pushEnabled, setPushEnabled] = useState(false);

  // Request browser notification permission on mount
  useEffect(() => {
    if ('Notification' in window) {
      if (Notification.permission === 'granted') {
        setPushEnabled(true);
      } else if (Notification.permission !== 'denied') {
        Notification.requestPermission().then((permission) => {
          if (permission === 'granted') {
            setPushEnabled(true);
          }
        });
      }
    }
  }, []);

  useEffect(() => {
    const socket = io('/', {
      transports: ['websocket', 'polling'],
      upgrade: true,
    });

    // Listen for order execution events
    socket.on('order:executed', (orderData) => {
      // Create notification object
      const notification = {
        id: Date.now(),
        type: 'order_executed',
        symbol: orderData.symbol,
        tradeType: orderData.tradeType,
        quantity: orderData.quantity,
        targetPrice: orderData.targetPrice,
        condition: orderData.condition,
        timestamp: new Date().toLocaleTimeString(),
      };

      // Add to notifications state (toast)
      setNotifications((prev) => [notification, ...prev]);

      // Send browser push notification if enabled
      if (pushEnabled) {
        const title = `${orderData.tradeType} Order Executed`;
        const options = {
          body: `${orderData.symbol}: ${orderData.quantity} ${orderData.symbol} @ $${orderData.targetPrice}`,
          icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="45" fill="%2310b981"/><path d="M30 50 L45 65 L70 35" stroke="white" stroke-width="4" fill="none"/></svg>',
          tag: `order-${notification.id}`,
          requireInteraction: false,
          data: {
            symbol: orderData.symbol,
            orderId: notification.id,
          },
        };

        try {
          new Notification(title, options);
        } catch (error) {
          console.error('Error sending notification:', error);
        }
      }

      // Auto-remove after 5 seconds
      setTimeout(() => {
        setNotifications((prev) => prev.filter((n) => n.id !== notification.id));
      }, 5000);

      // Log for debugging
      console.log('🔔 Order executed notification:', notification);
    });

    return () => {
      socket.off('order:executed');
    };
  }, [pushEnabled]);

  return (
    <div className="fixed top-4 right-4 z-[9999] space-y-2 pointer-events-none">
      {notifications.map((notification) => (
        <OrderExecutionNotification key={notification.id} notification={notification} />
      ))}
    </div>
  );
};

/**
 * OrderExecutionNotification Component
 * Individual notification card for order execution
 */
const OrderExecutionNotification = ({ notification }) => {
  const isBuy = notification.tradeType === 'BUY';
  const bgColor = isBuy ? 'bg-emerald-600' : 'bg-red-600';
  const textColor = isBuy ? 'text-emerald-100' : 'text-red-100';
  const borderColor = isBuy ? 'border-emerald-400' : 'border-red-400';
  const iconBg = isBuy ? 'bg-emerald-500' : 'bg-red-500';

  return (
    <div
      className={`
        ${bgColor} ${textColor} ${borderColor}
        border rounded-lg p-4 shadow-lg animate-slide-in
        pointer-events-auto max-w-sm w-80
      `}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-2">
        <div className="flex items-center gap-2">
          <div className={`${iconBg} rounded-full p-2`}>
            {isBuy ? (
              <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M3 10a1 1 0 011-1h5V5a1 1 0 011-1 1 1 0 011 1v4h5a1 1 0 110 2h-5v4a1 1 0 11-2 0v-4H4a1 1 0 01-1-1z" clipRule="evenodd" />
              </svg>
            ) : (
              <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M3 10a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
              </svg>
            )}
          </div>
          <div>
            <h3 className="font-bold text-sm">
              {isBuy ? 'Buy' : 'Sell'} Order Executed
            </h3>
            <p className="text-xs opacity-80">{notification.timestamp}</p>
          </div>
        </div>
        {/* Check icon */}
        <div className="text-xl">✓</div>
      </div>

      {/* Details */}
      <div className="space-y-1 text-sm">
        <div className="flex justify-between">
          <span className="opacity-80">Symbol:</span>
          <span className="font-semibold">{notification.symbol}</span>
        </div>
        <div className="flex justify-between">
          <span className="opacity-80">Quantity:</span>
          <span className="font-semibold">{parseFloat(notification.quantity).toFixed(8)} {notification.symbol}</span>
        </div>
        <div className="flex justify-between">
          <span className="opacity-80">Price:</span>
          <span className="font-semibold">${parseFloat(notification.targetPrice || 0).toFixed(2)}</span>
        </div>
        <div className="flex justify-between">
          <span className="opacity-80">Condition:</span>
          <span className="font-semibold">{notification.condition}</span>
        </div>
      </div>

      {/* Progress bar */}
      <div className="mt-3 h-1 bg-black bg-opacity-20 rounded-full overflow-hidden">
        <div className="h-full bg-current opacity-60 animate-shrink-width" />
      </div>
    </div>
  );
};

export default NotificationCenter;

