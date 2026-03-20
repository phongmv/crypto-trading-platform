import React, { useMemo, useState } from 'react';
import SmartSignalCard from './SmartSignalCard';
import PortfolioHealthCard from './PortfolioHealthCard';

function TabButton({ active, onClick, children }) {
  return (
    <button
      onClick={onClick}
      className={`px-4 py-2 text-sm font-semibold rounded-lg border transition-colors ${
        active
          ? 'bg-slate-700 border-slate-500 text-white'
          : 'bg-slate-800 border-slate-700 text-gray-300 hover:bg-slate-700/50'
      }`}
      type="button"
    >
      {children}
    </button>
  );
}

export default function AIInsightsTabs({ userId, defaultTab = 'signal' }) {
  const tabs = useMemo(
    () => [
      { id: 'signal', label: '🧠 Smart Signal' },
      { id: 'health', label: '💚 Portfolio Health' },
    ],
    []
  );

  const initial = tabs.some((t) => t.id === defaultTab) ? defaultTab : tabs[0].id;
  const [activeTab, setActiveTab] = useState(initial);

  return (
    <div className="bg-slate-800 rounded-lg border border-slate-700 shadow-lg overflow-hidden">
      {/* Tabs header */}
      <div className="px-4 sm:px-6 py-4 border-b border-slate-700 flex items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-white">AI Insights</h3>
          <p className="text-xs text-gray-400 mt-1">Signals and portfolio risk checks</p>
        </div>

        <div className="flex items-center gap-2 flex-wrap justify-end">
          {tabs.map((tab) => (
            <TabButton
              key={tab.id}
              active={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </TabButton>
          ))}
        </div>
      </div>

      {/* Active tab content */}
      <div className="p-4 sm:p-6">
        {activeTab === 'signal' && <SmartSignalCard />}
        {activeTab === 'health' && <PortfolioHealthCard userId={userId} />}
      </div>
    </div>
  );
}

