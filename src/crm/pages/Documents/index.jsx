import React, { useEffect, useMemo, useState } from 'react';
import PageLoader from '../../components/ui/PageLoader';
import { useNavigate } from 'react-router-dom';
import {
  FileText, ReceiptText, Package, Image as ImageIcon, Sparkles, LayoutTemplate,
  ChevronRight, Eye, Settings, Search, Clock, ArrowRight, Layers,
} from 'lucide-react';
import { apiClient } from '../../lib/api';
import { formatDate } from '../../lib/date';

const statusStyle = {
  Generated: { bg: '#ecfdf5', text: '#047857', dot: '#10b981' },
  Sent: { bg: '#f0f9ff', text: '#0369a1', dot: '#0ea5e9' },
  Draft: { bg: '#f1f5f9', text: '#64748b', dot: '#94a3b8' },
  Confirmed: { bg: '#ecfdf5', text: '#047857', dot: '#10b981' },
  Accepted: { bg: '#ecfdf5', text: '#047857', dot: '#10b981' },
  Revised: { bg: '#f5f3ff', text: '#6d28d9', dot: '#8b5cf6' },
  'Follow-up': { bg: '#fffbeb', text: '#b45309', dot: '#f59e0b' },
  Cancelled: { bg: '#fff1f2', text: '#be123c', dot: '#f43f5e' },
};
const typeStyle = {
  Quotation: { tile: 'bg-sky-50 text-sky-600', icon: FileText },
  Voucher: { tile: 'bg-amber-50 text-amber-600', icon: ReceiptText },
  Package: { tile: 'bg-emerald-50 text-emerald-600', icon: Package },
};

/* ─── Create actions + manage links ─────────────────────────────────────── */
const tools = [
  { id: 'quotation-pdf', title: 'Quotation PDF', desc: 'Branded PDF quotations with options and templates.', cta: 'Create quotation', tile: 'text-sky-600 ring-sky-100', card: 'border-sky-100 bg-gradient-to-br from-sky-50 to-white hover:border-sky-200', icon: FileText, path: '/app/quotations/new', settingsPath: '/app/documents/pdf-template-settings' },
  { id: 'voucher', title: 'Travel Voucher', desc: 'Flights, hotels, transfers and a day-wise itinerary.', cta: 'Create voucher', tile: 'text-amber-600 ring-amber-100', card: 'border-amber-100 bg-gradient-to-br from-amber-50 to-white hover:border-amber-200', icon: ReceiptText, path: '/app/bookings', settingsPath: '/app/documents/voucher-template-settings' },
  { id: 'packages', title: 'Ready-Made Packages', desc: 'Pre-designed packages with pricing and content.', cta: 'Browse packages', tile: 'text-emerald-600 ring-emerald-100', card: 'border-emerald-100 bg-gradient-to-br from-emerald-50 to-white hover:border-emerald-200', icon: Package, path: '/app/documents/packages', settingsPath: null },
  { id: 'flyer', title: 'Package Flyer', desc: 'Flyers for agents and social media in minutes.', cta: 'Create flyer', tile: 'text-violet-600 ring-violet-100', card: 'border-violet-100 bg-gradient-to-br from-violet-50 to-white hover:border-violet-200', icon: ImageIcon, path: '/app/documents/flyer', settingsPath: null },
];

const quickLinks = [
  { label: 'Quotation templates', sub: 'PDF layouts and branding', icon: LayoutTemplate, path: '/app/documents/pdf-template-settings' },
  { label: 'Voucher templates', sub: 'Voucher formats', icon: ReceiptText, path: '/app/documents/voucher-template-settings' },
  { label: 'Image & content library', sub: 'Photos and reusable content', icon: ImageIcon, path: '/app/documents/media-library' },
];

const FILTERS = ['All', 'Quotation', 'Voucher'];

/* ═══════════════════════════════════════════════════════════════════════════ */
export default function Documents() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [recentDocuments, setRecentDocuments] = useState([]);
  const [loadingDocuments, setLoadingDocuments] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiClient.get('/quotations?limit=10&summary=false&sortBy=updatedAt&sortDir=desc'),
      apiClient.get('/bookings?limit=10&summary=false&sortBy=updatedAt&sortDir=desc'),
    ]).then(([quotationResponse, bookingResponse]) => {
      if (!active) return;
      const quotations = (quotationResponse.data || []).map((quotation) => ({
        id: quotation.id, type: 'Quotation', title: quotation.destination || 'Travel quotation', clientAgent: quotation.guestName || quotation.agentName || '—',
        createdOn: quotation.updatedAt || quotation.createdAt, status: quotation.status || 'Draft', path: `/app/quotations/${quotation.id}`,
      }));
      const vouchers = (bookingResponse.data || []).filter((booking) => booking.voucher?.generatedAt).map((booking) => ({
        id: booking.id, type: 'Voucher', title: booking.destination || 'Travel voucher', clientAgent: booking.guestName || booking.agentName || '—',
        createdOn: booking.voucher.generatedAt || booking.updatedAt || booking.createdAt, status: 'Generated', path: `/app/bookings/${booking.id}/voucher`,
      }));
      setRecentDocuments([...quotations, ...vouchers].sort((a, b) => new Date(b.createdOn || 0) - new Date(a.createdOn || 0)).slice(0, 10));
    }).catch(() => { if (active) setRecentDocuments([]); })
      .finally(() => { if (active) setLoadingDocuments(false); });
    return () => { active = false; };
  }, []);

  const counts = useMemo(() => ({
    All: recentDocuments.length,
    Quotation: recentDocuments.filter((d) => d.type === 'Quotation').length,
    Voucher: recentDocuments.filter((d) => d.type === 'Voucher').length,
  }), [recentDocuments]);

  const filtered = useMemo(() => recentDocuments.filter((d) =>
    (typeFilter === 'All' || d.type === typeFilter) && (
      !search || d.title.toLowerCase().includes(search.toLowerCase()) ||
      d.id.toLowerCase().includes(search.toLowerCase()) ||
      d.clientAgent.toLowerCase().includes(search.toLowerCase()))
  ), [recentDocuments, search, typeFilter]);

  return (
    <div className="space-y-3.5 p-3 sm:p-5 lg:p-6">
      <style>{`
        @keyframes tk-rise { from { opacity: 0; transform: translateY(8px) } to { opacity: 1; transform: none } }
        .tk-in { animation: tk-rise .4s cubic-bezier(.2,.7,.2,1) backwards }
      `}</style>

      {/* ── Header + stats ─────────────────────────────────────────── */}
      <header className="tk-in flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-teal-50 to-white text-[#0e8a85] shadow-sm ring-1 ring-teal-100"><Sparkles size={18} /></span>
          <div className="leading-tight">
            <h1 className="text-[18px] font-extrabold text-[#13234f]">Sales Toolkit</h1>
            <p className="text-[11.5px] text-slate-500">Create quotations, vouchers and marketing material in a few clicks.</p>
          </div>
        </div>
        <div className="flex gap-2">
          {[['Documents', counts.All, Layers, 'text-slate-600 bg-slate-50 border-slate-200'], ['Quotations', counts.Quotation, FileText, 'text-sky-600 bg-sky-50/70 border-sky-100'], ['Vouchers', counts.Voucher, ReceiptText, 'text-amber-600 bg-amber-50/70 border-amber-100']].map(([l, v, I, tone]) => (
            <div key={l} className={`flex items-center gap-2 rounded-full border py-1 pl-1.5 pr-3.5 ${tone}`}>
              <span className="grid h-6 w-6 place-items-center rounded-full bg-white shadow-sm"><I size={12} /></span>
              <span className="text-[15px] font-extrabold leading-none text-[#13234f]">{v}</span><span className="text-[11px] font-semibold text-slate-500">{l}</span>
            </div>
          ))}
        </div>
      </header>

      {/* ── Create new ─────────────────────────────────────────────── */}
      <section className="tk-in" style={{ animationDelay: '60ms' }}>
        <h2 className="mb-1.5 text-[10.5px] font-bold uppercase tracking-[.14em] text-slate-400">Create new</h2>
        <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
          {tools.map((t) => {
            const Icon = t.icon;
            return (
              <div key={t.id} role="button" tabIndex={0} onClick={() => navigate(t.path)} onKeyDown={(e) => e.key === 'Enter' && navigate(t.path)} className={`group flex cursor-pointer items-center gap-3 rounded-2xl border p-3 shadow-[0_1px_4px_rgba(19,35,79,.04)] transition hover:-translate-y-0.5 hover:shadow-[0_8px_20px_rgba(19,35,79,.08)] ${t.card}`}>
                <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white shadow-sm ring-1 ${t.tile}`}><Icon size={19} strokeWidth={2.1} /></span>
                <div className="min-w-0 flex-1 leading-tight">
                  <h3 className="truncate text-[13.5px] font-extrabold text-[#13234f]">{t.title}</h3>
                  <p className="mt-0.5 line-clamp-2 text-[11.5px] text-slate-500">{t.desc}</p>
                </div>
                <div className="flex shrink-0 flex-col items-center gap-1">
                  <span className="grid h-8 w-8 place-items-center rounded-full bg-white text-[#13234f] shadow-sm ring-1 ring-slate-200 transition group-hover:bg-[#0e8a85] group-hover:text-white group-hover:ring-[#0e8a85]" title={t.cta}><ArrowRight size={14} /></span>
                  {t.settingsPath && <button type="button" title="Template settings" onClick={(e) => { e.stopPropagation(); navigate(t.settingsPath); }} className="grid h-6 w-6 place-items-center rounded-full text-slate-400 transition hover:bg-white hover:text-[#13234f]"><Settings size={12} /></button>}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ── Manage ────────────────────────────────────────────────── */}
      <section className="tk-in flex flex-wrap items-center gap-2" style={{ animationDelay: '120ms' }}>
        <h2 className="mr-1 text-[10.5px] font-bold uppercase tracking-[.14em] text-slate-400">Manage</h2>
        {quickLinks.map((l) => {
          const Icon = l.icon;
          return (
            <button key={l.label} type="button" onClick={() => navigate(l.path)} title={l.sub} className="group flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50/80 py-1 pl-1.5 pr-3 text-left transition hover:border-[#0e8a85]/40 hover:bg-white hover:shadow-sm">
              <span className="grid h-6 w-6 place-items-center rounded-full bg-white text-slate-500 shadow-sm transition group-hover:text-[#0e8a85]"><Icon size={12} /></span>
              <span className="text-[12px] font-bold text-[#13234f]">{l.label}</span>
              <ChevronRight size={12} className="text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-[#0e8a85]" />
            </button>
          );
        })}
      </section>

      {/* ── Recent documents ──────────────────────────────────────── */}
      <section className="tk-in overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_1px_6px_rgba(19,35,79,.05)]" style={{ animationDelay: '180ms' }}>
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 px-4 py-3">
          <span className="grid h-7 w-7 place-items-center rounded-lg bg-slate-100 text-slate-500"><Clock size={14} /></span>
          <h2 className="mr-2 text-[13.5px] font-extrabold text-[#13234f]">Recent documents</h2>
          <div className="flex gap-1">
            {FILTERS.map((f) => (
              <button key={f} type="button" onClick={() => setTypeFilter(f)} className={`rounded-full px-3 py-1 text-[11.5px] font-bold transition ${typeFilter === f ? 'bg-[#13234f] text-white' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}>{f} <span className="opacity-60">{counts[f]}</span></button>
            ))}
          </div>
          <div className="relative ml-auto w-full min-w-[180px] sm:w-64">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search documents…" className="h-8 w-full rounded-full border border-slate-200 bg-slate-50 pl-8 pr-3 text-xs transition focus:border-[#0e8a85] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#0e8a85]/10" />
          </div>
        </div>

        {loadingDocuments ? (
          <PageLoader label="Loading documents…" />
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-xs font-semibold text-slate-400">No documents found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table data-sortable="false" className="w-full min-w-[680px] border-collapse text-left">
              <thead>
                <tr className="bg-slate-50 text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-2.5">Document</th><th className="px-3 py-2.5">Type</th><th className="px-3 py-2.5">Client / Agent</th><th className="px-3 py-2.5">Updated</th><th className="px-3 py-2.5">Status</th><th className="px-4 py-2.5 text-right">Open</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((doc) => {
                  const ts = typeStyle[doc.type] || typeStyle.Quotation;
                  const TIcon = ts.icon;
                  const st = statusStyle[doc.status] || statusStyle.Draft;
                  return (
                    <tr key={`${doc.type}-${doc.id}`} onClick={() => navigate(doc.path)} className="group cursor-pointer bg-white transition hover:bg-slate-50/80">
                      <td className="px-4 py-2">
                        <div className="flex items-center gap-2.5">
                          <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${ts.tile}`}><TIcon size={15} /></span>
                          <div className="min-w-0">
                            <div className="max-w-[240px] truncate text-[12.5px] font-bold text-[#13234f]">{doc.title}</div>
                            <div className="font-mono text-[10px] text-slate-400">{doc.id}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-2 text-xs text-slate-500">{doc.type}</td>
                      <td className="px-3 py-2 text-xs font-medium text-slate-700">{doc.clientAgent}</td>
                      <td className="whitespace-nowrap px-3 py-2 text-xs text-slate-500">{formatDate(doc.createdOn)}</td>
                      <td className="px-3 py-2"><span className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10.5px] font-bold" style={{ background: st.bg, color: st.text }}><span className="h-1.5 w-1.5 rounded-full" style={{ background: st.dot }} />{doc.status}</span></td>
                      <td className="px-4 py-2"><div className="flex justify-end"><span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#13234f] transition group-hover:border-[#0e8a85] group-hover:bg-[#0e8a85] group-hover:text-white"><Eye size={12} /> View</span></div></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
