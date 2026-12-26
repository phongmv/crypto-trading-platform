import React, { useEffect, useMemo, useState } from 'react';
import { apiJson } from '../utils/apiHelper';
import { usePrices } from '../contexts/PriceContext';
import { useTrading } from '../contexts/TradingContext';
import { SUPPORTED_CRYPTOS } from '../utils/constants';
import { getCryptoIcon, getCryptoColor } from '../utils/cryptoIcons';

/** Order types with the hint shown under the tabs. */
const TYPES = [
  { id: 'MARKET', label: 'Market', hint: 'Fill now at the best market price' },
  { id: 'LIMIT', label: 'Limit', hint: 'Buy at or below / sell at or above your price' },
  { id: 'STOP', label: 'Stop', hint: 'Market order once price crosses the stop (stop-loss / breakout)' },
];
const PERCENTS = [25, 50, 75, 100];

/** Decimals to show for a price: cheaper coins need more. */
export function priceDecimals(p) {
  if (!p || p >= 1000) return 2;
  if (p >= 1) return 4;
  return 6;
}
/** Format a price with the right number of decimals. */
export const fmtPrice = (p) => Number(p || 0).toLocaleString('en-US', {
  minimumFractionDigits: priceDecimals(p), maximumFractionDigits: priceDecimals(p),
});
/** Format a USD amount, e.g. $1,234.50. */
const fmtUsd = (v) => `$${Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
/** Round down to d decimals, so the user can never spend more than they have. */
const floorTo = (v, d) => Math.floor(v * 10 ** d) / 10 ** d;
/** Coin quantity with at most 8 decimals. */
const trimQty = (v) => String(floorTo(v, 8));

/**
 * Order form for Market, Limit and Stop orders. Checks here are for quick feedback;
 * the server validates everything again.
 */
export default function OrderPanel({ symbol, onSymbolChange }) {
  const { prices } = usePrices();
  const { account, refresh } = useTrading();
  const [side, setSide] = useState('BUY');
  const [type, setType] = useState('LIMIT');
  const [price, setPrice] = useState('');
  const [amountMode, setAmountMode] = useState('quote');
  const [amount, setAmount] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState(null);

  const market = prices[symbol] || 0;
  const isBuy = side === 'BUY';
  const feeRate = account.feeRate || 0.001;
  const minNotional = account.minNotional || 5;

  // Default the price field to something sensible whenever the context changes.
  useEffect(() => {
    if (!market) return;
    const d = priceDecimals(market);
    if (type === 'LIMIT') setPrice(market.toFixed(d));
    if (type === 'STOP') setPrice((market * (isBuy ? 1.02 : 0.98)).toFixed(d));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [symbol, type, side, Boolean(market)]);

  useEffect(() => { setAmount(''); setMessage(null); }, [symbol, side]);

  const refPrice = type === 'MARKET' ? market : Number(price) || 0;
  const availableCoin = account.holdings[symbol]?.available || 0;
  const amountNum = Number(amount) || 0;

  /** Coin quantity derived from the input (USDT amount or coin amount). */
  const qty = useMemo(() => {
    if (!refPrice || !amountNum) return 0;
    if (amountMode === 'qty') return amountNum;
    return floorTo(isBuy ? amountNum / (refPrice * (1 + feeRate)) : amountNum / refPrice, 8);
  }, [amountNum, amountMode, refPrice, isBuy, feeRate]);

  const total = qty * refPrice;
  const fee = total * feeRate;
  const distance = market && type !== 'MARKET' && refPrice ? ((refPrice - market) / market) * 100 : null;
  const marketable = type === 'LIMIT' && market && refPrice && (isBuy ? refPrice >= market : refPrice <= market);

  /** First rule the order breaks, or null when it can be sent. */
  const error = useMemo(() => {
    if (!market) return 'Waiting for live price…';
    if (type !== 'MARKET' && !refPrice) return `Enter a ${type === 'STOP' ? 'stop' : 'limit'} price`;
    if (type === 'STOP' && isBuy && refPrice <= market) return 'Stop buy must be above the market price';
    if (type === 'STOP' && !isBuy && refPrice >= market) return 'Stop sell must be below the market price';
    if (!amountNum) return null;
    if (total < minNotional) return `Minimum order value is $${minNotional}`;
    if (isBuy && total + fee > account.available + 1e-9) return `Not enough USDT (available ${fmtUsd(account.available)})`;
    if (!isBuy && qty > availableCoin + 1e-12) return `Not enough ${symbol} (available ${trimQty(availableCoin)})`;
    return null;
  }, [market, type, refPrice, isBuy, amountNum, total, fee, minNotional, account.available, qty, availableCoin, symbol]);

  /** Fill the amount with 25/50/75/100% of the available USDT or coins. */
  const applyPercent = (pct) => {
    if (!refPrice) return;
    const f = pct / 100;
    if (isBuy) {
      const spend = floorTo(account.available * f, 2);
      if (amountMode === 'quote') setAmount(String(spend));
      else setAmount(trimQty(spend / (refPrice * (1 + feeRate))));
    } else {
      const coins = floorTo(availableCoin * f, 8);
      if (amountMode === 'qty') setAmount(String(coins));
      else setAmount(String(floorTo(coins * refPrice, 2)));
    }
  };

  /** Toggle the amount input between USDT and coin, converting the value. */
  const switchMode = () => {
    if (amountNum && refPrice) {
      setAmount(amountMode === 'quote' ? trimQty(qty) : String(floorTo(qty * refPrice * (isBuy ? 1 + feeRate : 1), 2)));
    }
    setAmountMode((m) => (m === 'quote' ? 'qty' : 'quote'));
  };

  /** One-sentence summary of what the order will do. */
  const description = () => {
    if (!qty) return null;
    const q = `${trimQty(qty)} ${symbol}`;
    if (type === 'MARKET') return `${isBuy ? 'Buy' : 'Sell'} ${q} now at about $${fmtPrice(market)}.`;
    if (type === 'LIMIT') {
      if (marketable) return `${isBuy ? 'Buy' : 'Sell'} ${q} immediately — your limit is ${isBuy ? 'above' : 'below'} the market.`;
      return `${isBuy ? 'Buy' : 'Sell'} ${q} when price ${isBuy ? 'drops to' : 'rises to'} $${fmtPrice(refPrice)}.`;
    }
    return isBuy
      ? `Buy ${q} at market if price rises to $${fmtPrice(refPrice)} (breakout).`
      : `Sell ${q} at market if price falls to $${fmtPrice(refPrice)} (stop-loss).`;
  };

  /** Send the order to POST /api/orders and show the result. */
  const submit = async (e) => {
    e.preventDefault();
    if (error || !amountNum) return;
    setSubmitting(true);
    setMessage(null);
    const body = { symbol, side, type };
    if (amountMode === 'quote') body.quoteAmount = amountNum;
    else body.quantity = amountNum;
    if (type === 'LIMIT') body.price = refPrice;
    if (type === 'STOP') body.stopPrice = refPrice;

    try {
      const result = await apiJson('/api/orders', { method: 'POST', body: JSON.stringify(body) });
      if (!result.ok) {
        setMessage({ tone: 'error', text: result.error });
        return;
      }
      const { order, fill } = result.data.data;
      setMessage(fill
        ? { tone: 'success', text: `Filled ${trimQty(fill.quantity)} ${symbol} @ $${fmtPrice(Number(fill.price))} · fee ${fmtUsd(fill.fee)}` }
        : { tone: 'success', text: `${type === 'STOP' ? 'Stop' : 'Limit'} order placed: ${side} ${trimQty(order.quantity)} ${symbol} @ $${fmtPrice(Number(order.price))}` });
      setAmount('');
      refresh();
    } catch (err) {
      setMessage({ tone: 'error', text: err.message || 'Network error' });
    } finally {
      setSubmitting(false);
    }
  };

  const tone = isBuy
    ? { active: 'bg-galaxy-cyan/20 text-white shadow-neon-cyan', btn: 'from-galaxy-cyan/30 to-galaxy-cyan/10', text: 'text-galaxy-cyan' }
    : { active: 'bg-galaxy-magenta/20 text-white shadow-neon-magenta', btn: 'from-galaxy-magenta/30 to-galaxy-magenta/10', text: 'text-galaxy-magenta' };

  return (
    <form onSubmit={submit} className="rounded-2xl galaxy-glass border border-white/10 p-4 shadow-glass space-y-3 h-full">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-white neon-title">Place Order</h2>
        <span className="text-xs text-galaxy-muted">Fee {(feeRate * 100).toFixed(1)}% · min ${minNotional}</span>
      </div>

      <div className="grid grid-cols-4 gap-1.5">
        {SUPPORTED_CRYPTOS.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => onSymbolChange(s)}
            className={`py-1.5 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1 transition-all ${
              s === symbol ? 'border-galaxy-cyan/60 bg-white/10 text-white' : 'border-white/10 bg-white/[0.03] text-galaxy-muted hover:border-white/20'
            }`}
          >
            <span className={getCryptoColor(s)}>{getCryptoIcon(s, 12)}</span>{s}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-white/5 border border-white/10">
        {['BUY', 'SELL'].map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setSide(s)}
            className={`py-2 rounded-lg text-sm font-bold transition-all ${side === s ? (s === 'BUY' ? 'bg-galaxy-cyan/20 text-white shadow-neon-cyan' : 'bg-galaxy-magenta/20 text-white shadow-neon-magenta') : 'text-galaxy-muted hover:text-white'}`}
          >
            {s === 'BUY' ? 'Buy' : 'Sell'}
          </button>
        ))}
      </div>

      <div>
        <div className="flex gap-4 border-b border-white/10">
          {TYPES.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setType(t.id)}
              className={`pb-2 text-sm font-semibold -mb-px border-b-2 transition-colors ${type === t.id ? `border-current ${tone.text}` : 'border-transparent text-galaxy-muted hover:text-white'}`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <p className="text-[11px] text-galaxy-muted mt-1.5">{TYPES.find((t) => t.id === type).hint}</p>
      </div>

      <div className="flex justify-between text-xs">
        <span className="text-galaxy-muted">Market price</span>
        <span className="font-mono text-white">${fmtPrice(market)}</span>
      </div>

      {type !== 'MARKET' && (
        <label className="block">
          <span className="flex justify-between text-xs text-galaxy-muted mb-1">
            <span>{type === 'STOP' ? 'Stop price' : 'Limit price'} (USDT)</span>
            {distance != null && (
              <span className={distance >= 0 ? 'text-galaxy-cyan' : 'text-galaxy-magenta'}>
                {distance >= 0 ? '+' : ''}{distance.toFixed(2)}% vs market
              </span>
            )}
          </span>
          <div className="flex gap-1">
            <input
              type="number"
              step="any"
              min="0"
              inputMode="decimal"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-white/5 text-white font-mono border border-white/10 focus:border-galaxy-cyan outline-none"
            />
            <button
              type="button"
              onClick={() => setPrice(market.toFixed(priceDecimals(market)))}
              className="px-2 rounded-xl border border-white/10 bg-white/5 text-xs text-galaxy-muted hover:text-white"
              title="Use market price"
            >
              Last
            </button>
          </div>
        </label>
      )}

      <label className="block">
        <span className="flex justify-between text-xs text-galaxy-muted mb-1">
          <span>{amountMode === 'quote' ? (isBuy ? 'Spend (USDT, incl. fee)' : 'Receive value (USDT)') : `Amount (${symbol})`}</span>
          <button type="button" onClick={switchMode} className="text-galaxy-cyan hover:underline">
            ⇄ {amountMode === 'quote' ? symbol : 'USDT'}
          </button>
        </span>
        <input
          type="number"
          step="any"
          min="0"
          inputMode="decimal"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="0"
          className="w-full px-3 py-2 rounded-xl bg-white/5 text-white font-mono border border-white/10 focus:border-galaxy-cyan outline-none"
        />
      </label>

      <div className="grid grid-cols-4 gap-1.5">
        {PERCENTS.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => applyPercent(p)}
            className="py-1 rounded-lg border border-white/10 bg-white/[0.03] text-xs text-galaxy-muted hover:text-white hover:border-white/20"
          >
            {p}%
          </button>
        ))}
      </div>

      <div className="rounded-xl bg-white/[0.03] border border-white/10 p-3 space-y-1 text-xs">
        <div className="flex justify-between">
          <span className="text-galaxy-muted">Available</span>
          <span className="font-mono text-white">
            {isBuy ? fmtUsd(account.available) : `${trimQty(availableCoin)} ${symbol}`}
          </span>
        </div>
        {(isBuy ? account.locked > 0 : (account.holdings[symbol]?.locked || 0) > 0) && (
          <div className="flex justify-between">
            <span className="text-galaxy-muted">In open orders</span>
            <span className="font-mono text-galaxy-muted">
              {isBuy ? fmtUsd(account.locked) : `${trimQty(account.holdings[symbol].locked)} ${symbol}`}
            </span>
          </div>
        )}
        <div className="flex justify-between">
          <span className="text-galaxy-muted">Quantity</span>
          <span className="font-mono text-white">{trimQty(qty)} {symbol}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-galaxy-muted">Order value</span>
          <span className="font-mono text-white">{fmtUsd(total)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-galaxy-muted">Est. fee</span>
          <span className="font-mono text-galaxy-muted">{fmtUsd(fee)}</span>
        </div>
        <div className="flex justify-between pt-1 border-t border-white/5">
          <span className="text-galaxy-muted">{isBuy ? 'You pay' : 'You receive'}</span>
          <span className={`font-mono font-semibold ${tone.text}`}>{fmtUsd(isBuy ? total + fee : total - fee)}</span>
        </div>
      </div>

      {description() && !error && <p className="text-xs text-gray-200">{description()}</p>}
      {marketable && !error && (
        <p className="text-xs text-yellow-300/90">⚠ Your limit is {isBuy ? 'above' : 'below'} the market — this will fill immediately.</p>
      )}
      {error && amountNum > 0 && <p className="text-xs text-galaxy-magenta">{error}</p>}
      {message && (
        <p className={`text-xs p-2 rounded-lg border border-white/10 ${message.tone === 'error' ? 'bg-galaxy-magenta/10 text-galaxy-magenta' : 'bg-galaxy-cyan/10 text-galaxy-cyan'}`}>
          {message.text}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting || !!error || !amountNum}
        className={`w-full py-3 rounded-xl font-bold text-white border border-white/10 bg-gradient-to-r ${tone.btn} disabled:opacity-50 disabled:cursor-not-allowed transition-all`}
      >
        {submitting ? 'Placing…' : `${isBuy ? 'Buy' : 'Sell'} ${symbol}${type === 'MARKET' ? '' : ` · ${type === 'LIMIT' ? 'Limit' : 'Stop'}`}`}
      </button>
    </form>
  );
}
