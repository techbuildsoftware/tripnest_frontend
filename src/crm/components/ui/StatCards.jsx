import React from 'react';
import StatTile from './StatTile';

// Status → accent colour. Used for the icon tint and the share bar.
const TONES = {
  Total: '#0e8a85', All: '#0e8a85',
  New: '#0ea5e9', Working: '#f59e0b', Quoted: '#8b5cf6', Confirmed: '#10b981', Lost: '#ef4444',
  Draft: '#94a3b8', Sent: '#0ea5e9', 'Follow-up': '#a855f7', Revised: '#f59e0b', Accepted: '#14b8a6', Cancelled: '#ef4444',
  Upcoming: '#0ea5e9', Traveling: '#8b5cf6', Completed: '#10b981', Today: '#f59e0b',
  Pending: '#f59e0b', Assigned: '#0ea5e9', 'On the Way': '#8b5cf6', 'Picked Up': '#14b8a6',
};
const FALLBACK = ['#0e8a85', '#0ea5e9', '#8b5cf6', '#f59e0b', '#10b981', '#ef4444', '#14b8a6', '#64748b'];

/**
 * Compact, clickable KPI cards.
 * cards: [{ label, count, icon, hint?, tone? }]  ·  active: label of the selected card
 */
export default function StatCards({ cards, active, onSelect, cols = 'grid-cols-2 md:grid-cols-4 xl:grid-cols-6', className = '' }) {
  const totalCard = cards.find((c) => c.label === 'Total');
  const total = Number(totalCard?.count ?? Math.max(1, ...cards.map((c) => Number(c.count) || 0))) || 0;
  return (
    <div className={`grid gap-3 ${cols} ${className}`}>
      {cards.map((card, i) => {
        const { label, count, icon: Icon, hint } = card;
        const tone = card.tone || TONES[label] || FALLBACK[i % FALLBACK.length];
        const isActive = active === label;
        const share = total ? Math.min(100, Math.round(((Number(count) || 0) / total) * 100)) : 0;
        return (
          <StatTile
            key={label}
            label={label}
            value={count}
            sub={hint || `${share}% of total`}
            icon={Icon}
            tone={tone}
            title={hint || label}
            active={isActive}
            onClick={() => onSelect?.(card)}
            className="sc-in w-full"
          />
        );
      })}
      <style>{`
        @keyframes sc-rise { from { opacity: 0; transform: translateY(10px) } to { opacity: 1; transform: none } }
        .sc-in { animation: sc-rise .45s cubic-bezier(.2,.7,.2,1) both }
        @media (prefers-reduced-motion: reduce) { .sc-in { animation: none } }
      `}</style>
    </div>
  );
}
