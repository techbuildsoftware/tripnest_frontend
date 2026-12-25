import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';

/** A status pill that opens a small coloured menu, used instead of a plain dropdown. */
export default function StatusMenu({ value, options, onChange, label = 'Status', disabled = false }) {
  const [at, setAt] = useState(null);
  useEffect(() => {
    if (!at) return undefined;
    const close = (event) => { if (event.type !== 'keydown' || event.key === 'Escape') setAt(null); };
    window.addEventListener('keydown', close); window.addEventListener('resize', close); window.addEventListener('scroll', close, true);
    return () => { window.removeEventListener('keydown', close); window.removeEventListener('resize', close); window.removeEventListener('scroll', close, true); };
  }, [at]);
  const current = options.find((option) => option.value === value) || { value, color: '#64748b' };
  const toggle = (event) => {
    event.stopPropagation();
    if (at) return setAt(null);
    const box = event.currentTarget.getBoundingClientRect();
    const width = 176;
    const height = options.length * 34 + 36;
    const left = Math.max(8, Math.min(box.left, window.innerWidth - width - 8));
    return setAt(window.innerHeight - box.bottom > height ? { left, width, top: box.bottom + 4 } : { left, width, bottom: window.innerHeight - box.top + 4 });
  };
  return (
    <>
      <button type="button" onClick={toggle} disabled={disabled} aria-haspopup="menu" aria-expanded={!!at} aria-label={`${label}: ${value}`} className="inline-flex h-6 w-[94px] items-center gap-1 rounded-full border pl-1.5 pr-1 !text-[10.5px] font-extrabold transition hover:shadow-sm disabled:opacity-60" style={{ color: current.text || current.color, borderColor: `${current.color}55`, background: `${current.color}14` }}>
        <i className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: current.color }} />
        <span className="flex-1 text-left">{value}</span>
        <ChevronDown className={`h-3 w-3 shrink-0 transition-transform ${at ? 'rotate-180' : ''}`} />
      </button>
      {at && createPortal(
        <div onClick={(event) => event.stopPropagation()}>
          <div className="fixed inset-0 z-[210]" onClick={() => setAt(null)} />
          <div role="menu" aria-label={label} className="fixed z-[211] rounded-xl border border-slate-200 bg-white p-1 shadow-[0_18px_40px_-12px_rgba(19,35,79,.35)]" style={at}>
            <div className="px-2 py-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">{label}</div>
            {options.map((option) => {
              const selected = option.value === value;
              const Icon = option.icon;
              return (
                <button key={option.value} type="button" role="menuitemradio" aria-checked={selected} onClick={() => { setAt(null); if (!selected) onChange(option.value); }} className={`flex h-[34px] w-full items-center gap-2 rounded-lg px-1.5 text-left text-[12px] font-bold ${selected ? 'bg-slate-100 text-[#13234f]' : 'text-slate-600 hover:bg-slate-50'}`}>
                  <span className="grid h-6 w-6 place-items-center rounded-md" style={{ color: option.color, background: `${option.color}1a` }}><Icon className="h-3.5 w-3.5" /></span>
                  <span className="flex-1">{option.value}</span>
                  {selected && <Check className="h-3.5 w-3.5 text-[#0e8a85]" />}
                </button>
              );
            })}
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
