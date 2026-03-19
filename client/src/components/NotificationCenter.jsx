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

    // Listen for auto-executed order events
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

    // Listen for manual trade execution events
    socket.on('trade:executed', (tradeData) => {
      // Create notification object for manual trade
      const notification = {
        id: Date.now(),
        type: 'trade_executed',
        symbol: tradeData.symbol,
        tradeType: tradeData.type,
        quantity: tradeData.quantity,
        price: tradeData.price,
        timestamp: new Date().toLocaleTimeString(),
      };

      // Add to notifications state (toast)
      setNotifications((prev) => [notification, ...prev]);

      // Send browser push notification if enabled
      if (pushEnabled) {
        const title = `${tradeData.type} Trade Executed`;
        const options = {
          body: `${tradeData.symbol}: ${tradeData.quantity} ${tradeData.symbol} @ $${tradeData.price}`,
          icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="45" fill="%2310b981"/><path d="M30 50 L45 65 L70 35" stroke="white" stroke-width="4" fill="none"/></svg>',
          tag: `trade-${notification.id}`,
          requireInteraction: false,
          data: {
            symbol: tradeData.symbol,
            tradeId: notification.id,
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
      console.log('🔔 Trade executed notification:', notification);
    });

    // Listen for manual order creation events
    socket.on('order:created:notify', (orderData) => {
      // Create notification object for order creation
      const notification = {
        id: Date.now(),
        type: 'order_created',
        symbol: orderData.symbol,
        tradeType: orderData.tradeType,
        quantity: orderData.quantity,
        targetPrice: orderData.targetPrice,
        condition: orderData.condition,
        timestamp: orderData.timestamp,
      };

      // Add to notifications state (toast)
      setNotifications((prev) => [notification, ...prev]);

      // Send browser push notification if enabled
      if (pushEnabled) {
        const title = `${orderData.tradeType} Order Created`;
        const options = {
          body: `${orderData.symbol}: ${orderData.quantity} when price is ${orderData.condition.toLowerCase()} $${orderData.targetPrice}`,
          icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="45" fill="%233b82f6"/><path d="M30 50 h40 M50 30 v40" stroke="white" stroke-width="4" fill="none"/></svg>',
          tag: `order-created-${notification.id}`,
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
      console.log('🔔 Order created notification:', notification);
    });

    return () => {
      socket.off('order:executed');
      socket.off('trade:executed');
      socket.off('order:created:notify');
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
 * Individual notification card for order/trade execution
 */
const OrderExecutionNotification = ({ notification }) => {
  const isBuy = notification.tradeType === 'BUY';
  const isCreated = notification.type === 'order_created';

  const bgColor = isCreated
    ? 'bg-blue-600'
    : (isBuy ? 'bg-emerald-600' : 'bg-red-600');
  const textColor = isCreated
    ? 'text-blue-100'
    : (isBuy ? 'text-emerald-100' : 'text-red-100');
  const borderColor = isCreated
    ? 'border-blue-400'
    : (isBuy ? 'border-emerald-400' : 'border-red-400');
  const iconBg = isCreated
    ? 'bg-blue-500'
    : (isBuy ? 'bg-emerald-500' : 'bg-red-500');

  // Determine the type label
  const typeLabel = notification.type === 'order_executed' ? 'Order' : notification.type === 'order_created' ? 'Order Created' : 'Trade';
  const price = notification.targetPrice || notification.price;
  const condition = notification.condition ? ` ${notification.condition}` : '';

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
            {isCreated ? (
              <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-8.707a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
            ) : isBuy ? (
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
              {isCreated ? '🎯 Order Created' : `${isBuy ? 'Buy' : 'Sell'} ${typeLabel} Executed`}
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
        {isCreated ? (
          <>
            <div className="flex justify-between">
              <span className="opacity-80">Target Price:</span>
              <span className="font-semibold">${parseFloat(price || 0).toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span className="opacity-80">Condition:</span>
              <span className="font-semibold">{notification.condition}</span>
            </div>
          </>
        ) : (
          <>
            <div className="flex justify-between">
              <span className="opacity-80">Price:</span>
              <span className="font-semibold">${parseFloat(price || 0).toFixed(2)}</span>
            </div>
            {notification.condition && (
              <div className="flex justify-between">
                <span className="opacity-80">Condition:</span>
                <span className="font-semibold">{notification.condition}</span>
              </div>
            )}
          </>
        )}
      </div>

      {/* Progress bar */}
      <div className="mt-3 h-1 bg-black bg-opacity-20 rounded-full overflow-hidden">
        <div className="h-full bg-current opacity-60 animate-shrink-width" />
      </div>
    </div>
  );
};

export default NotificationCenter;

