import React, { useEffect, useId, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';

const OPENED = 'crm-expand-open';

/**
 * Long text kept on one line. The arrow opens it downwards inside the same
 * column, so the complete text (or list) shows right where it belongs.
 * Only one is open at a time. width="fill" uses whatever room the column has.
 */
export default function ExpandText({ items, text, title = 'Full details', width = 220, className = '' }) {
  const list = (items || [text]).filter(Boolean).map(String);
  const line = list.join(' • ');
  const id = useId();
  const [openWidth, setOpenWidth] = useState(0);
  const [cut, setCut] = useState(false);
  const textRef = useRef(null);
  const rootRef = useRef(null);
  const fill = width === 'fill';
  const open = openWidth > 0;

  useEffect(() => {
    const node = textRef.current;
    if (!node || open) return undefined;
    const measure = () => setCut(node.scrollWidth > node.clientWidth + 1);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [line, width, open]);

  useEffect(() => {
    if (!open) return undefined;
    const other = (event) => { if (event.detail !== id) setOpenWidth(0); };
    const key = (event) => { if (event.key === 'Escape') setOpenWidth(0); };
    const resized = () => setOpenWidth(0);
    window.addEventListener(OPENED, other); window.addEventListener('keydown', key); window.addEventListener('resize', resized);
    return () => { window.removeEventListener(OPENED, other); window.removeEventListener('keydown', key); window.removeEventListener('resize', resized); };
  }, [open, id]);

  if (!list.length) return <span className="text-slate-300">—</span>;
  const toggle = (event) => {
    event.stopPropagation();
    if (open) return setOpenWidth(0);
    window.dispatchEvent(new CustomEvent(OPENED, { detail: id }));
    // keep the width it has now, so opening never moves the columns
    return setOpenWidth(Math.ceil(rootRef.current.getBoundingClientRect().width));
  };

  return (
    <span ref={rootRef} className={`flex gap-1.5 ${open ? 'items-start py-0.5' : 'items-center'} ${fill ? 'w-full min-w-0' : ''}`} style={open ? { width: openWidth } : undefined}>
      {open ? (
        <span className={`tn-wrap block max-h-[190px] min-w-0 flex-1 overflow-y-auto break-words ${className}`}>
          {list.map((item, index) => (
            <span key={index} className={`flex gap-1 leading-snug ${index ? 'mt-0.5 border-t border-slate-100 pt-0.5' : ''}`}>
              {list.length > 1 && <i className="not-italic font-extrabold text-[#0e8a85]">{index + 1}.</i>}
              <span className="min-w-0">{item}</span>
            </span>
          ))}
        </span>
      ) : (
        <span ref={textRef} className={`block overflow-hidden text-ellipsis whitespace-nowrap ${fill ? 'min-w-0' : ''} ${className}`} style={{ maxWidth: fill ? '100%' : width }} title={line}>{line}</span>
      )}
      {(open || cut || list.length > 1) && <button type="button" onClick={toggle} aria-expanded={open} aria-label={`${open ? 'Hide' : 'Show'} ${title.toLowerCase()}`} className={`grid h-5 w-5 shrink-0 place-items-center rounded-md ring-1 ${open ? 'bg-[#0e8a85] text-white ring-[#0e8a85]' : 'bg-teal-50 text-[#0e8a85] ring-teal-100 hover:bg-[#0e8a85] hover:text-white'}`}><ChevronDown className={`h-3 w-3 transition-transform ${open ? 'rotate-180' : ''}`} /></button>}
    </span>
  );
}
