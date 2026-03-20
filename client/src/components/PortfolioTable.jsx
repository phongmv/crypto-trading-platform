import React, { useState, useEffect, useMemo, useRef } from 'react';
import io from 'socket.io-client';
import { getCryptoIcon, getCryptoColor, getCryptoBgColor } from '../utils/cryptoIcons';
import useAnimatedNumber from './useAnimatedNumber';

function PortfolioRow({ holding, price, pulseDir, showPulse, calculateGainLoss }) {
  const currentPrice = price || 0;
  const avgPrice = parseFloat(holding.avgPrice);
  const quantity = parseFloat(holding.quantity);
  const total = quantity * currentPrice;
  const { gainLoss, gainLossPercent } = calculateGainLoss(holding);

  const normalizedGainLoss = Math.abs(gainLoss) < 0.0000005 ? 0 : gainLoss;
  const normalizedGainLossPercent = Math.abs(gainLossPercent) < 0.0000005 ? 0 : gainLossPercent;

  const isPositive = normalizedGainLoss >= 0;

  const animatedPrice = useAnimatedNumber(currentPrice, { durationMs: 500 });
  const animatedRowValue = useAnimatedNumber(total, { durationMs: 500 });

  return (
    <tr className="relative hover:bg-galaxy-surface/40 transition-colors">
      {/* Symbol */}
      <td className="px-6 py-4 whitespace-nowrap w-[140px]">
        <div className="flex items-center">
          <div className={`w-8 h-8 rounded-full ${getCryptoBgColor(holding.symbol)} flex items-center justify-center mr-3 border border-white/10`}>
            <div className={`${getCryptoColor(holding.symbol)}`}>
              {getCryptoIcon(holding.symbol, 16)}
            </div>
          </div>
          <span className="text-white font-semibold">{holding.symbol}</span>
        </div>
      </td>

      {/* Quantity */}
      <td className="px-6 py-4 text-right w-[170px]">
        <span className="text-galaxy-ink/90 font-mono tabular-nums">{quantity.toFixed(8)}</span>
      </td>

      {/* Avg Price */}
      <td className="px-6 py-4 text-right w-[140px]">
        <span className="text-galaxy-muted font-mono tabular-nums">${avgPrice.toFixed(2)}</span>
      </td>

      {/* Current Price */}
      <td className="px-6 py-4 text-right w-[140px] relative overflow-hidden">
        {showPulse && (
          <span
            className={`pointer-events-none absolute inset-0 opacity-0 animate-ripple-glow ${pulseDir === 'up' ? 'bg-galaxy-cyan/15' : 'bg-galaxy-magenta/15'}`}
            style={{ mixBlendMode: 'screen' }}
          />
        )}
        <span className={`relative z-10 font-mono font-semibold tabular-nums ${pulseDir === 'up' ? 'text-galaxy-cyan' : pulseDir === 'down' ? 'text-galaxy-magenta' : 'text-galaxy-ink/90'}`}>
          ${animatedPrice.toFixed(2)}
        </span>
      </td>

      {/* Total Value */}
      <td className="px-6 py-4 text-right w-[160px]">
        <span className="text-galaxy-cyan font-mono font-semibold tabular-nums">${animatedRowValue.toFixed(2)}</span>
      </td>

      {/* Gain/Loss */}
      <td className="px-6 py-4 text-right w-[160px]">
        <div className="flex flex-col items-end">
          <span className={`font-mono font-semibold ${isPositive ? 'text-galaxy-cyan' : 'text-galaxy-magenta'}`}>
            {isPositive ? '+' : '-'}${Math.abs(normalizedGainLoss).toFixed(2)}
          </span>
          <span className={`text-xs font-mono ${isPositive ? 'text-galaxy-cyan/80' : 'text-galaxy-magenta/80'}`}>
            {isPositive ? '+' : '-'}{Math.abs(normalizedGainLossPercent).toFixed(2)}%
          </span>
        </div>
      </td>
    </tr>
  );
}

/**
 * PortfolioTable Component
 * Displays user's cryptocurrency holdings
 * Shows Symbol, Quantity, Avg Price, and Current Value
 * Updates in real-time based on price changes
 */
const PortfolioTable = ({ userId = 1 }) => {
  const [portfolio, setPortfolio] = useState([]);
  const [prices, setPrices] = useState({});
  const [loading, setLoading] = useState(true);
  const [totalValue, setTotalValue] = useState(0);
  const [rowPulse, setRowPulse] = useState({});
  const prevPriceRef = useRef({});

  const calculateGainLoss = (holding) => {
    const currentPrice = prices[holding.symbol] || 0;
    const avgPrice = parseFloat(holding.avgPrice);
    const quantity = parseFloat(holding.quantity);

    const gainLoss = quantity * (currentPrice - avgPrice);
    const gainLossPercent = avgPrice !== 0 ? (gainLoss / (quantity * avgPrice)) * 100 : 0;

    return { gainLoss, gainLossPercent };
  };

  // Fetch portfolio on mount
  useEffect(() => {
    fetchPortfolio();
  }, [userId]);

  // Connect to Socket.io for real-time prices and trade updates
  useEffect(() => {
    const socket = io('/', {
      transports: ['websocket', 'polling'],
      upgrade: true,
    });

    socket.on('connect', () => {
      console.log('✅ Portfolio connected to price feed');
      // Request current prices on reconnect
      socket.emit('request:prices');
    });

    socket.on('disconnect', () => {
      console.log('❌ Portfolio disconnected from price feed');
    });

    // Subscribe to price updates
    socket.on('prices:update', (priceUpdate) => {
      const next = Number(priceUpdate.price);
      const prev = prevPriceRef.current[priceUpdate.symbol];
      prevPriceRef.current[priceUpdate.symbol] = next;

      setPrices((p) => ({
        ...p,
        [priceUpdate.symbol]: next,
      }));

      if (typeof prev === 'number' && prev !== next) {
        const dir = next > prev ? 'up' : 'down';
        setRowPulse((cur) => ({
          ...cur,
          [priceUpdate.symbol]: { dir, ts: Date.now() },
        }));
      }
    });

    // Get initial prices
    socket.on('prices:current', (priceData) => {
      const numericPrices = {};
      for (const [symbol, price] of Object.entries(priceData)) {
        numericPrices[symbol] = Number(price);
        prevPriceRef.current[symbol] = Number(price);
      }
      setPrices((prev) => ({ ...prev, ...numericPrices }));
    });

    // Listen for trade execution events and update portfolio
    socket.on('trade:executed', (tradeData) => {
      // If this trade belongs to the current user, update the portfolio
      if (tradeData.userId === userId && tradeData.portfolio) {
        // Transform the portfolio data from the socket event
        const updatedPortfolio = tradeData.portfolio.map((holding) => ({
          ...holding,
          quantity: holding.quantity.toString(),
          avgPrice: holding.avgPrice.toString(),
        }));
        setPortfolio(updatedPortfolio);
        console.log('✅ Portfolio updated from trade:', tradeData);
      }
    });

    // Listen for portfolio updates from auto-executed orders
    socket.on('portfolio:updated', (portfolioData) => {
      // If this portfolio update belongs to the current user, update the state
      if (portfolioData.userId === userId) {
        const updatedPortfolio = portfolioData.portfolio.map((holding) => ({
          ...holding,
          quantity: holding.quantity.toString(),
          avgPrice: holding.avgPrice.toString(),
        }));
        setPortfolio(updatedPortfolio);
        console.log('✅ Portfolio updated from auto-executed order:', portfolioData);
      }
    });

    return () => {
      socket.off('connect');
      socket.off('disconnect');
      socket.off('prices:current');
      socket.off('prices:update');
      socket.off('trade:executed');
      socket.off('portfolio:updated');
      socket.close();
    };
  }, [userId]);

  const fetchPortfolio = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/portfolio/${userId}`);

      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        console.error('Invalid response format for portfolio endpoint');
        return;
      }

      const data = await response.json();
      if (data.success) {
        setPortfolio(data.data || []);
      }
    } catch (error) {
      console.error('Failed to fetch portfolio:', error);
    } finally {
      setLoading(false);
    }
  };

  // Calculate total value when portfolio or prices change
  useEffect(() => {
    const total = portfolio.reduce((sum, holding) => {
      const currentPrice = prices[holding.symbol] || 0;
      const value = parseFloat(holding.quantity) * currentPrice;
      return sum + value;
    }, 0);
    setTotalValue(total);
  }, [portfolio, prices]);

  const animatedTotalValue = useAnimatedNumber(totalValue, { durationMs: 500 });

  const sortedRows = useMemo(() => {
    return [...portfolio].sort((a, b) => String(a.symbol).localeCompare(String(b.symbol)));
  }, [portfolio]);

  if (loading) {
    return (
      <div className="w-full rounded-2xl galaxy-glass border border-white/10 p-6 shadow-glass">
        <div className="flex items-center justify-center h-32">
          <div className="loader-accretion" />
        </div>
      </div>
    );
  }

  if (portfolio.length === 0) {
    return (
      <div className="w-full rounded-2xl galaxy-glass border border-white/10 p-6 shadow-glass">
        <h2 className="text-2xl font-bold text-white neon-title mb-4">Portfolio</h2>
        <div className="text-center py-8">
          <p className="text-galaxy-muted text-lg">No holdings yet</p>
          <p className="text-galaxy-muted text-sm mt-2">Start trading to build your portfolio</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full rounded-2xl galaxy-glass border border-white/10 overflow-hidden shadow-glass relative">
      <div className="p-6 border-b border-white/10 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white neon-title mb-1">Portfolio</h2>
          <p className="text-xs text-galaxy-muted">Real-time valuation with ripple glow updates</p>
        </div>
      </div>

      <div className="overflow-x-auto overflow-y-hidden pb-16">
        <table className="w-full min-w-[980px] table-fixed">
          <colgroup>
            <col style={{ width: '140px' }} />
            <col style={{ width: '170px' }} />
            <col style={{ width: '140px' }} />
            <col style={{ width: '140px' }} />
            <col style={{ width: '160px' }} />
            <col style={{ width: '160px' }} />
          </colgroup>
          <thead className="bg-white/5">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-semibold text-galaxy-muted uppercase tracking-wider">Symbol</th>
              <th className="px-6 py-3 text-right text-xs font-semibold text-galaxy-muted uppercase tracking-wider">Quantity</th>
              <th className="px-6 py-3 text-right text-xs font-semibold text-galaxy-muted uppercase tracking-wider">Avg Price</th>
              <th className="px-6 py-3 text-right text-xs font-semibold text-galaxy-muted uppercase tracking-wider">Current</th>
              <th className="px-6 py-3 text-right text-xs font-semibold text-galaxy-muted uppercase tracking-wider">Value</th>
              <th className="px-6 py-3 text-right text-xs font-semibold text-galaxy-muted uppercase tracking-wider">P/L</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {sortedRows.map((holding) => {
              const pulse = rowPulse[holding.symbol];
              const pulseDir = pulse?.dir;
              const showPulse = Boolean(pulse?.ts && Date.now() - pulse.ts < 700);

              return (
                <PortfolioRow
                  key={holding.id}
                  holding={holding}
                  price={prices[holding.symbol]}
                  pulseDir={pulseDir}
                  showPulse={showPulse}
                  calculateGainLoss={calculateGainLoss}
                />
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Total value (bottom-right) */}
      <div className="pointer-events-none absolute bottom-4 right-4">
        <div className="pointer-events-auto px-4 py-1 rounded-2xl galaxy-glass border border-white/10 shadow-neon-cyan">
          <p className="text-xs text-galaxy-muted">Total value</p>
          <p className="text-xl font-extrabold text-galaxy-cyan neon-number font-mono tabular-nums">
            ${animatedTotalValue.toFixed(2)}
          </p>
        </div>
      </div>
    </div>
  );
};

export default PortfolioTable;
