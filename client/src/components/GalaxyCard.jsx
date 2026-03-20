import React from 'react';

/**
 * GalaxyCard
 * Reusable glassmorphism card shell with optional warp-in animation.
 */
export default function GalaxyCard({ className = '', children }) {
  return (
    <div className={`galaxy-glass galaxy-warp rounded-2xl border border-white/10 shadow-glass ${className}`}>
      {children}
    </div>
  );
}

