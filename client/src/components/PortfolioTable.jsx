import React, { useState, useEffect } from 'react';
import io from 'socket.io-client';
import { getCryptoIcon, getCryptoColor, getCryptoBgColor } from '../utils/cryptoIcons';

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
  const [socketRef, setSocketRef] = useState(null);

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
    setSocketRef(socket);

    socket.on('connect', () => {
      console.log('✅ Portfolio connected to price feed');
      // Request current prices on reconnect
      socket.emit('request:prices');
    });

    socket.on('disconnect', () => {
      console.log('❌ Portfolio disconnected from price feed');
    });

    // Get initial prices
    socket.on('prices:current', (priceData) => {
      const numericPrices = {};
      for (const [symbol, price] of Object.entries(priceData)) {
        numericPrices[symbol] = Number(price);
      }
      setPrices((prev) => ({ ...prev, ...numericPrices }));
    });

    // Subscribe to price updates
    socket.on('prices:update', (priceUpdate) => {
      setPrices((prev) => ({
        ...prev,
        [priceUpdate.symbol]: Number(priceUpdate.price),
      }));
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
    };
  }, [userId]);

  // Calculate total value when portfolio or prices change
  useEffect(() => {
    const total = portfolio.reduce((sum, holding) => {
      const currentPrice = prices[holding.symbol] || 0;
      const value = parseFloat(holding.quantity) * currentPrice;
      return sum + value;
    }, 0);
    setTotalValue(total);
  }, [portfolio, prices]);

  const fetchPortfolio = async () => {
    setLoading(true);
    try {
      const response = await fetch(
        `/api/portfolio/${userId}`
      );

      // Check content type
      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        console.error('Invalid response format for portfolio endpoint');
        setLoading(false);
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

  const calculateGainLoss = (holding) => {
    const currentPrice = prices[holding.symbol] || 0;
    const avgPrice = parseFloat(holding.avgPrice);
    const quantity = parseFloat(holding.quantity);

    const gainLoss = quantity * (currentPrice - avgPrice);
    const gainLossPercent = avgPrice !== 0 ? (gainLoss / (quantity * avgPrice)) * 100 : 0;

    return { gainLoss, gainLossPercent };
  };

  if (loading) {
    return (
      <div className="w-full bg-slate-800 rounded-lg p-6 border border-slate-700">
        <div className="flex items-center justify-center h-32">
          <div className="animate-spin">
            <div className="w-8 h-8 border-4 border-slate-600 border-t-blue-500 rounded-full"></div>
          </div>
        </div>
      </div>
    );
  }

  if (portfolio.length === 0) {
    return (
      <div className="w-full bg-slate-800 rounded-lg p-6 border border-slate-700">
        <h2 className="text-2xl font-bold text-white mb-4">Portfolio</h2>
        <div className="text-center py-8">
          <p className="text-gray-400 text-lg">No holdings yet</p>
          <p className="text-gray-500 text-sm mt-2">Start trading to build your portfolio</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full bg-slate-800 rounded-lg border border-slate-700 overflow-hidden">
      <div className="p-6 border-b border-slate-700">
        <h2 className="text-2xl font-bold text-white mb-2">Portfolio</h2>
        <div className="text-2xl font-bold text-blue-400">
          Total Value: ${totalValue.toFixed(2)}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-slate-700">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-300 uppercase tracking-wider">
                Symbol
              </th>
              <th className="px-6 py-3 text-right text-xs font-semibold text-gray-300 uppercase tracking-wider">
                Quantity
              </th>
              <th className="px-6 py-3 text-right text-xs font-semibold text-gray-300 uppercase tracking-wider">
                Avg Price
              </th>
              <th className="px-6 py-3 text-right text-xs font-semibold text-gray-300 uppercase tracking-wider">
                Current Price
              </th>
              <th className="px-6 py-3 text-right text-xs font-semibold text-gray-300 uppercase tracking-wider">
                Total Value
              </th>
              <th className="px-6 py-3 text-right text-xs font-semibold text-gray-300 uppercase tracking-wider">
                Gain/Loss
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-700">
            {portfolio.map((holding) => {
              const currentPrice = prices[holding.symbol] || 0;
              const avgPrice = parseFloat(holding.avgPrice);
              const quantity = parseFloat(holding.quantity);
              const totalValue = quantity * currentPrice;
              const { gainLoss, gainLossPercent } = calculateGainLoss(holding);
              const isPositive = gainLoss >= 0;

              return (
                <tr
                  key={holding.id}
                  className="hover:bg-slate-700/50 transition-colors"
                >
                  {/* Symbol */}
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className={`w-8 h-8 rounded-full ${getCryptoBgColor(holding.symbol)} flex items-center justify-center mr-3`}>
                        <div className={`${getCryptoColor(holding.symbol)}`}>
                          {getCryptoIcon(holding.symbol, 16)}
                        </div>
                      </div>
                      <span className="text-white font-semibold">
                        {holding.symbol}
                      </span>
                    </div>
                  </td>

                  {/* Quantity */}
                  <td className="px-6 py-4 text-right">
                    <span className="text-gray-300 font-mono">
                      {quantity.toFixed(8)}
                    </span>
                  </td>

                  {/* Avg Price */}
                  <td className="px-6 py-4 text-right">
                    <span className="text-gray-400 font-mono">
                      ${avgPrice.toFixed(2)}
                    </span>
                  </td>

                  {/* Current Price */}
                  <td className="px-6 py-4 text-right">
                    <span className="text-gray-300 font-mono font-semibold">
                      ${currentPrice.toFixed(2)}
                    </span>
                  </td>

                  {/* Total Value */}
                  <td className="px-6 py-4 text-right">
                    <span className="text-blue-400 font-mono font-semibold">
                      ${totalValue.toFixed(2)}
                    </span>
                  </td>

                  {/* Gain/Loss */}
                  <td className="px-6 py-4 text-right">
                    <div className="flex flex-col items-end">
                      <span
                        className={`font-mono font-semibold ${
                          isPositive
                            ? 'text-emerald-400'
                            : 'text-red-400'
                        }`}
                      >
                        {isPositive ? '+' : '-'}${Math.abs(gainLoss).toFixed(2)}
                      </span>
                      <span
                        className={`text-xs font-semibold ${
                          isPositive
                            ? 'text-emerald-400/70'
                            : 'text-red-400/70'
                        }`}
                      >
                        ({isPositive ? '+' : '-'}{Math.abs(gainLossPercent).toFixed(2)}%)
                      </span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Summary Row */}
      <div className="bg-slate-700/50 px-6 py-4 border-t border-slate-700">
        <div className="flex justify-between items-center">
          <span className="text-gray-400 font-semibold">
            Total Holdings: {portfolio.length}
          </span>
          <div className="text-right">
            <div className="text-sm text-gray-400 mb-1">Portfolio Value</div>
            <div className="text-2xl font-bold text-blue-400">
              ${totalValue.toFixed(2)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PortfolioTable;

