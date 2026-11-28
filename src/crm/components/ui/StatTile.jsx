import React from 'react';
import MiniBars from './MiniBars';

// One shared KPI card used on every page: pastel tinted card, light icon tile on the
// left, small caps label, value, helper line and a few decorative bars on the right.
const NAMED = {
  indigo: '#6366f1', violet: '#8b5cf6', purple: '#8b5cf6', emerald: '#10b981', green: '#16a34a',
  amber: '#f59e0b', orange: '#f97316', rose: '#f43f5e', red: '#ef4444', blue: '#0ea5e9',
  sky: '#0ea5e9', teal: '#0e8a85', slate: '#64748b', pink: '#ec4899', fuchsia: '#d946ef',
};

// Accepts a hex colour, or a Tailwind class string such as "from-indigo-500 to-violet-600".
export function toneOf(input, fallback = '#0e8a85') {
  if (!input) return fallback;
  if (String(input).startsWith('#')) return input;
  const hit = String(input).match(/(indigo|violet|purple|emerald|green|amber|orange|rose|red|blue|sky|teal|slate|pink|fuchsia)/);
  return hit ? NAMED[hit[1]] : fallback;
}

export default function StatTile({ label, value, sub, icon: Icon, tone, onClick, active, title, className = '', bars = true, compact = false }) {
  const c = toneOf(tone);
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      title={title}
      aria-pressed={onClick ? !!active : undefined}
      style={{ background: `${c}12`, borderColor: active ? c : `${c}3a`, boxShadow: active ? `0 0 0 3px ${c}26` : undefined }}
      className={`group relative flex min-w-0 items-center overflow-hidden rounded-xl border text-left transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md ${compact ? 'h-[58px] px-2.5' : 'h-[62px] px-3'} ${className}`}
    >
      <div className="relative z-10 flex min-w-0 items-center gap-2.5">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg transition-transform duration-300 group-hover:scale-105" style={{ background: `${c}26`, color: c }}>
          {Icon && <Icon className="h-4 w-4" strokeWidth={2.2} />}
        </span>
        <div className="min-w-0 leading-tight">
          <div className="truncate text-[9.5px] font-bold uppercase tracking-wide text-slate-500">{label}</div>
          <div className="truncate text-[15px] font-extrabold text-slate-800 sm:text-base">{value}</div>
          {sub ? <div className="truncate text-[10px] text-slate-400" title={typeof sub === 'string' ? sub : undefined}>{sub}</div> : null}
        </div>
      </div>
      {bars && <MiniBars value={value} color={c} className="" show="hidden 2xl:flex" />}
    </Tag>
  );
}
