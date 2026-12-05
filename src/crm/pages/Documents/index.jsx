import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileText, ReceiptText, Package, Image as ImageIcon, Sparkles, LayoutTemplate,
  ChevronRight, Eye, Download, MoreHorizontal,
  Settings, Search, Clock, ArrowRight, Star
} from 'lucide-react';
import { apiClient } from '../../lib/api';
import { formatDate } from '../../lib/date';

const statusStyle = {
  Generated: { bg: '#ecfdf5', text: '#047857', dot: '#10b981' },
  Sent: { bg: '#e0f2fe', text: '#0369a1', dot: '#0ea5e9' },
  Draft: { bg: '#f1f5f9', text: '#64748b', dot: '#94a3b8' },
  Confirmed: { bg: '#ecfdf5', text: '#047857', dot: '#10b981' },
  Accepted: { bg: '#ecfdf5', text: '#047857', dot: '#10b981' },
  Revised: { bg: '#f5f3ff', text: '#6d28d9', dot: '#8b5cf6' },
  'Follow-up': { bg: '#fffbeb', text: '#b45309', dot: '#f59e0b' },
  Cancelled: { bg: '#fff1f2', text: '#be123c', dot: '#f43f5e' },
};
const typeStyle = {
  Quotation: { c: '#0e8a85', icon: FileText },
  Voucher: { c: '#f59e0b', icon: ReceiptText },
  Package: { c: '#10b981', icon: Package },
};

/* ─── Create actions + manage links ─────────────────────────────────────── */
const tools = [
  { id: 'quotation-pdf', title: 'Quotation PDF', desc: 'Branded PDF quotations with options & templates', icon: FileText, path: '/app/quotations/new', settingsPath: '/app/documents/pdf-template-settings' },
  { id: 'voucher', title: 'Travel Voucher', desc: 'Flights, hotels, transfers & day-wise itinerary', icon: ReceiptText, path: '/app/bookings', settingsPath: '/app/documents/voucher-template-settings' },
  { id: 'packages', title: 'Ready-Made Packages', desc: 'Pre-designed packages with pricing & content', icon: Package, path: '/app/documents/packages', settingsPath: null },
  { id: 'flyer', title: 'Package Flyer', desc: 'Flyers for agents and social media', icon: ImageIcon, path: '/app/documents/flyer', settingsPath: null },
];

const quickLinks = [
  { label: 'Quotation templates', icon: LayoutTemplate, path: '/app/documents/pdf-template-settings' },
  { label: 'Voucher templates', icon: ReceiptText, path: '/app/documents/voucher-template-settings' },
  { label: 'Image & content library', icon: ImageIcon, path: '/app/documents/media-library' },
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
    <div className="p-3 sm:p-5 lg:p-6">
      <style>{`
        @keyframes tk-rise { from { opacity: 0; transform: translateY(10px) } to { opacity: 1; transform: none } }
        .tk-in { animation: tk-rise .45s cubic-bezier(.2,.7,.2,1) backwards }
      `}</style>

      <div className="grid items-start gap-4 lg:grid-cols-[340px_minmax(0,1fr)]">
        {/* ── Left rail: create ───────────────────────────────────────── */}
        <aside className="tk-in overflow-hidden rounded-2xl bg-gradient-to-b from-[#13234f] via-[#173567] to-[#0e6f6b] text-white shadow-lg lg:sticky lg:top-4">
          <div className="flex items-center gap-3 px-5 pb-3 pt-5">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/15"><Sparkles size={18} /></span>
            <div>
              <h1 className="text-[17px] font-extrabold leading-tight">Sales Toolkit</h1>
              <p className="text-[11px] text-white/65">Create documents in a few clicks</p>
            </div>
          </div>

          <div className="px-3 pb-1 pt-2 text-[10px] font-bold uppercase tracking-[.14em] text-teal-200/80">Create new</div>
          <div className="space-y-1.5 px-3 pb-3">
            {tools.map((t) => {
              const Icon = t.icon;
              return (
                <div key={t.id} className="group flex items-center gap-1 rounded-xl bg-white/[0.07] transition hover:bg-white/[0.16]">
                  <button type="button" onClick={() => navigate(t.path)} className="flex min-w-0 flex-1 items-center gap-3 px-3 py-2.5 text-left">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white text-[#173567] transition group-hover:bg-teal-100"><Icon size={16} strokeWidth={2.3} /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-bold">{t.title}</span>
                      <span className="block truncate text-[10.5px] text-white/60">{t.desc}</span>
                    </span>
                    <ArrowRight size={14} className="shrink-0 text-white/40 transition group-hover:translate-x-0.5 group-hover:text-white" />
                  </button>
                  {t.settingsPath && (
                    <button type="button" title="Template settings" onClick={() => navigate(t.settingsPath)} className="mr-2 grid h-8 w-8 shrink-0 place-items-center rounded-lg text-white/50 hover:bg-white/15 hover:text-white"><Settings size={14} /></button>
                  )}
                </div>
              );
            })}
          </div>

          <div className="border-t border-white/10 bg-black/10 px-3 py-3">
            <div className="px-2 pb-1.5 text-[10px] font-bold uppercase tracking-[.14em] text-teal-200/80">Manage</div>
            {quickLinks.map((l) => {
              const Icon = l.icon;
              return (
                <button key={l.label} type="button" onClick={() => navigate(l.path)} className="flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left text-[12px] font-semibold text-white/80 transition hover:bg-white/10 hover:text-white">
                  <Icon size={14} className="text-teal-200" /> <span className="flex-1">{l.label}</span> <ChevronRight size={13} className="text-white/30" />
                </button>
              );
            })}
          </div>
        </aside>

        {/* ── Right: workspace ────────────────────────────────────────── */}
        <section className="tk-in min-w-0 space-y-3" style={{ animationDelay: '80ms' }}>
          <div className="grid grid-cols-3 divide-x divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            {[['Recent documents', counts.All], ['Quotations', counts.Quotation], ['Vouchers', counts.Voucher]].map(([l, v]) => (
              <div key={l} className="px-4 py-2.5"><div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">{l}</div><div className="text-xl font-extrabold leading-tight text-[#13234f]">{v}</div></div>
            ))}
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 bg-[#f7f9fc] px-3 py-2.5">
              <Clock size={14} className="text-[#0e8a85]" />
              <h2 className="mr-2 text-[13px] font-extrabold text-[#13234f]">Recent documents</h2>
              <div className="flex rounded-lg border border-slate-200 bg-white p-0.5">
                {FILTERS.map((f) => (
                  <button key={f} type="button" onClick={() => setTypeFilter(f)} className={`rounded-md px-2.5 py-1 text-[11px] font-bold transition ${typeFilter === f ? 'bg-[#173567] text-white' : 'text-slate-500 hover:text-[#173567]'}`}>{f} <span className="opacity-60">{counts[f]}</span></button>
                ))}
              </div>
              <div className="relative ml-auto w-full min-w-[180px] sm:w-64">
                <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search documents…" className="h-8 w-full rounded-md border border-slate-200 bg-white pl-8 pr-2 text-xs focus:border-[#0e8a85] focus:outline-none focus:ring-1 focus:ring-[#0e8a85]" />
              </div>
            </div>

            {loadingDocuments ? (
              <div className="p-10 text-center text-xs font-semibold text-slate-400">Loading documents…</div>
            ) : filtered.length === 0 ? (
              <div className="p-10 text-center text-xs font-semibold text-slate-400">No documents found.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] border-collapse text-left">
                  <thead>
                    <tr className="bg-[#eef3f9] text-[10px] font-bold uppercase tracking-wider text-[#475b7a]">
                      <th className="px-4 py-2.5">Document</th><th className="px-3 py-2.5">Client / Agent</th><th className="px-3 py-2.5">Updated</th><th className="px-3 py-2.5">Status</th><th className="px-3 py-2.5 text-right">Open</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((doc, i) => {
                      const ts = typeStyle[doc.type] || typeStyle.Quotation;
                      const TIcon = ts.icon;
                      const st = statusStyle[doc.status] || statusStyle.Draft;
                      return (
                        <tr key={`${doc.type}-${doc.id}`} onClick={() => navigate(doc.path)} className={`hv-row cursor-pointer border-t border-slate-100 ${i % 2 ? 'bg-[#f9fbfd]' : 'bg-white'}`}>
                          <td className="relative px-4 py-2">
                            <span className={`absolute inset-y-0 left-0 w-1 ${doc.type === 'Voucher' ? 'bg-[#0e8a85]' : 'bg-[#173567]'}`} />
                            <div className="flex items-center gap-2.5">
                              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#eef3f9] text-[#173567]"><TIcon size={15} /></span>
                              <div className="min-w-0">
                                <div className="truncate text-[12.5px] font-bold text-[#13234f]">{doc.title}</div>
                                <div className="font-mono text-[10px] text-slate-400">{doc.type} · {doc.id}</div>
                              </div>
                            </div>
                          </td>
                          <td className="px-3 py-2 text-xs text-slate-700">{doc.clientAgent}</td>
                          <td className="whitespace-nowrap px-3 py-2 text-xs text-slate-500">{formatDate(doc.createdOn)}</td>
                          <td className="px-3 py-2"><span className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10.5px] font-bold" style={{ background: st.bg, color: st.text }}><span className="h-1.5 w-1.5 rounded-full" style={{ background: st.dot }} />{doc.status}</span></td>
                          <td className="px-3 py-2">
                            <div className="flex justify-end"><span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-[#173567] transition group-hover:border-[#0e8a85]"><Eye size={12} /> View</span></div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

