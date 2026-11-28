import React, { useEffect, useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import Modal from './Modal';

/**
 * Right-side slide-in panel with the same API as <Modal>.
 * size="sm" keeps small confirm / credential dialogs centred (they are not forms).
 */
const WIDTHS = {
  md: 'crm-drawer-md',
  lg: 'crm-drawer-lg',
  xl: 'crm-drawer-xl',
  '2xl': 'crm-drawer-xl',
  full: 'crm-drawer-xl',
};

const CLOSE_MS = 200;

const SKIP_TYPES = new Set(['checkbox', 'radio', 'file', 'hidden', 'range', 'color', 'submit', 'button', 'date', 'time', 'datetime-local', 'month']);

const labelOf = (el) => {
  let text = el.closest('label')?.querySelector('.form-label, span')?.textContent;
  if (!text) {
    let p = el.parentElement;
    for (let i = 0; i < 3 && p && !text; i += 1, p = p.parentElement) {
      text = p.querySelector(':scope > .form-label, :scope > label, :scope > span')?.textContent;
    }
  }
  return (text || '').replace(/\*/g, '').replace(/\(.*?\)/g, '').trim();
};

// Gives every empty field a helpful placeholder and stops the browser's saved-data popup.
function polishFields(root) {
  if (!root) return;
  root.querySelectorAll('input, textarea').forEach((el) => {
    if (el.closest('.crm-select__control')) return;
    const type = (el.getAttribute('type') || 'text').toLowerCase();
    if (SKIP_TYPES.has(type)) return;
    if (!el.hasAttribute('autocomplete')) el.setAttribute('autocomplete', type === 'password' ? 'new-password' : 'nope');
    if (el.getAttribute('placeholder')) return;
    if (el.readOnly || el.disabled) return;
    if (type === 'email') { el.setAttribute('placeholder', 'name@example.com'); return; }
    const label = labelOf(el);
    if (!label || label.length > 40) return;
    const word = /^[A-Z][a-z]/.test(label) ? label.charAt(0).toLowerCase() + label.slice(1) : label;
    el.setAttribute('placeholder', `Enter ${word}`);
  });
}


export default function Drawer(props) {
  const { isOpen, onClose, title, subtitle, children, size = 'md', footer, icon } = props;
  const [mounted, setMounted] = useState(isOpen);
  const [closing, setClosing] = useState(false);
  const timer = useRef(null);
  const bodyRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      clearTimeout(timer.current);
      setClosing(false);
      setMounted(true);
    } else if (mounted) {
      setClosing(true);
      timer.current = setTimeout(() => { setMounted(false); setClosing(false); }, CLOSE_MS);
    }
    return () => clearTimeout(timer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  useEffect(() => {
    if (!mounted) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') onClose?.(); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [mounted, onClose]);

  useEffect(() => {
    if (!mounted || !bodyRef.current) return undefined;
    const root = bodyRef.current;
    polishFields(root);
    const mo = new MutationObserver(() => polishFields(root));
    mo.observe(root, { childList: true, subtree: true });
    return () => mo.disconnect();
  }, [mounted]);

  if (size === 'sm') return <Modal {...props} />;
  if (!mounted) return null;
  const Icon = icon?.icon;

  return createPortal(
    <div
      className={`crm-drawer-overlay ${closing ? 'is-closing' : ''}`}
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose?.(); }}
      role="dialog"
      aria-modal="true"
      aria-label={typeof title === 'string' ? title : undefined}
    >
      <aside className={`crm-drawer modal-content ${WIDTHS[size] || WIDTHS.md} ${closing ? 'is-closing' : ''}`}>
        <header className="relative z-10 flex shrink-0 items-center gap-3 border-b border-slate-100 bg-gradient-to-r from-[#eef8f7] via-white to-white px-5 py-3.5">
          {Icon && (
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#0e8a85]/10 text-[#0e8a85] ring-1 ring-[#0e8a85]/15">
              <Icon className="h-5 w-5" strokeWidth={2.1} />
            </span>
          )}
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-[16px] font-extrabold leading-tight tracking-tight text-[#13234f]">{title}</h2>
            {subtitle && <p className="truncate text-[12px] font-medium text-slate-400">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:border-[#173567] hover:bg-[#173567] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div ref={bodyRef} className="crm-drawer-body min-h-0 flex-1 overflow-y-auto bg-[#f8fafc] px-5 py-4">
          {children}
        </div>

        {footer && (
          <footer className="flex shrink-0 items-center justify-end gap-2.5 border-t border-slate-200 bg-white px-5 py-3">
            {footer}
          </footer>
        )}
      </aside>
    </div>,
    document.body,
  );
}
