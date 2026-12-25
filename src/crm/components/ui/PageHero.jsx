import React from 'react';
import heroImg from '../../assets/thailand_phiphi.jpg';

/** Banner and summary cards shared by the list pages, so every header looks the same. */
export default function PageHero({ icon: Icon, title, subtitle, children }) {
  return (
    <div className="page-hero flex flex-wrap items-center gap-3 rounded-2xl bg-cover bg-center px-4 py-3 shadow-[0_16px_32px_-20px_rgba(19,35,79,.7)]" style={{ backgroundImage: `linear-gradient(100deg, rgba(15,28,66,.96) 0%, rgba(19,35,79,.88) 45%, rgba(14,138,133,.72) 100%), url(${heroImg})` }}>
      <style>{`
        #main-scroll .page-hero h1 { color: #fff !important; font-size: 20px !important }
        #main-scroll .page-hero h1 + p { color: rgba(255,255,255,.88) !important }
      `}</style>
      <div className="mr-auto flex items-center gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/15 text-white ring-1 ring-white/25"><Icon className="h-5 w-5" /></span>
        <div><h1>{title}</h1><p>{subtitle}</p></div>
      </div>
      {children}
    </div>
  );
}

export const heroButton = 'inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-3 text-xs font-bold text-white hover:bg-white/20 disabled:opacity-60';
export const heroPrimary = 'inline-flex h-9 items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#f9a83c] to-[#ef6c0c] px-4 text-xs font-extrabold text-white shadow-lg hover:brightness-110';

export const CARD_COLORS = { navy: ['#3157a8', '#13234f'], sky: ['#45b6ee', '#1d7fc0'], amber: ['#f9a83c', '#e8740c'], violet: ['#9b7bf0', '#6a47c9'], teal: ['#19b3a6', '#0b7773'], green: ['#34c77b', '#128a4c'], rose: ['#f47c8f', '#d63f5c'], slate: ['#94a3b8', '#56657d'] };

export function StatCard({ label, value, note, icon: Icon, tone = 'navy', active = false, share, onClick }) {
  const [light, dark] = CARD_COLORS[tone];
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag {...(onClick ? { type: 'button', onClick, 'aria-pressed': active } : {})} className={`relative flex min-w-0 items-center gap-2 overflow-hidden rounded-xl border px-2 py-1 text-left shadow-[0_8px_20px_-16px_rgba(19,35,79,.4)] ${onClick ? 'transition hover:brightness-[1.03]' : ''}`} style={active ? { background: `linear-gradient(135deg, ${light}, ${dark})`, borderColor: dark } : { background: `linear-gradient(135deg, #fff 45%, ${light}22)`, borderColor: '#e2e8f0' }}>
      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-white" style={{ background: active ? 'rgba(255,255,255,.22)' : `linear-gradient(135deg, ${light}, ${dark})` }}><Icon className="h-3.5 w-3.5" /></span>
      <span className="min-w-0 flex-1 leading-tight">
        <span className={`block truncate text-[10px] font-bold uppercase tracking-wide ${active ? 'text-white/85' : 'text-slate-500'}`}>{label}</span>
        {/* value and note share a line to keep the card short */}
        <span className="flex min-w-0 items-baseline gap-1.5">
          <span className={`max-w-full shrink-0 truncate text-[15px] font-extrabold ${active ? 'text-white' : 'text-[#13234f]'}`}>{value}</span>
          {note && <span title={typeof note === 'string' ? note : undefined} className={`min-w-0 truncate text-[10px] font-semibold ${active ? 'text-white/80' : 'text-slate-400'}`}>{note}</span>}
        </span>
      </span>
      {share !== undefined && <span className="absolute bottom-0 left-0 h-[3px]" style={{ width: `${share}%`, background: active ? 'rgba(255,255,255,.7)' : dark }} />}
    </Tag>
  );
}
