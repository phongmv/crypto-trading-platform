import React, { useEffect, useState } from 'react';
import { apiJson } from '../utils/apiHelper';
import { usePrices } from '../contexts/PriceContext';
import { useTrading } from '../contexts/TradingContext';
import { fmtPrice } from './OrderPanel';

/** Coin quantity with at most 8 decimals. */
const fmtQty = (v) => String(Math.floor(Number(v || 0) * 1e8) / 1e8);
/** Format a USD amount. */
const fmtUsd = (v) => `$${Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
/** Short local date and time. */
const fmtTime = (v) => (v ? new Date(v).toLocaleString([], { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '—');

const TYPE_LABEL = { MARKET: 'Market', LIMIT: 'Limit', STOP: 'Stop' };
const STATUS_STYLE = {
  FILLED: 'text-galaxy-cyan',
  CANCELLED: 'text-galaxy-muted',
  REJECTED: 'text-galaxy-magenta',
  ACTIVE: 'text-white',
};

/** Coloured BUY / SELL label. */
function SideBadge({ side }) {
  return (
    <span className={`text-xs font-bold ${side === 'BUY' ? 'text-galaxy-cyan' : 'text-galaxy-magenta'}`}>{side}</span>
  );
}

/** Trigger condition as text, e.g. '≤ 65,000.00'. */
function triggerText(o) {
  return `${o.condition === 'ABOVE' ? '≥' : '≤'} ${fmtPrice(Number(o.price))}`;
}

const th = 'px-3 py-2 text-[11px] font-semibold text-galaxy-muted uppercase tracking-wider';
const td = 'px-3 py-2.5 text-sm whitespace-nowrap';

/** Open orders (edit, cancel, cancel all) and order history. */
export default function OrdersList({ onSelectSymbol }) {
  const { prices } = usePrices();
  const { openOrders, refresh, version } = useTrading();
  const [tab, setTab] = useState('open');
  const [history, setHistory] = useState([]);
  const [editing, setEditing] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [confirmAll, setConfirmAll] = useState(false);
  const [message, setMessage] = useState(null);

  // Load history when its tab is open, and again after every account change.
  useEffect(() => {
    if (tab !== 'history') return;
    apiJson('/api/orders?status=history&limit=100').then((r) => {
      if (r.ok) setHistory(r.data.data);
    }).catch(() => {});
  }, [tab, version]);

  // Hide the status message after 4 seconds.
  useEffect(() => {
    if (!message) return undefined;
    const t = setTimeout(() => setMessage(null), 4000);
    return () => clearTimeout(t);
  }, [message]);

  /** Call an order endpoint, show any error and refresh the account. False on failure. */
  const act = async (id, path, method, body) => {
    setBusyId(id);
    try {
      const r = await apiJson(path, { method, body: body ? JSON.stringify(body) : undefined });
      if (!r.ok) {
        setMessage({ tone: 'error', text: r.error });
        return false;
      }
      refresh();
      return r;
    } finally {
      setBusyId(null);
    }
  };

  /** Cancel one order. */
  const cancel = async (o) => {
    if (await act(o.id, `/api/orders/${o.id}/cancel`, 'POST')) {
      setMessage({ tone: 'ok', text: `Cancelled ${o.side} ${o.symbol} order` });
    }
  };

  /** Cancel every open order; needs a second click within 3 seconds. */
  const cancelAll = async () => {
    if (!confirmAll) {
      setConfirmAll(true);
      setTimeout(() => setConfirmAll(false), 3000);
      return;
    }
    setConfirmAll(false);
    const r = await act('all', '/api/orders/cancel-all', 'POST');
    if (r) setMessage({ tone: 'ok', text: `Cancelled ${r.data.data.cancelled} order(s)` });
  };

  /** Save the inline edit of price and quantity. */
  const saveEdit = async () => {
    if (await act(editing.id, `/api/orders/${editing.id}`, 'PUT', { price: editing.price, quantity: editing.quantity })) {
      setMessage({ tone: 'ok', text: 'Order updated' });
      setEditing(null);
    }
  };

  /** Render one tab header. */
  const tabBtn = (id, label) => (
    <button
      type="button"
      onClick={() => setTab(id)}
      className={`pb-2 text-sm font-semibold -mb-px border-b-2 transition-colors ${tab === id ? 'border-galaxy-cyan text-white' : 'border-transparent text-galaxy-muted hover:text-white'}`}
    >
      {label}
    </button>
  );

  return (
    <div className="w-full rounded-2xl galaxy-glass border border-white/10 shadow-glass overflow-hidden">
      <div className="px-4 pt-4 flex items-end justify-between border-b border-white/10">
        <div className="flex gap-5">
          {tabBtn('open', `Open Orders (${openOrders.length})`)}
          {tabBtn('history', 'Order History')}
        </div>
        {tab === 'open' && openOrders.length > 0 && (
          <button
            type="button"
            onClick={cancelAll}
            disabled={busyId === 'all'}
            className={`mb-2 px-3 py-1 rounded-lg text-xs border border-white/10 transition-all ${confirmAll ? 'bg-galaxy-magenta/25 text-white' : 'bg-white/5 text-galaxy-magenta hover:bg-galaxy-magenta/10'}`}
          >
            {confirmAll ? 'Click again to confirm' : 'Cancel all'}
          </button>
        )}
      </div>

      {message && (
        <p className={`mx-4 mt-3 text-xs p-2 rounded-lg border border-white/10 ${message.tone === 'error' ? 'bg-galaxy-magenta/10 text-galaxy-magenta' : 'bg-galaxy-cyan/10 text-galaxy-cyan'}`}>
          {message.text}
        </p>
      )}

      <div className="overflow-x-auto">
        {tab === 'open' ? (
          openOrders.length === 0 ? (
            <p className="text-center text-galaxy-muted text-sm py-10">No open orders. Place a Limit or Stop order from the order panel.</p>
          ) : (
            <table className="w-full min-w-[860px]">
              <thead className="bg-white/5 text-left">
                <tr>
                  <th className={th}>Time</th><th className={th}>Pair</th><th className={th}>Type</th><th className={th}>Side</th>
                  <th className={`${th} text-right`}>Trigger</th><th className={`${th} text-right`}>Market</th>
                  <th className={`${th} text-right`}>Amount</th><th className={`${th} text-right`}>Value</th><th className={`${th} text-right`}>Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {openOrders.map((o) => {
                  const market = prices[o.symbol] || 0;
                  const target = Number(o.price);
                  const dist = market ? ((target - market) / market) * 100 : null;
                  const isEditing = editing?.id === o.id;
                  return (
                    <tr key={o.id} className="hover:bg-white/[0.03]">
                      <td className={`${td} text-galaxy-muted text-xs`}>{fmtTime(o.createdAt)}</td>
                      <td className={td}>
                        <button type="button" onClick={() => onSelectSymbol?.(o.symbol)} className="font-semibold text-white hover:text-galaxy-cyan">
                          {o.symbol}/USDT
                        </button>
                      </td>
                      <td className={`${td} text-galaxy-muted`}>{TYPE_LABEL[o.type]}</td>
                      <td className={td}><SideBadge side={o.side} /></td>
                      <td className={`${td} text-right font-mono`}>
                        {isEditing ? (
                          <input
                            aria-label="Edit price"
                            type="number" step="any" value={editing.price}
                            onChange={(e) => setEditing({ ...editing, price: e.target.value })}
                            className="w-28 px-2 py-1 rounded-lg bg-white/5 border border-galaxy-cyan/50 text-white text-right"
                          />
                        ) : <span className="text-white">{triggerText(o)}</span>}
                      </td>
                      <td className={`${td} text-right font-mono`}>
                        <div className="text-white">{fmtPrice(market)}</div>
                        {dist != null && <div className="text-[11px] text-galaxy-muted">{dist >= 0 ? '+' : ''}{dist.toFixed(2)}% away</div>}
                      </td>
                      <td className={`${td} text-right font-mono`}>
                        {isEditing ? (
                          <input
                            aria-label="Edit quantity"
                            type="number" step="any" value={editing.quantity}
                            onChange={(e) => setEditing({ ...editing, quantity: e.target.value })}
                            className="w-28 px-2 py-1 rounded-lg bg-white/5 border border-galaxy-cyan/50 text-white text-right"
                          />
                        ) : <span className="text-white">{fmtQty(o.quantity)}</span>}
                      </td>
                      <td className={`${td} text-right font-mono text-galaxy-muted`}>{fmtUsd(target * Number(o.quantity))}</td>
                      <td className={`${td} text-right`}>
                        {isEditing ? (
                          <span className="inline-flex gap-1">
                            <button type="button" onClick={saveEdit} disabled={busyId === o.id} className="px-2 py-1 rounded-lg text-xs bg-galaxy-cyan/15 text-galaxy-cyan border border-white/10">Save</button>
                            <button type="button" onClick={() => setEditing(null)} className="px-2 py-1 rounded-lg text-xs bg-white/5 text-galaxy-muted border border-white/10">Back</button>
                          </span>
                        ) : (
                          <span className="inline-flex gap-1">
                            <button
                              type="button"
                              onClick={() => setEditing({ id: o.id, price: o.price, quantity: fmtQty(o.quantity) })}
                              className="px-2 py-1 rounded-lg text-xs bg-white/5 text-white border border-white/10 hover:bg-white/10"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => cancel(o)}
                              disabled={busyId === o.id}
                              className="px-2 py-1 rounded-lg text-xs bg-galaxy-magenta/10 text-galaxy-magenta border border-white/10 hover:bg-galaxy-magenta/20 disabled:opacity-50"
                            >
                              Cancel
                            </button>
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )
        ) : history.length === 0 ? (
          <p className="text-center text-galaxy-muted text-sm py-10">No order history yet.</p>
        ) : (
          <table className="w-full min-w-[860px]">
            <thead className="bg-white/5 text-left">
              <tr>
                <th className={th}>Time</th><th className={th}>Pair</th><th className={th}>Type</th><th className={th}>Side</th>
                <th className={`${th} text-right`}>Order price</th><th className={`${th} text-right`}>Filled at</th>
                <th className={`${th} text-right`}>Amount</th><th className={`${th} text-right`}>Fee</th><th className={th}>Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {history.map((o) => (
                <tr key={o.id} className="hover:bg-white/[0.03]">
                  <td className={`${td} text-galaxy-muted text-xs`}>{fmtTime(o.filledAt || o.updatedAt)}</td>
                  <td className={`${td} font-semibold text-white`}>{o.symbol}/USDT</td>
                  <td className={`${td} text-galaxy-muted`}>{TYPE_LABEL[o.type]}</td>
                  <td className={td}><SideBadge side={o.side} /></td>
                  <td className={`${td} text-right font-mono text-galaxy-muted`}>{o.type === 'MARKET' ? 'Market' : triggerText(o)}</td>
                  <td className={`${td} text-right font-mono text-white`}>{o.filledPrice ? fmtPrice(Number(o.filledPrice)) : '—'}</td>
                  <td className={`${td} text-right font-mono text-white`}>{fmtQty(o.quantity)}</td>
                  <td className={`${td} text-right font-mono text-galaxy-muted`}>{o.fee ? fmtUsd(o.fee) : '—'}</td>
                  <td className={`${td} ${STATUS_STYLE[o.status]}`} title={o.rejectReason || ''}>
                    {o.status}
                    {o.rejectReason && <div className="text-[11px] text-galaxy-magenta/80 max-w-[220px] truncate">{o.rejectReason}</div>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
