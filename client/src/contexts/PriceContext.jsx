/**
 * Shares live prices and the socket status with the whole app.
 */
import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { getSocket } from '../utils/socket';

const PriceContext = createContext(null);

/** Listens to prices:current (all coins) and prices:update (one coin). */
export function PriceProvider({ children }) {
  const [prices, setPrices] = useState({});
  const [isConnected, setIsConnected] = useState(false);
  const prevPricesRef = useRef({});

  useEffect(() => {
    const socket = getSocket();

    socket.emit('request:prices');

    /** Replace all prices with the snapshot sent by the server. */
    const handlePricesCurrent = (priceData) => {
      const numericPrices = {};
      for (const [symbol, price] of Object.entries(priceData || {})) {
        numericPrices[symbol] = Number(price);
      }
      prevPricesRef.current = { ...prevPricesRef.current, ...numericPrices };
      setPrices(prev => ({ ...prev, ...numericPrices }));
    };

    /** Update a single coin. */
    const handlePricesUpdate = (priceUpdate) => {
      if (!priceUpdate?.symbol) return;
      const numPrice = Number(priceUpdate.price);
      prevPricesRef.current[priceUpdate.symbol] = numPrice;
      setPrices(prev => ({ ...prev, [priceUpdate.symbol]: numPrice }));
    };

    /** Mark as connected and ask for a fresh snapshot. */
    const handleConnect = () => {
      setIsConnected(true);
      socket.emit('request:prices');
    };

    const handleDisconnect = () => setIsConnected(false);

    socket.on('prices:current', handlePricesCurrent);
    socket.on('prices:update', handlePricesUpdate);
    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);

    if (socket.connected) setIsConnected(true);

    return () => {
      socket.off('prices:current', handlePricesCurrent);
      socket.off('prices:update', handlePricesUpdate);
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
    };
  }, []);

  return (
    <PriceContext.Provider value={{ prices, isConnected }}>
      {children}
    </PriceContext.Provider>
  );
}

/** Hook: { prices, isConnected }. */
export function usePrices() {
  const ctx = useContext(PriceContext);
  if (!ctx) throw new Error('usePrices must be used within PriceProvider');
  return ctx;
}
