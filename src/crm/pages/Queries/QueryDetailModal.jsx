import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  X, Copy, Check, Edit, ArrowRight, Calendar, CalendarClock, Plane, MapPin, Users, User, Mail, Phone,
  Building, Link as LinkIcon, Settings, FileText, Flame, Moon, ClipboardCheck, Briefcase, ArrowUpRight,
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
  Urgent: 'bg-rose-500/90 text-white',
  High: 'bg-orange-500/90 text-white',
  Medium: 'bg-amber-400/95 text-[#13234f]',
  Normal: 'bg-white/25 text-white',
  Cold: 'bg-sky-400/90 text-white',
};
const STAGES = ['New', 'Working', 'Quoted', 'Confirmed'];

const nightsBetween = (a, b) => {
  const da = new Date(`${String(a || '').slice(0, 10)}T00:00:00`);
  const db = new Date(`${String(b || '').slice(0, 10)}T00:00:00`);
  const n = Math.round((db - da) / 86400000);
  return Number.isFinite(n) && n > 0 ? n : null;
};

function Row({ icon: Icon, label, children }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-slate-100 py-2 last:border-0">
      <span className="flex shrink-0 items-center gap-2 text-[11.5px] font-medium text-slate-400"><Icon className="h-3.5 w-3.5" />{label}</span>
      <span className="min-w-0 break-words text-right text-[12.5px] font-bold text-[#13234f]">{children || '—'}</span>
    </div>
  );
}

function Panel({ icon: Icon, title, sub, tone = '#0e8a85', children, className = '' }) {
  return (
    <section className={`rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(19,35,79,.04)] ${className}`}>
      <header className="mb-1.5 flex items-center gap-2.5">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[10px] ring-1" style={{ background: `${tone}18`, color: tone, '--tw-ring-color': `${tone}26` }}><Icon className="h-[15px] w-[15px]" strokeWidth={2.2} /></span>
        <div className="min-w-0">
          <h3 className="text-[13px] font-extrabold leading-tight text-[#13234f]">{title}</h3>
          {sub && <p className="text-[10.5px] font-medium text-slate-400">{sub}</p>}
        </div>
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

  const stats = [
    { icon: CalendarClock, label: 'Travel dates', value: `${formatDate(q.travelDate) || '—'}`, sub: q.endDate ? `to ${formatDate(q.endDate)}${nights ? ` · ${nights} night${nights === 1 ? '' : 's'}` : ''}` : '' },
    { icon: Users, label: 'Travellers', value: `${pax} pax`, sub: `${adults} adult${adults === 1 ? '' : 's'} · ${children} child · ${infants} infant` },
    { icon: MapPin, label: 'Destination', value: q.destination || '—', sub: q.serviceType || '' },
    { icon: Calendar, label: 'Follow-up', value: formatDate(q.followUpDate) || '—', sub: fuNote, valueClass: fuTone },
  ];

  return createPortal(
    <div className="as-drawer as-drawer-wide qdm-overlay fixed inset-0 z-[300] flex items-center justify-center bg-[#0b1633]/35 p-2 backdrop-blur-[4px] sm:p-6" onClick={onClose} role="dialog" aria-modal="true" aria-label="Query details">
      <style>{`
        @keyframes qdm-fade { from { opacity: 0 } to { opacity: 1 } }
        @keyframes qdm-pop { from { opacity: 0; transform: translateY(18px) scale(.97) } to { opacity: 1; transform: none } }
        .qdm-overlay { animation: qdm-fade .22s ease-out both }
        .qdm-panel { animation: qdm-pop .34s cubic-bezier(.2,.8,.2,1) both }
        @media (prefers-reduced-motion: reduce) { .qdm-overlay, .qdm-panel { animation: none } }
      `}</style>

      <div className="qdm-panel flex w-full max-w-5xl flex-col overflow-hidden rounded-[22px] bg-[#f4f7fb] shadow-[0_30px_80px_-20px_rgba(11,22,51,.55)] ring-1 ring-white/40" style={{ maxHeight: 'calc(100dvh - 1rem)' }} onClick={(e) => e.stopPropagation()}>
        {/* Hero header */}
        <div className="relative shrink-0 overflow-hidden text-white">
          <img src={destImage(q.destination)} alt="" className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#13234f] via-[#13234f]/90 to-[#0e8a85]/60" />
          <button type="button" onClick={onClose} aria-label="Close" className="absolute right-3 top-3 z-10 grid h-8 w-8 place-items-center rounded-full bg-white/15 text-white backdrop-blur transition hover:bg-white/30"><X className="h-4 w-4" /></button>

          <div className="relative px-5 pb-4 pt-5 sm:px-7">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] backdrop-blur"><FileText className="h-3 w-3" /> Query details</span>
              <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-bold ${PRIORITY_CHIP[q.priority] || PRIORITY_CHIP.Normal}`}><Flame className="h-3 w-3" /> {q.priority || 'Normal'} priority</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[10.5px] font-bold text-[#0e8a85]"><ClipboardCheck className="h-3 w-3" /> {q.status}</span>
            </div>
            <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="font-mono text-[26px] font-extrabold leading-none tracking-tight">{q.id}</h2>
                  <button type="button" onClick={copyId} title="Copy query ID" className="grid h-7 w-7 place-items-center rounded-lg bg-white/15 backdrop-blur transition hover:bg-white/30">
                    {copied ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />}
                  </button>
                </div>
                <p className="mt-1.5 truncate text-[12px] font-medium text-white/75">
                  {summary || 'Travel enquiry'} · created {formatDateTime(q.createdAt || q.queryDate)}
                </p>
              </div>
              <div className="flex items-center gap-2.5 rounded-2xl bg-white/10 px-3 py-2 backdrop-blur">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-white text-[12px] font-extrabold text-[#13234f]">{String(q.agentName || q.contactPerson || '?').split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase()}</span>
                <div className="leading-tight">
                  <div className="text-[9.5px] font-bold uppercase tracking-wider text-white/60">{q.clientType === 'B2C' ? 'Direct client' : 'Agent'}</div>
                  <div className="text-[13px] font-extrabold">{q.agentName || q.contactPerson || '—'}</div>
                </div>
              </div>
            </div>

            {/* pipeline stepper */}
            <div className="mt-4 flex items-center gap-1.5">
              {lost ? (
                <span className="rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold text-white/80">This enquiry was marked as Lost</span>
              ) : STAGES.map((s, i) => (
                <React.Fragment key={s}>
                  <div className="flex items-center gap-1.5">
                    <span className={`grid h-5 w-5 place-items-center rounded-full text-[10px] font-extrabold ${i < stageIdx ? 'bg-emerald-400 text-[#13234f]' : i === stageIdx ? 'bg-white text-[#0e8a85] ring-4 ring-white/25' : 'bg-white/15 text-white/60'}`}>
                      {i < stageIdx ? <Check className="h-3 w-3" /> : i + 1}
                    </span>
                    <span className={`text-[11px] font-bold ${i <= stageIdx ? 'text-white' : 'text-white/50'}`}>{s}</span>
                  </div>
                  {i < STAGES.length - 1 && <span className={`h-0.5 w-6 rounded-full sm:w-12 ${i < stageIdx ? 'bg-emerald-400' : 'bg-white/20'}`} />}
                </React.Fragment>
              ))}
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="custom-scrollbar min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4 sm:px-6">
          <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
            {stats.map((s) => (
              <div key={s.label} className="rounded-2xl border border-slate-200/80 bg-white p-3 shadow-[0_1px_2px_rgba(19,35,79,.04)]">
                <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400"><s.icon className="h-3.5 w-3.5 text-[#0e8a85]" />{s.label}</div>
                <div className={`mt-1.5 truncate text-[15px] font-extrabold leading-tight ${s.valueClass || 'text-[#13234f]'}`}>{s.value}</div>
                {s.sub && <div className="mt-0.5 truncate text-[11px] font-medium text-slate-400">{s.sub}</div>}
              </div>
            ))}
          </div>

          <div className="grid gap-3 lg:grid-cols-5">
            {/* left: people & ops */}
            <div className="space-y-3 lg:col-span-2">
              <Panel icon={Users} title="Traveller & contact" sub="Client and guest information" tone="#0e8a85">
                <Row icon={Building} label="Agent / Client">{q.agentName || q.clientType}</Row>
                <Row icon={User} label="Contact person">{q.contactPerson}</Row>
                <Row icon={Users} label="Guest">{q.guestName}</Row>
                <Row icon={Mail} label="Email">{q.contactEmail ? <a href={`mailto:${q.contactEmail}`} className="text-[#0e8a85] hover:underline">{q.contactEmail}</a> : null}</Row>
                <Row icon={Phone} label="Phone">{phones}</Row>
              </Panel>
              <Panel icon={Settings} title="Operations" sub="Internal handling" tone="#6d5bd0">
                <Row icon={LinkIcon} label="Lead source">{q.leadSource}</Row>
                <Row icon={User} label="Sales person">{q.salesPerson}</Row>
                <Row icon={ClipboardCheck} label="Operation person">{q.operationPerson}</Row>
                <Row icon={Briefcase} label="Company">{q.company}</Row>
              </Panel>
            </div>

            {/* right: itinerary */}
            <div className="space-y-3 lg:col-span-3">
              <Panel icon={Plane} title="Destination schedule" sub={segs.length ? `${segs.length} leg${segs.length === 1 ? '' : 's'}${nights ? ` · ${nights} nights in total` : ''}` : 'Trip itinerary with dates'} tone="#0e8a85">
                {segs.length ? (
                  <ol className="relative mt-2 space-y-2.5">
                    {segs.map((seg, i) => {
                      const n = nightsBetween(seg.fromDate, seg.toDate);
                      return (
                        <li key={i} className="relative flex gap-3">
                          <div className="flex flex-col items-center">
                            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-[10px] font-extrabold text-white shadow" style={{ background: 'linear-gradient(135deg,#13234f,#0e8a85)' }}>{i + 1}</span>
                            {i < segs.length - 1 && <span className="mt-1 w-px flex-1 border-l-2 border-dashed border-[#0e8a85]/30" />}
                          </div>
                          <div className="group flex min-w-0 flex-1 items-center gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/60 p-2.5 transition hover:border-[#0e8a85]/30 hover:bg-white hover:shadow-md">
                            <img src={destImage(seg.arrivalDestination)} alt="" className="h-12 w-12 shrink-0 rounded-xl object-cover shadow-sm" />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5 truncate text-[13px] font-extrabold text-[#13234f]">
                                {seg.departureDestination && seg.departureDestination !== seg.arrivalDestination ? <>{seg.departureDestination}<ArrowRight className="h-3 w-3 shrink-0 text-slate-400" /></> : null}
                                {seg.arrivalDestination || '—'}
                              </div>
                              <div className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-slate-400"><Calendar className="h-3 w-3" />{formatDate(seg.fromDate)} → {formatDate(seg.toDate)}</div>
                            </div>
                            {n && <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#0e8a85]/10 px-2.5 py-1 text-[11px] font-extrabold text-[#0e8a85]"><Moon className="h-3 w-3" />{n}N</span>}
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                ) : <p className="py-4 text-center text-[12px] italic text-slate-400">No destination schedule available.</p>}
              </Panel>

              {(summary || q.ccMails?.length) && (
                <Panel icon={FileText} title="Query title" sub="Subject or summary of this enquiry" tone="#b7791f">
                  <div className="mt-1 rounded-xl bg-[#eef6f6] px-3.5 py-3 text-[13px] font-bold text-[#13234f]">{summary || '—'}</div>
                  {q.ccMails?.length > 0 && <p className="mt-2 truncate text-[11px] font-medium text-slate-400">CC: {q.ccMails.join(', ')}</p>}
                </Panel>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 bg-white px-4 py-3 sm:px-6">
          <span className="hidden text-[11px] font-medium text-slate-400 sm:block">Press <kbd className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px]">Esc</kbd> to close</span>
          <div className="flex w-full items-center gap-2 sm:w-auto">
            <button type="button" onClick={onClose} className="h-9 flex-1 rounded-xl border border-slate-200 px-4 text-xs font-bold text-slate-600 transition hover:bg-slate-50 sm:flex-none">Close</button>
            <button type="button" onClick={onQuote} className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#0e8a85]/30 bg-[#0e8a85]/5 px-4 text-xs font-bold text-[#0e8a85] transition hover:bg-[#0e8a85]/10 sm:flex-none">
              Create quotation <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
            <button type="button" onClick={onEdit} className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-bold text-white shadow-lg shadow-[#0e8a85]/30 transition hover:-translate-y-0.5 sm:flex-none" style={{ background: 'linear-gradient(135deg,#0e8a85,#13234f)' }}>
              <Edit className="h-3.5 w-3.5" /> Edit query
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
