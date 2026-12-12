import React from 'react';

/** One header for every CRM list page: soft icon tile + title + subtitle on the left, actions on the right. */
export default function PageHeader({ icon: Icon, title, sub, children }) {
  return (
    <header className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <div className="mr-auto flex min-w-0 items-center gap-3">
        {Icon && <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#e6f6f4] text-[#0e8a85] ring-1 ring-[#c5ebe7]"><Icon className="h-[18px] w-[18px]" /></span>}
        <div className="min-w-0">
          <h1>{title}</h1>
          {sub && <p>{sub}</p>}
        </div>
      </div>
      {children}
    </header>
  );
}

const TONES = {
  teal: 'bg-[#e6f6f4] text-[#0e8a85]', sky: 'bg-sky-50 text-sky-600', amber: 'bg-amber-50 text-amber-600',
  violet: 'bg-violet-50 text-violet-600', emerald: 'bg-emerald-50 text-emerald-600', slate: 'bg-slate-100 text-slate-600', rose: 'bg-rose-50 text-rose-600',
};

/** Small metric card — same look wherever a page shows summary numbers. */
export function MetricCard({ icon: Icon, label, value, sub, tone = 'teal' }) {
  return (
    <div className="flex min-w-0 items-center gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-[0_1px_4px_rgba(19,35,79,.04)]">
      {Icon && <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${TONES[tone] || TONES.teal}`}><Icon className="h-4 w-4" /></span>}
      <div className="min-w-0 leading-tight">
        <p className="truncate text-[10.5px] font-bold uppercase tracking-wide text-slate-400">{label}</p>
        <p className="truncate text-[16px] font-extrabold text-[#13234f]">{value}</p>
        {sub && <p className="truncate text-[10.5px] font-medium text-slate-400" title={typeof sub === 'string' ? sub : undefined}>{sub}</p>}
      </div>
    </div>
  );
}
