import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

const SIZES = {
  sm: 'max-w-md',
  md: 'max-w-xl',
  lg: 'max-w-3xl',
  xl: 'max-w-5xl',
  '2xl': 'max-w-7xl',
  full: 'max-w-full mx-4',
};

export default function Modal({ isOpen, onClose, title, subtitle, children, size = 'md', footer, icon }) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') onClose?.(); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [isOpen, onClose]);

  if (!isOpen) return null;
  const Icon = icon?.icon;

  // Rendered in <body> so the blur covers the whole screen (sidebar and top bar included).
  return createPortal(
    <div className="modal-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose?.(); }} role="dialog" aria-modal="true" aria-label={typeof title === 'string' ? title : undefined}>
      <div className={`modal-content ${SIZES[size] || SIZES.md} w-[calc(100vw-1rem)] sm:w-full fade-in flex flex-col max-h-[calc(100dvh-1.5rem)] !p-0 overflow-hidden !rounded-[20px] border border-slate-200/80 shadow-[0_30px_80px_-24px_rgba(11,22,51,.55)]`}>
        {/* Header */}
        <div className="relative z-10 flex shrink-0 items-center gap-3 border-b border-slate-100 bg-gradient-to-r from-[#f3f9f9] via-white to-white px-5 py-3">
          {Icon && (
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[11px] bg-[#0e8a85]/10 text-[#0e8a85] ring-1 ring-[#0e8a85]/15">
              <Icon className="h-[18px] w-[18px]" strokeWidth={2.1} />
            </span>
          )}
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-[15px] font-extrabold leading-tight tracking-tight text-[#13234f]">{title}</h2>
            {subtitle && <p className="truncate text-[11.5px] font-medium text-slate-400">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          {children}
        </div>

        {/* Footer */}
        {footer && (
          <div className="flex shrink-0 items-center justify-end gap-2.5 border-t border-slate-100 bg-[#f8fafc] px-5 py-3">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
