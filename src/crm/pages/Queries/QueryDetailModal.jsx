import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  X, Copy, Check, Edit, ArrowRight, Calendar, CalendarClock, MapPin, Users, User, Mail, Phone, MessageCircle,
  Link as LinkIcon, FileText, Flame, Moon, ClipboardCheck, Briefcase, ArrowUpRight, Route, StickyNote,
} from 'lucide-react';
import { formatDate, formatDateTime, todayIsoInTimeZone } from '../../lib/date';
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

function KV({ icon: Icon, label, children }) {
  return (
    <div className="min-w-0 rounded-xl bg-slate-50 px-3 py-2">
      <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400"><Icon className="h-3 w-3" />{label}</div>
      <div className="mt-0.5 truncate text-[12.5px] font-bold text-[#13234f]">{children || '—'}</div>
    </div>
  );
}

function Block({ icon: Icon, title, right, children }) {
  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-4">
      <header className="mb-3 flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-[12px] font-extrabold uppercase tracking-[0.1em] text-[#13234f]"><Icon className="h-3.5 w-3.5 text-[#0e8a85]" />{title}</h3>
        {right}
      </header>
      {children}
    </section>
  );
}

export default function QueryDetailModal({ query: q, onClose, onEdit, onQuote }) {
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
  const fuTone = !fuDate || q.status === 'Confirmed' || lost ? 'text-[#13234f]' : fuDate < today ? 'text-rose-600' : fuDate === today ? 'text-amber-600' : 'text-[#13234f]';
  const fuNote = !fuDate || q.status === 'Confirmed' || lost ? '' : fuDate < today ? 'Overdue' : fuDate === today ? 'Due today' : 'Scheduled';
  const phones = [q.mobileNumber, q.landlineNumber].filter(Boolean).join(' · ');
  const summary = q.queryTitle || q.otherInformation;

  const initials = String(q.agentName || q.contactPerson || '?').split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  const waNumber = String(q.mobileNumber || '').replace(/[^\d]/g, '');
  const dateTiles = [
    { icon: CalendarClock, label: 'Travel dates', value: q.travelDate ? formatDate(q.travelDate) : '—', sub: q.endDate ? `to ${formatDate(q.endDate)}` : '' },
    { icon: Users, label: 'Travellers', value: `${pax} pax`, sub: `${adults}A · ${children}C · ${infants}I` },
    { icon: MapPin, label: 'Destination', value: q.destination || '—', sub: q.serviceType || '' },
    { icon: Calendar, label: 'Follow-up', value: formatDate(q.followUpDate) || '—', sub: fuNote, valueClass: fuTone },
  ];

  return createPortal(
    <div className="as-drawer qdm-overlay fixed inset-0 z-[300] flex justify-end bg-[#0b1633]/35 backdrop-blur-[3px]" onClick={onClose} role="dialog" aria-modal="true" aria-label="Query details">
      <style>{`
        @keyframes qdm-fade { from { opacity: 0 } to { opacity: 1 } }
        .qdm-overlay { animation: qdm-fade .2s ease-out both }
        @media (prefers-reduced-motion: reduce) { .qdm-overlay { animation: none } }
      `}</style>

      <aside className="flex flex-col bg-[#f4f7fb]" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <header className="relative shrink-0 border-b border-slate-200 bg-white">
          <span className="absolute inset-x-0 top-0 h-1" style={{ background: 'linear-gradient(90deg,#13234f,#0e8a85)' }} />
          <div className="px-5 pb-4 pt-5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400"><FileText className="h-3 w-3" /> Query</p>
                <div className="mt-1 flex items-center gap-2">
                  <h2 className="font-mono text-[22px] font-extrabold leading-none tracking-tight text-[#13234f]">{q.id}</h2>
                  <button type="button" onClick={copyId} title="Copy query ID" className="grid h-6 w-6 place-items-center rounded-md text-slate-400 transition hover:bg-slate-100 hover:text-[#0e8a85]">
                    {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                  </button>
                </div>
              </div>
              <button type="button" onClick={onClose} aria-label="Close" className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-slate-400 transition hover:bg-[#13234f] hover:text-white"><X className="h-4 w-4" /></button>
            </div>
            <p className="mt-2 line-clamp-2 text-[13px] font-semibold text-slate-700">{summary || 'Travel enquiry'}</p>
            <p className="mt-0.5 text-[11px] font-medium text-slate-400">Created {formatDateTime(q.createdAt || q.queryDate)}</p>
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#0e8a85]/10 px-2.5 py-1 text-[11px] font-bold text-[#0e8a85] ring-1 ring-[#0e8a85]/20"><ClipboardCheck className="h-3 w-3" />{q.status}</span>
              <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ${PRIORITY_CHIP[q.priority] || PRIORITY_CHIP.Normal}`}><Flame className="h-3 w-3" />{q.priority || 'Normal'}</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-600 ring-1 ring-slate-200">{q.clientType === 'B2C' ? 'Direct client' : 'Agent'}</span>
            </div>

            {/* pipeline */}
            <div className="mt-4">
              {lost ? (
                <span className="rounded-full bg-rose-50 px-3 py-1 text-[11px] font-bold text-rose-600 ring-1 ring-rose-200">This enquiry was marked as Lost</span>
              ) : (
                <>
                  <div className="flex gap-1">
                    {STAGES.map((st, i) => <span key={st} className={`h-1.5 flex-1 rounded-full ${i < stageIdx ? 'bg-[#0e8a85]' : i === stageIdx ? 'bg-gradient-to-r from-[#0e8a85] to-[#13234f]' : 'bg-slate-200'}`} />)}
                  </div>
                  <div className="mt-1.5 flex justify-between">
                    {STAGES.map((st, i) => <span key={st} className={`text-[10.5px] font-bold ${i <= stageIdx ? 'text-[#13234f]' : 'text-slate-400'}`}>{st}</span>)}
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Body */}
        <div className="custom-scrollbar min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
          {/* snapshot */}
          <div className="grid grid-cols-2 gap-2.5">
            {dateTiles.map((t) => (
              <div key={t.label} className="flex items-start gap-2.5 rounded-2xl border border-slate-200/80 bg-white p-3">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-[#0e8a85]/10 text-[#0e8a85]"><t.icon className="h-4 w-4" /></span>
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{t.label}</div>
                  <div className={`truncate text-[14px] font-extrabold leading-tight ${t.valueClass || 'text-[#13234f]'}`}>{t.value}</div>
                  {t.sub && <div className="truncate text-[11px] font-medium text-slate-400">{t.sub}</div>}
                </div>
              </div>
            ))}
          </div>
          {nights && <div className="-mt-0.5 flex items-center justify-center gap-1.5 rounded-xl bg-[#13234f] px-3 py-2 text-[12px] font-bold text-white"><Moon className="h-3.5 w-3.5 text-amber-300" />{nights} night{nights === 1 ? '' : 's'} · {nights + 1} days trip</div>}

          {/* route */}
          <Block icon={Route} title="Route" right={segs.length ? <span className="text-[11px] font-semibold text-slate-400">{segs.length} leg{segs.length === 1 ? '' : 's'}</span> : null}>
            {segs.length ? (
              <ol className="space-y-0">
                {segs.map((seg, i) => {
                  const n = nightsBetween(seg.fromDate, seg.toDate);
                  const last = i === segs.length - 1;
                  return (
                    <li key={i} className="relative flex gap-3 pb-3 last:pb-0">
                      {!last && <span className="absolute left-[11px] top-6 bottom-0 w-px bg-slate-200" />}
                      <span className="relative z-10 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#13234f] text-[10px] font-extrabold text-white">{i + 1}</span>
                      <div className="flex min-w-0 flex-1 items-center gap-2.5">
                        <img src={destImage(seg.arrivalDestination)} alt="" className="h-10 w-10 shrink-0 rounded-lg object-cover" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 truncate text-[13px] font-extrabold text-[#13234f]">
                            {seg.departureDestination && seg.departureDestination !== seg.arrivalDestination ? <>{seg.departureDestination}<ArrowRight className="h-3 w-3 shrink-0 text-slate-400" /></> : null}
                            {seg.arrivalDestination || '—'}
                          </div>
                          <div className="text-[11px] font-medium text-slate-400">{formatDate(seg.fromDate)} → {formatDate(seg.toDate)}</div>
                        </div>
                        {n && <span className="shrink-0 rounded-md bg-[#0e8a85]/10 px-2 py-1 text-[11px] font-extrabold text-[#0e8a85]">{n}N</span>}
                      </div>
                    </li>
                  );
                })}
              </ol>
            ) : <p className="py-3 text-center text-[12px] italic text-slate-400">No destination schedule available.</p>}
          </Block>

          {/* client */}
          <Block icon={User} title="Client">
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-[13px] font-extrabold text-white" style={{ background: 'linear-gradient(135deg,#13234f,#0e8a85)' }}>{initials}</span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[14px] font-extrabold text-[#13234f]">{q.agentName || q.contactPerson || '—'}</div>
                <div className="truncate text-[11.5px] font-medium text-slate-400">{q.contactPerson ? `Contact: ${q.contactPerson}` : q.clientType}</div>
              </div>
              <div className="flex shrink-0 gap-1.5">
                {q.mobileNumber && <a href={`tel:${q.mobileNumber}`} title="Call" className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-[#0e8a85] hover:text-[#0e8a85]"><Phone className="h-3.5 w-3.5" /></a>}
                {waNumber && <a href={`https://wa.me/${waNumber}`} target="_blank" rel="noreferrer" title="WhatsApp" className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-emerald-500 hover:text-emerald-600"><MessageCircle className="h-3.5 w-3.5" /></a>}
                {q.contactEmail && <a href={`mailto:${q.contactEmail}`} title="Email" className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-[#0e8a85] hover:text-[#0e8a85]"><Mail className="h-3.5 w-3.5" /></a>}
              </div>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <KV icon={Users} label="Guest">{q.guestName}</KV>
              <KV icon={Phone} label="Phone">{phones}</KV>
              <div className="col-span-2"><KV icon={Mail} label="Email">{q.contactEmail}</KV></div>
            </div>
          </Block>

          {/* handling */}
          <Block icon={Briefcase} title="Handling">
            <div className="grid grid-cols-2 gap-2">
              <KV icon={LinkIcon} label="Lead source">{q.leadSource}</KV>
              <KV icon={Briefcase} label="Company">{q.company}</KV>
              <KV icon={User} label="Sales">{q.salesPerson}</KV>
              <KV icon={ClipboardCheck} label="Operations">{q.operationPerson}</KV>
            </div>
          </Block>

          {(q.otherInformation || q.ccMails?.length > 0) && (
            <Block icon={StickyNote} title="Notes">
              {q.otherInformation && <p className="whitespace-pre-wrap rounded-xl bg-amber-50/70 px-3 py-2.5 text-[12.5px] font-medium leading-relaxed text-slate-700">{q.otherInformation}</p>}
              {q.ccMails?.length > 0 && <p className="mt-2 truncate text-[11px] font-medium text-slate-400">CC: {q.ccMails.join(', ')}</p>}
            </Block>
          )}
        </div>

        {/* Footer */}
        <footer className="flex shrink-0 items-center gap-2 border-t border-slate-200 bg-white px-4 py-3">
          <button type="button" onClick={onClose} className="h-9 rounded-xl border border-slate-200 px-4 text-xs font-bold text-slate-600 transition hover:bg-slate-50">Close</button>
          <button type="button" onClick={onQuote} className="ml-auto inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#0e8a85]/30 bg-[#0e8a85]/5 px-3.5 text-xs font-bold text-[#0e8a85] transition hover:bg-[#0e8a85]/10">
            Create quotation <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
          <button type="button" onClick={onEdit} className="inline-flex h-9 items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold text-white shadow-md shadow-[#0e8a85]/25 transition hover:-translate-y-0.5" style={{ background: 'linear-gradient(135deg,#0e8a85,#13234f)' }}>
            <Edit className="h-3.5 w-3.5" /> Edit
          </button>
        </footer>
      </aside>
    </div>,
    document.body,
  );
}
