import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { apiJson } from '../utils/apiHelper';
import { getSocket } from '../utils/socket';

const TradingContext = createContext(null);

const EMPTY_ACCOUNT = { balance: 0, available: 0, locked: 0, holdings: {}, feeRate: 0.001, minNotional: 5 };

/** Convert the API's decimal strings to numbers and index holdings by coin. */
function normalizeAccount(a) {
  const holdings = {};
  for (const h of a.holdings || []) {
    holdings[h.symbol] = {
      quantity: Number(h.quantity),
      available: Number(h.available),
      locked: Number(h.locked),
      avgPrice: Number(h.avgPrice),
    };
  }
  return {
    balance: Number(a.balance),
    available: Number(a.available),
    locked: Number(a.locked),
    holdings,
    feeRate: Number(a.feeRate),
    minNotional: Number(a.minNotional),
  };
}

/**
 * Account balances (net of locks) and open orders, refreshed whenever the server
 * reports a change to this user's account.
 */
export function TradingProvider({ children }) {
  const [account, setAccount] = useState(EMPTY_ACCOUNT);
  const [openOrders, setOpenOrders] = useState([]);
  const [version, setVersion] = useState(0);
  const timer = useRef(null);

  /** Reload account and open orders; version tells other components data changed. */
  const refresh = useCallback(async () => {
    const [acc, orders] = await Promise.all([
      apiJson('/api/account').catch(() => null),
      apiJson('/api/orders?status=open').catch(() => null),
    ]);
    if (acc?.ok) setAccount(normalizeAccount(acc.data.data));
    if (orders?.ok) setOpenOrders(orders.data.data);
    setVersion((v) => v + 1);
  }, []);

  useEffect(() => {
    refresh();
    const socket = getSocket();
    // Coalesce bursts (e.g. cancel-all emits one event per order).
    const onChange = () => {
      clearTimeout(timer.current);
      timer.current = setTimeout(refresh, 150);
    };
    socket.on('account:updated', onChange);
    socket.on('connect', onChange);
    return () => {
      clearTimeout(timer.current);
      socket.off('account:updated', onChange);
      socket.off('connect', onChange);
    };
  }, [refresh]);

  return (
    <TradingContext.Provider value={{ account, openOrders, refresh, version }}>
      {children}
    </TradingContext.Provider>
  );
}

/** Hook: { account, openOrders, refresh, version }. */
export function useTrading() {
  const ctx = useContext(TradingContext);
  if (!ctx) throw new Error('useTrading must be used within TradingProvider');
  return ctx;
}
