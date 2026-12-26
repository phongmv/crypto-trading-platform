import React, { useEffect, useMemo, useRef, useState } from 'react';
import { apiGet } from '../utils/apiHelper';
import { getSocket } from '../utils/socket';
import { SUPPORTED_CRYPTOS } from '../utils/constants';

const SYMBOLS = ['ALL', ...SUPPORTED_CRYPTOS];
const TYPES = ['ALL', 'BUY', 'SELL'];
const STATUSES = ['ALL', 'COMPLETED', 'PENDING', 'CANCELLED'];

/** Number with 2 decimals; invalid values become 0. */
function formatMoney(value) {
  const num = Number.parseFloat(value);
  const safe = Number.isFinite(num) ? num : 0;
  return safe.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/** Coin quantity with 8 decimals. */
function formatQty(value) {
  const num = Number.parseFloat(value);
  const safe = Number.isFinite(num) ? num : 0;
  return safe.toFixed(8);
}

/** Local date and time, or empty when invalid. */
function formatDate(value) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString();
}

/** Paginated trade history with filters; new trades appear live over the socket. */
export default function TransactionHistory() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [limit] = useState(10);

  const [symbolFilter, setSymbolFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [result, setResult] = useState({
    page: 1,
    limit: 10,
    totalCount: 0,
    totalPages: 1,
    data: [],
  });

  const prevIdsRef = useRef(new Set());
  const [newIds, setNewIds] = useState(new Set());

  const queryString = useMemo(() => {
    const qs = new URLSearchParams();
    qs.set('page', String(page));
    qs.set('limit', String(limit));
    if (symbolFilter !== 'ALL') qs.set('symbol', symbolFilter);
    if (typeFilter !== 'ALL') qs.set('type', typeFilter);
    // Backend doesn't filter by status right now; keep UI option for future.
    return qs.toString();
  }, [page, limit, symbolFilter, typeFilter]);

  useEffect(() => {
    /** Load the current page from GET /api/transactions. */
    const fetchTransactions = async () => {
      setLoading(true);
      setError('');

      try {
        const response = await apiGet(`/api/transactions?${queryString}`);
        const data = await response.json();

        if (!response.ok || !data.success) {
          setError(data.error || 'Failed to fetch transactions');
          return;
        }

        const payload = data.data;
        const rows = Array.isArray(payload?.data) ? payload.data : [];

        // Local status filter
        const filteredRows = statusFilter === 'ALL' ? rows : rows.filter((r) => r.status === statusFilter);

        setResult({
          ...payload,
          data: filteredRows,
        });

        // Star-burst for newly appeared rows
        const currentIds = new Set(filteredRows.map((t) => t.id));
        const prevIds = prevIdsRef.current;
        const appeared = new Set();
        for (const id of currentIds) {
          if (!prevIds.has(id)) appeared.add(id);
        }
        prevIdsRef.current = currentIds;
        setNewIds(appeared);

        if (appeared.size > 0) {
          setTimeout(() => setNewIds(new Set()), 900);
        }
      } catch (e) {
        setError(e?.message || 'Network error');
      } finally {
        setLoading(false);
      }
    };

    fetchTransactions();
  }, [queryString, statusFilter]);

  useEffect(() => {
    const socket = getSocket();

    /** Insert a new trade at the top of page 1 when it matches the filters. */
    const onTxnCreated = (payload) => {
      const txn = payload?.transaction;
      if (!txn?.id) return;

      // Apply current filters
      if (symbolFilter !== 'ALL' && txn.symbol !== symbolFilter) return;
      if (typeFilter !== 'ALL' && txn.type !== typeFilter) return;
      if (statusFilter !== 'ALL' && txn.status !== statusFilter) return;

      setResult((prev) => {
        const existing = Array.isArray(prev?.data) ? prev.data : [];
        if (existing.some((x) => x.id === txn.id)) return prev;

        // Only live-prepend on first page; other pages remain stable
        if ((prev?.page || 1) !== 1) return prev;

        const nextRows = [txn, ...existing].slice(0, prev.limit || limit);
        const nextTotal = (prev.totalCount || 0) + 1;

        return {
          ...prev,
          totalCount: nextTotal,
          totalPages: Math.max(1, Math.ceil(nextTotal / (prev.limit || limit))),
          data: nextRows,
        };
      });

      // Star-burst
      setNewIds((prev) => {
        const s = new Set(prev);
        s.add(txn.id);
        return s;
      });
      setTimeout(() => setNewIds(new Set()), 900);
    };

    socket.on('transaction:created', onTxnCreated);

    return () => {
      socket.off('transaction:created', onTxnCreated);
    };
  }, [symbolFilter, typeFilter, statusFilter, limit]);

  useEffect(() => {
    setPage(1);
  }, [symbolFilter, typeFilter, statusFilter]);

  return (
    <div className="w-full rounded-2xl galaxy-glass border border-white/10 shadow-glass overflow-hidden">
      <div className="p-6 border-b border-white/10 flex items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white neon-title">Transaction History</h2>
          <p className="text-xs text-galaxy-muted mt-1">Your executed trades timeline</p>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2">
          <span className="text-xs text-galaxy-muted">Filter</span>

          <select
            value={symbolFilter}
            onChange={(e) => setSymbolFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-white text-sm focus:outline-none focus:ring-2 focus:ring-galaxy-cyan/20"
          >
            {SYMBOLS.map((s) => (
              <option key={s} value={s} className="bg-[#0a0a12]">
                {s}
              </option>
            ))}
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-white text-sm focus:outline-none focus:ring-2 focus:ring-galaxy-magenta/20"
          >
            {TYPES.map((t) => (
              <option key={t} value={t} className="bg-[#0a0a12]">
                {t}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-white text-sm focus:outline-none focus:ring-2 focus:ring-white/10"
          >
            {STATUSES.map((s) => (
              <option key={s} value={s} className="bg-[#0a0a12]">
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="px-6 pt-4">
          <div className="p-3 rounded-2xl border border-white/10 bg-galaxy-magenta/10 text-galaxy-magenta text-sm">
            {error}
          </div>
        </div>
      )}

      <div className="overflow-x-auto overflow-y-hidden">
        <table className="w-full min-w-[980px] table-fixed">
          <thead className="bg-white/5">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-semibold text-galaxy-muted uppercase tracking-wider">Time</th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-galaxy-muted uppercase tracking-wider">Symbol</th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-galaxy-muted uppercase tracking-wider">Type</th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-galaxy-muted uppercase tracking-wider">Order</th>
              <th className="px-6 py-3 text-right text-xs font-semibold text-galaxy-muted uppercase tracking-wider">Price</th>
              <th className="px-6 py-3 text-right text-xs font-semibold text-galaxy-muted uppercase tracking-wider">Amount</th>
              <th className="px-6 py-3 text-right text-xs font-semibold text-galaxy-muted uppercase tracking-wider">Total</th>
              <th className="px-6 py-3 text-right text-xs font-semibold text-galaxy-muted uppercase tracking-wider">Fee</th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-galaxy-muted uppercase tracking-wider">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {loading ? (
              <tr>
                <td colSpan={9} className="px-6 py-10">
                  <div className="flex items-center justify-center">
                    <div className="loader-accretion" />
                  </div>
                </td>
              </tr>
            ) : (result.data || []).length === 0 ? (
              <tr>
                <td colSpan={9} className="px-6 py-10 text-center text-galaxy-muted">
                  No transactions yet.
                </td>
              </tr>
            ) : (
              (result.data || []).map((t) => {
                const isBuy = t.type === 'BUY';
                const isNew = newIds.has(t.id);
                const dot =
                  t.status === 'COMPLETED'
                    ? 'bg-emerald-400 animate-pulse'
                    : t.status === 'PENDING'
                      ? 'bg-white/60'
                      : 'bg-galaxy-magenta';

                return (
                  <tr key={t.id} className={`transaction-row ${isNew ? 'animate-starburst' : ''}`}>
                    <td className="px-6 py-4 text-left text-xs text-galaxy-muted">{formatDate(t.createdAt)}</td>
                    <td className="px-6 py-4 text-left text-white font-semibold">{t.symbol}</td>
                    <td className="px-6 py-4 text-left">
                      <span
                        className={`inline-block px-3 py-1 rounded-full text-xs font-bold border border-white/10 ${
                          isBuy
                            ? 'bg-galaxy-cyan/12 text-galaxy-cyan shadow-neon-cyan'
                            : 'bg-galaxy-magenta/12 text-galaxy-magenta shadow-neon-magenta'
                        }`}
                      >
                        {t.type}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-left text-galaxy-muted text-sm">{t.orderType}</td>
                    <td className="px-6 py-4 text-right font-mono tabular-nums text-white">${formatMoney(t.price)}</td>
                    <td className="px-6 py-4 text-right font-mono tabular-nums text-white">{formatQty(t.amount)}</td>
                    <td className="px-6 py-4 text-right font-mono tabular-nums text-galaxy-cyan">${formatMoney(t.total)}</td>
                    <td className="px-6 py-4 text-right font-mono tabular-nums text-galaxy-muted">${Number(t.fee || 0).toFixed(4)}</td>
                    <td className="px-6 py-4 text-left">
                      <div className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${dot}`} />
                        <span className="text-sm text-galaxy-muted">{t.status}</span>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="px-6 py-4 border-t border-white/10 flex items-center justify-between">
        <div className="text-xs text-galaxy-muted">
          {result.totalCount} record{result.totalCount === 1 ? '' : 's'}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page <= 1 || loading}
            className="px-3 py-2 rounded-xl border border-white/10 bg-white/5 text-white text-sm disabled:opacity-50 hover:bg-white/8 transition-all"
          >
            Prev
          </button>
          <div className="text-xs text-galaxy-muted">
            Page <span className="text-white font-semibold">{result.page}</span> / {result.totalPages}
          </div>
          <button
            type="button"
            onClick={() => setPage((p) => Math.min(result.totalPages || 1, p + 1))}
            disabled={page >= (result.totalPages || 1) || loading}
            className="px-3 py-2 rounded-xl border border-white/10 bg-white/5 text-white text-sm disabled:opacity-50 hover:bg-white/8 transition-all"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
