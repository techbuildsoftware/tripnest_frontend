import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  X, Copy, Check, Edit, ArrowRight, CalendarClock, CalendarCheck, MapPin, Users, User, Mail, Phone, MessageCircle,
  FileText, Moon, Briefcase, ArrowUpRight, Route, StickyNote, Tag, Headset,
} from 'lucide-react';
import { formatDate, formatDateTime, todayIsoInTimeZone } from '../../lib/date';
import LeadPanel from './LeadPanel';
import heroImg from '../../assets/thailand_phiphi.jpg';
import phuketImg from '../../assets/thailand_phuket.jpg';
import krabiImg from '../../assets/thailand_krabi.jpg';
import bangkokImg from '../../assets/thailand_bangkok.jpg';
import chiangmaiImg from '../../assets/thailand_chiangmai.jpg';
import samuiImg from '../../assets/thailand_kohsamui.jpg';

const destImage = (name = '') => {
  const n = String(name).toLowerCase();
  if (n.includes('phuket')) return phuketImg;
  if (n.includes('krabi')) return krabiImg;
  if (n.includes('bangkok') || n.includes('pattaya')) return bangkokImg;
  if (n.includes('chiang')) return chiangmaiImg;
  if (n.includes('samui')) return samuiImg;
  return heroImg;
};

const PRIORITY_CHIP = {
  Urgent: 'bg-rose-50 text-rose-700 ring-rose-200',
  High: 'bg-orange-50 text-orange-700 ring-orange-200',
  Medium: 'bg-amber-50 text-amber-700 ring-amber-200',
  Normal: 'bg-slate-100 text-slate-600 ring-slate-200',
  Cold: 'bg-sky-50 text-sky-700 ring-sky-200',
};
const STAGES = ['New', 'Working', 'Quoted', 'Confirmed'];

const nightsBetween = (a, b) => {
  const da = new Date(`${String(a || '').slice(0, 10)}T00:00:00`);
  const db = new Date(`${String(b || '').slice(0, 10)}T00:00:00`);
  const n = Math.round((db - da) / 86400000);
  return Number.isFinite(n) && n > 0 ? n : null;
};

/** label / value row used in every card so the whole drawer reads the same way */
function Row({ icon: Icon, label, children, strong }) {
  return (
    <div className="flex items-center gap-3 py-2">
      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-500"><Icon className="h-3.5 w-3.5" /></span>
      <span className="w-24 shrink-0 text-[11.5px] font-semibold text-slate-500">{label}</span>
      <span className={`min-w-0 flex-1 truncate text-[13px] ${strong ? 'font-extrabold' : 'font-semibold'} text-[#13234f]`}>{children || <span className="font-medium text-slate-300">—</span>}</span>
    </div>
  );
}

/** compact label/value tile used in 2-column grids */
function Tile({ icon: Icon, label, tone = 'bg-slate-100 text-slate-500', children }) {
  return (
    <div className="flex min-w-0 items-center gap-2.5 rounded-lg bg-slate-50 px-2.5 py-2">
      <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-md ${tone}`}><Icon className="h-3.5 w-3.5" /></span>
      <div className="min-w-0 leading-tight"><p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">{label}</p><p className="truncate text-[12.5px] font-bold text-[#13234f]" title={typeof children === 'string' ? children : undefined}>{children || <span className="font-medium text-slate-300">—</span>}</p></div>
    </div>
  );
}

function Block({ icon: Icon, title, right, children }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white">
      <header className="flex items-center justify-between gap-2 rounded-t-xl border-b border-slate-100 bg-gradient-to-r from-[#e6f6f4] to-white px-3.5 py-2">
        <h3 className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.12em] text-slate-500"><Icon className="h-3.5 w-3.5 text-[#0e8a85]" />{title}</h3>
        {right}
      </header>
      <div className="px-3.5 py-0.5">{children}</div>
    </section>
  );
}

/** Progress stepper: done = tick, current = filled, upcoming = hollow */
function Stepper({ stageIdx }) {
  return (
    <ol className="flex items-start">
      {STAGES.map((st, i) => {
        const done = i < stageIdx; const current = i === stageIdx;
        return (
          <li key={st} className="relative flex flex-1 flex-col items-center">
            {i > 0 && <span className={`absolute right-1/2 top-3 h-0.5 w-full ${i <= stageIdx ? 'bg-[#0e8a85]' : 'bg-slate-200'}`} />}
            <span className={`relative z-10 grid h-6 w-6 place-items-center rounded-full text-[10px] font-extrabold ring-4 ring-white ${done ? 'bg-[#0e8a85] text-white' : current ? 'border-2 border-[#0e8a85] bg-white text-[#0b6f6b] ring-[#0e8a85]/15' : 'border-2 border-slate-200 bg-white text-slate-400'}`}>{done ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : i + 1}</span>
            <span className={`mt-1 text-[11px] font-bold ${current ? 'text-[#13234f]' : done ? 'text-[#0e8a85]' : 'text-slate-400'}`}>{st}</span>
          </li>
        );
      })}
    </ol>
  );
}

export default function QueryDetailModal({ query: q, onClose, onEdit, onQuote, onChanged }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [onClose]);

  if (!q) return null;

  const copyId = async () => {
    try { await navigator.clipboard.writeText(q.id); setCopied(true); setTimeout(() => setCopied(false), 1400); } catch { /* clipboard unavailable */ }
  };

  const adults = Number(q.adults || 0);
  const children = Number(q.children || 0);
  const infants = Number(q.infants || 0);
  const pax = adults + children;
  const nights = nightsBetween(q.travelDate, q.endDate);
  const segs = q.travelSegments || [];
  const stageIdx = STAGES.indexOf(q.status);
  const lost = q.status === 'Lost';
  const fuDate = String(q.followUpDate || '').slice(0, 10);
  const today = todayIsoInTimeZone();
  const closed = q.status === 'Confirmed' || lost;
  const fuState = !fuDate || closed ? 'none' : fuDate < today ? 'overdue' : fuDate === today ? 'today' : 'scheduled';
  const FU = {
    overdue: ['border-rose-200 bg-rose-50 text-rose-700', 'Overdue'],
    today: ['border-amber-200 bg-amber-50 text-amber-700', 'Due today'],
    scheduled: ['border-slate-200 bg-slate-50 text-slate-600', 'Scheduled'],
    none: ['border-slate-200 bg-slate-50 text-slate-500', fuDate ? '' : 'Not set'],
  }[fuState];
  const phones = [q.mobileNumber, q.landlineNumber].filter(Boolean).join(' · ');
  const summary = q.queryTitle || q.otherInformation;
  const destParts = String(q.destination || '').split(',').map((d) => d.trim()).filter(Boolean);
  const segName = (seg, i) => seg.arrivalDestination || seg.destination || seg.city || seg.toDestination || seg.name || destParts[i] || destParts[0] || '—';

  const initials = String(q.agentName || q.contactPerson || '?').split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  const waNumber = String(q.mobileNumber || '').replace(/[^\d]/g, '');

  return createPortal(
    <div className="as-drawer qdm-overlay fixed inset-0 z-[300] flex justify-end bg-[#0b1633]/35 backdrop-blur-[3px]" onClick={onClose} role="dialog" aria-modal="true" aria-label="Query details">
      <style>{`
        @keyframes qdm-fade { from { opacity: 0 } to { opacity: 1 } }
        .qdm-overlay { animation: qdm-fade .2s ease-out both }
        @media (prefers-reduced-motion: reduce) { .qdm-overlay { animation: none } }
      `}</style>

      <aside className="flex flex-col bg-[#f6f8fb]" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <header className="shrink-0 bg-cover bg-center px-5 pb-3 pt-3.5" style={{ backgroundImage: `linear-gradient(100deg, rgba(15,28,66,.97) 0%, rgba(19,35,79,.9) 50%, rgba(14,138,133,.82) 100%), url(${destImage(q.destination)})` }}>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-teal-200"><FileText className="h-3 w-3" /> Query</p>
              <div className="mt-1 flex items-center gap-1.5">
                <h2 className="font-mono text-[20px] font-extrabold leading-none tracking-tight !text-white">{q.id}</h2>
                <button type="button" onClick={copyId} title="Copy query ID" className="grid h-6 w-6 place-items-center rounded-md text-white/70 transition hover:bg-white/15 hover:text-white">
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>
            <button type="button" onClick={onClose} aria-label="Close" className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/25"><X className="h-4 w-4" /></button>
          </div>
          <p className="mt-2 line-clamp-2 text-[14px] font-bold !text-white">{summary || 'Travel enquiry'}</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-white/75">
            <span>Created {formatDateTime(q.createdAt || q.queryDate)}</span>
            <span className="text-slate-300">•</span>
            <span className={`font-bold ${q.priority === 'Urgent' || q.priority === 'High' ? 'text-rose-300' : 'text-white'}`}>{q.priority || 'Normal'} priority</span>
            <span className="text-slate-300">•</span>
            <span className="font-semibold text-white">{q.clientType === 'B2C' ? 'Direct client' : 'Agent'}</span>
          </div>

          <div className="mt-3 rounded-xl bg-white/95 px-2 py-2 shadow-sm">
            {lost ? (
              <span className="inline-block rounded-full bg-rose-50 px-3 py-1 text-[11px] font-bold text-rose-600 ring-1 ring-rose-200">This enquiry was marked as Lost</span>
            ) : <Stepper stageIdx={stageIdx} />}
          </div>
        </header>

        {/* Body */}
        <div className="custom-scrollbar min-h-0 flex-1 space-y-2.5 overflow-y-auto p-3.5">
          {/* follow-up callout */}
          <div className={`flex items-center gap-3 rounded-xl border px-4 py-2.5 ${FU[0]}`}>
            <CalendarCheck className="h-4 w-4 shrink-0" />
            <div className="min-w-0 flex-1"><p className="text-[10px] font-bold uppercase tracking-wider opacity-70">Next follow-up</p><p className="text-[13px] font-extrabold">{fuDate ? formatDate(q.followUpDate) : 'Not scheduled'}</p></div>
            {FU[1] && <span className="rounded-full bg-white/70 px-2.5 py-0.5 text-[11px] font-extrabold">{FU[1]}</span>}
          </div>

          <LeadPanel query={q} onChanged={onChanged} />

          <Block icon={Tag} title="Trip at a glance" right={nights ? <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600"><Moon className="h-3 w-3" />{nights}N / {nights + 1}D</span> : null}>
            <div className="grid grid-cols-2 gap-2 py-2">
              <Tile icon={MapPin} label="Destination" tone="bg-sky-100 text-sky-600">{q.destination}</Tile>
              <Tile icon={CalendarClock} label="Travel dates" tone="bg-amber-100 text-amber-600">{q.travelDate ? `${formatDate(q.travelDate)}${q.endDate ? ` → ${formatDate(q.endDate)}` : ''}` : ''}</Tile>
              <Tile icon={Users} label="Travellers" tone="bg-violet-100 text-violet-600">{`${pax} pax · ${adults}A ${children}C ${infants}I`}</Tile>
              <Tile icon={Briefcase} label="Service" tone="bg-emerald-100 text-emerald-600">{q.serviceType}</Tile>
              <Tile icon={Tag} label="Hotel / meals">{[q.hotelCategory, q.mealPlan].filter(Boolean).join(' · ')}</Tile>
              <Tile icon={Tag} label="Budget / rooms">{[q.budget ? `${q.currency || 'THB'} ${Number(q.budget).toLocaleString()}` : '', q.rooms ? `${q.rooms} room(s)` : ''].filter(Boolean).join(' · ')}</Tile>
            </div>
          </Block>

          <Block icon={Route} title="Route" right={segs.length ? <span className="text-[11px] font-semibold text-slate-400">{segs.length} leg{segs.length === 1 ? '' : 's'}</span> : null}>
            {segs.length ? (
              <ol className="py-1">
                {segs.map((seg, i) => {
                  const n = nightsBetween(seg.fromDate, seg.toDate);
                  const last = i === segs.length - 1;
                  const name = segName(seg, i);
                  return (
                    <li key={i} className="relative flex gap-3 pb-3 last:pb-1">
                      {!last && <span className="absolute left-[11px] top-6 bottom-0 w-px bg-slate-200" />}
                      <span className="relative z-10 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#e6f6f4] text-[10px] font-extrabold text-[#0b6f6b] ring-1 ring-[#bfe6e2]">{i + 1}</span>
                      <div className="flex min-w-0 flex-1 items-center gap-2.5">
                        <img src={destImage(name)} alt="" className="h-10 w-10 shrink-0 rounded-lg object-cover" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 truncate text-[13px] font-extrabold text-[#13234f]">
                            {seg.departureDestination && seg.departureDestination !== name ? <>{seg.departureDestination}<ArrowRight className="h-3 w-3 shrink-0 text-slate-400" /></> : null}
                            {name}
                          </div>
                          <div className="text-[11px] font-medium text-slate-400">{formatDate(seg.fromDate)} → {formatDate(seg.toDate)}</div>
                        </div>
                        {n && <span className="shrink-0 rounded-md bg-slate-100 px-2 py-1 text-[11px] font-extrabold text-slate-600">{n} night{n === 1 ? '' : 's'}</span>}
                      </div>
                    </li>
                  );
                })}
              </ol>
            ) : <p className="py-3 text-center text-[12px] italic text-slate-400">No destination schedule available.</p>}
          </Block>

          <Block icon={User} title="Client">
            <div className="flex items-center gap-3 py-2">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-slate-200 bg-slate-50 text-[12px] font-extrabold text-slate-600">{initials}</span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[14px] font-extrabold text-[#13234f]">{q.agentName || q.contactPerson || '—'}</div>
                <div className="truncate text-[11.5px] font-medium text-slate-400">{q.contactPerson && q.agentName ? `Contact: ${q.contactPerson}` : q.clientType === 'B2C' ? 'Direct client' : 'Agent'}</div>
              </div>
              <div className="flex shrink-0 gap-1.5">
                {q.mobileNumber && <a href={`tel:${q.mobileNumber}`} title="Call" className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-[#0e8a85] hover:text-[#0e8a85]"><Phone className="h-3.5 w-3.5" /></a>}
                {waNumber && <a href={`https://wa.me/${waNumber}`} target="_blank" rel="noreferrer" title="WhatsApp" className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-emerald-500 hover:text-emerald-600"><MessageCircle className="h-3.5 w-3.5" /></a>}
                {q.contactEmail && <a href={`mailto:${q.contactEmail}`} title="Email" className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-[#0e8a85] hover:text-[#0e8a85]"><Mail className="h-3.5 w-3.5" /></a>}
              </div>
            </div>
            <div className="divide-y divide-slate-100 border-t border-slate-100">
              <Row icon={Users} label="Guest">{q.guestName}</Row>
              <Row icon={Phone} label="Phone">{phones}</Row>
              <Row icon={Mail} label="Email">{q.contactEmail}</Row>
            </div>
          </Block>

          <Block icon={Headset} title="Handling">
            <div className="grid grid-cols-2 gap-2 py-2">
              <Tile icon={Tag} label="Lead source">{q.leadSource}</Tile>
              <Tile icon={Briefcase} label="Company">{q.company}</Tile>
              <Tile icon={User} label="Sales">{q.salesPerson}</Tile>
              <Tile icon={User} label="Operations">{q.operationPerson}</Tile>
            </div>
          </Block>

          {(q.otherInformation || q.ccMails?.length > 0) && (
            <Block icon={StickyNote} title="Notes">
              {q.otherInformation && <p className="my-1 whitespace-pre-wrap rounded-lg bg-slate-50 px-3 py-2.5 text-[12.5px] font-medium leading-relaxed text-slate-700">{q.otherInformation}</p>}
              {q.ccMails?.length > 0 && <p className="mb-1 truncate text-[11px] font-medium text-slate-400">CC: {q.ccMails.join(', ')}</p>}
            </Block>
          )}
        </div>

        {/* Footer */}
        <footer className="flex shrink-0 items-center gap-2 border-t border-slate-200 bg-white px-4 py-3">
          <button type="button" onClick={onClose} className="h-9 rounded-lg border border-slate-200 px-4 text-xs font-bold text-slate-600 transition hover:bg-slate-50">Close</button>
          <button type="button" onClick={onQuote} className="ml-auto inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#0e8a85]/30 bg-white px-3.5 text-xs font-bold text-[#0e8a85] transition hover:bg-[#0e8a85]/5">
            Create quotation <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
          <button type="button" onClick={onEdit} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0e8a85] px-4 text-xs font-bold text-white transition hover:bg-[#0b7773]">
            <Edit className="h-3.5 w-3.5" /> Edit
          </button>
        </footer>
      </aside>
    </div>,
    document.body,
  );
}
