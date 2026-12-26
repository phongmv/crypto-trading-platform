import React, { useMemo, useState } from 'react';
import SmartSignalCard from './SmartSignalCard';
import PortfolioHealthCard from './PortfolioHealthCard';
import GalaxyCard from './GalaxyCard';

/** Pill button used for the tabs and the language switch. */
function TabButton({ active, onClick, children }) {
  return (
    <button
      onClick={onClick}
      className={`px-4 py-2 text-sm font-semibold rounded-xl border transition-all ${
        active
          ? 'bg-gradient-to-r from-galaxy-cyan/15 to-galaxy-magenta/10 border-white/15 text-white shadow-neon-cyan'
          : 'bg-transparent border-white/10 text-galaxy-muted hover:bg-white/5'
      }`}
      type="button"
    >
      {children}
    </button>
  );
}

/** AI section: Smart Signal and Portfolio Health tabs with an EN/VI switch. */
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
  const [lang, setLang] = useState(() => (localStorage.getItem('aiInsightsLang') === 'vi' ? 'vi' : 'en'));

  /** Switch language and remember the choice in localStorage. */
  const toggleLang = () => {
    const next = lang === 'vi' ? 'en' : 'vi';
    setLang(next);
    localStorage.setItem('aiInsightsLang', next);
  };

  return (
    <GalaxyCard className="overflow-hidden">
      {/* Tabs header */}
      <div className="px-4 sm:px-6 py-4 border-b border-white/10 flex items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-white neon-title">AI Insights</h3>
          <p className="text-xs text-galaxy-muted mt-1">Signals and portfolio risk checks</p>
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
          <TabButton active={lang === 'vi'} onClick={toggleLang}>
            {lang === 'vi' ? '🇬🇧 English' : '🇻🇳 Tiếng Việt'}
          </TabButton>
        </div>
      </div>

      {/* Active tab content */}
      <div className="p-4 sm:p-6">
        {activeTab === 'signal' && <SmartSignalCard lang={lang} />}
        {activeTab === 'health' && <PortfolioHealthCard userId={userId} lang={lang} />}
      </div>
    </GalaxyCard>
  );
}
