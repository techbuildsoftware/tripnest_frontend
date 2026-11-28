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

/* ─── Tool cards ──────────────────────────────────────────────────────────── */
const tools = [
  { id: 'quotation-pdf', title: 'Create Quotation PDF', tag: 'PDF', desc: 'Generate professional PDF quotations with multiple options, templates and branding.', btnLabel: 'Create Quotation', c: '#0e8a85', icon: FileText, path: '/app/quotations/new', settingsPath: '/documents/pdf-template-settings' },
  { id: 'voucher', title: 'Create Voucher', tag: 'Voucher', desc: 'Create combined vouchers with flight, hotel, transfer and sightseeing and day-wise itinerary.', btnLabel: 'Create Voucher', c: '#f59e0b', icon: ReceiptText, path: '/app/bookings', settingsPath: '/documents/voucher-template-settings' },
  { id: 'packages', title: 'Ready-Made Packages', tag: 'Library', desc: 'Use pre-designed packages or create your own with pricing, itinerary and marketing content.', btnLabel: 'Browse Packages', c: '#10b981', icon: Package, path: '/app/documents/packages', settingsPath: null },
  { id: 'flyer', title: 'Package Flyer Maker', tag: 'Marketing', desc: 'Create attractive flyers for agents and social media with ready templates.', btnLabel: 'Create Flyer', c: '#8b5cf6', icon: ImageIcon, path: '/app/documents/flyer', settingsPath: null },
];

const quickLinks = [
  { label: 'Quotation Templates', sub: 'Manage PDF templates', icon: FileText, c: '#0e8a85', path: '/app/documents/pdf-template-settings' },
  { label: 'Voucher Templates', sub: 'Manage voucher formats', icon: ReceiptText, c: '#f59e0b', path: '/app/documents/voucher-template-settings' },
  { label: 'Ready-Made Packages', sub: 'Edit or create packages', icon: Package, c: '#10b981', path: '/app/documents/packages' },
  { label: 'Image & Content Library', sub: 'Manage photos & content', icon: ImageIcon, c: '#8b5cf6', path: '/app/documents/media-library' },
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
    <div className="space-y-5 p-3 sm:p-5 lg:p-6">
      <style>{`
        @keyframes tk-rise { from { opacity: 0; transform: translateY(12px) } to { opacity: 1; transform: none } }
        .tk-in { animation: tk-rise .5s cubic-bezier(.2,.7,.2,1) backwards }
        @media (prefers-reduced-motion: reduce) { .tk-in { animation: none } }
      `}</style>

      {/* Header */}
      <div className="tk-in flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#0e8a85]/10 border border-[#0e8a85]/25 text-[#0e8a85]"><Sparkles className="h-5 w-5" /></span>
          <div className="min-w-0">
            <h1 className="page-title">Sales Toolkit</h1>
            <p className="text-xs text-slate-500 sm:text-[13px]">Create professional quotations, vouchers and marketing materials for your Thailand travel packages.</p>
          </div>
        </div>
        <div className="hidden items-center gap-2 md:flex">
          {[['Quotations', counts.Quotation, '#0e8a85'], ['Vouchers', counts.Voucher, '#f59e0b']].map(([label, n, c]) => (
            <span key={label} className="inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-bold" style={{ background: `${c}10`, borderColor: `${c}33`, color: c }}>
              <b className="text-base font-extrabold text-slate-800">{n}</b>{label}
            </span>
          ))}
        </div>
      </div>

      {/* Tool cards */}
      <div className="grid grid-cols-1 gap-3 min-[560px]:grid-cols-2 xl:grid-cols-4 sm:gap-4">
        {tools.map((tool, i) => <ToolCard key={tool.id} tool={tool} index={i} onNavigate={navigate} />)}
      </div>

      {/* Quick links */}
      <section className="tk-in" style={{ animationDelay: '260ms' }}>
        <div className="mb-2.5 flex items-center gap-2.5">
          <span className="grid h-7 w-7 place-items-center rounded-lg bg-[#0e8a85]/10 text-[#0e8a85]"><LayoutTemplate size={14} strokeWidth={2.3} /></span>
          <h2 className="text-[14px] font-extrabold text-[#13234f]">Quick links</h2>
        </div>
        <div className="grid grid-cols-1 gap-2.5 min-[480px]:grid-cols-2 lg:grid-cols-4">
          {quickLinks.map((link) => <QuickLinkCard key={link.label} link={link} onNavigate={navigate} />)}
        </div>
      </section>

      {/* Recent documents */}
      <section className="tk-in overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_1px_3px_rgba(15,23,42,.05)]" style={{ animationDelay: '340ms' }}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2.5">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#0e8a85]/10 text-[#0e8a85]"><Clock size={15} strokeWidth={2.2} /></span>
              <h2 className="text-[14px] font-extrabold text-[#13234f]">Recent documents</h2>
            </div>
            <div className="flex gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1">
              {FILTERS.map((f) => (
                <button key={f} type="button" onClick={() => setTypeFilter(f)} className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-bold transition-all ${typeFilter === f ? 'bg-[#173567] text-white shadow-sm' : 'text-slate-500 hover:bg-white hover:text-[#13234f]'}`}>
                  {f === 'All' ? 'All' : `${f}s`}
                  <span className={`rounded-full px-1.5 py-px text-[10px] font-extrabold ${typeFilter === f ? 'bg-white/20 text-white' : 'bg-slate-200/80 text-slate-500'}`}>{counts[f]}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="relative w-full sm:w-[240px]">
            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search documents…" className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-[13px] text-slate-800 outline-none transition focus:border-[#0e8a85] focus:bg-white focus:ring-2 focus:ring-[#0e8a85]/15" />
          </div>
        </div>

        {/* mobile list */}
        <div className="divide-y divide-slate-100 md:hidden">
          {loadingDocuments && <div className="px-4 py-8 text-center text-[13px] text-slate-400">Loading recent documents…</div>}
          {!loadingDocuments && !filtered.length && <div className="px-4 py-8 text-center text-[13px] text-slate-400">No quotation or generated voucher documents found.</div>}
          {filtered.map((doc) => {
            const ts = typeStyle[doc.type] || typeStyle.Quotation; const ss = statusStyle[doc.status] || statusStyle.Draft;
            return (
              <button key={`m-${doc.type}-${doc.id}`} type="button" onClick={() => navigate(doc.path)} className="flex w-full items-start gap-3 px-3 py-3 text-left active:bg-slate-50">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg" style={{ background: `${ts.c}1a`, color: ts.c }}><ts.icon size={16} /></span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[13px] font-bold text-slate-800">{doc.title}</div>
                  <div className="truncate text-[11px] text-slate-500">{doc.clientAgent} · {formatDate(doc.createdOn)}</div>
                  <div className="mt-1 flex items-center gap-2"><span className="font-mono text-[10px] text-slate-400">{doc.id}</span><span className="inline-flex items-center gap-1 rounded-full px-2 py-px text-[10px] font-bold" style={{ background: ss.bg, color: ss.text }}><i className="h-1.5 w-1.5 rounded-full" style={{ background: ss.dot }} />{doc.status}</span></div>
                </div>
                <ChevronRight size={14} className="mt-2 shrink-0 text-slate-400" />
              </button>
            );
          })}
        </div>

        {/* desktop table */}
        <div className="hidden overflow-x-auto md:block">
          <table className="acct-table w-full">
            <thead className="bg-[#173567]">
              <tr>{['Type', 'Title', 'Client / Agent', 'Created on', 'Status', 'Action'].map((h) => <th key={h} className="table-header">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((doc) => {
                const ts = typeStyle[doc.type] || typeStyle.Quotation; const ss = statusStyle[doc.status] || statusStyle.Draft;
                return (
                  <tr key={`${doc.type}-${doc.id}`} className="table-row group cursor-pointer" onClick={() => navigate(doc.path)}>
                    <td className="table-cell">
                      <span className="inline-flex items-center gap-2 rounded-lg px-2.5 py-1 text-[11px] font-bold" style={{ background: `${ts.c}14`, color: ts.c }}><ts.icon size={13} strokeWidth={2.3} />{doc.type}</span>
                    </td>
                    <td className="table-cell"><div className="text-[13px] font-bold text-slate-800">{doc.title}</div><div className="mt-0.5 font-mono text-[11px] text-slate-400">{doc.id}</div></td>
                    <td className="table-cell text-[13px] text-slate-600">{doc.clientAgent}</td>
                    <td className="table-cell whitespace-nowrap text-[13px] text-slate-500">{formatDate(doc.createdOn)}</td>
                    <td className="table-cell"><span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold" style={{ background: ss.bg, color: ss.text }}><i className="h-1.5 w-1.5 rounded-full" style={{ background: ss.dot }} />{doc.status}</span></td>
                    <td className="table-cell">
                      <div className="flex gap-1.5">
                        {[{ Icon: Eye, title: 'View' }, { Icon: Download, title: 'Download' }, { Icon: MoreHorizontal, title: 'More' }].map(({ Icon: Ic, title }) => (
                          <button key={title} title={title} onClick={(event) => { event.stopPropagation(); navigate(doc.path); }} className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:border-[#0e8a85]/40 hover:bg-[#0e8a85]/5 hover:text-[#0e8a85]">
                            <Ic size={14} />
                          </button>
                        ))}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {!loadingDocuments && !filtered.length && <tr className="no-row-anim"><td colSpan="6" className="px-4 py-10 text-center text-[13px] text-slate-400">No quotation or generated voucher documents found.</td></tr>}
              {loadingDocuments && <tr className="no-row-anim"><td colSpan="6" className="px-4 py-10 text-center text-[13px] text-slate-400">Loading recent documents…</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

/* ─── Tool card ─────────────────────────────────────────────────────────── */
function ToolCard({ tool, index, onNavigate }) {
  const { c } = tool; const Icon = tool.icon;
  return (
    <div className="tk-in group relative flex flex-col overflow-hidden rounded-2xl border p-3.5 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
      style={{ background: `linear-gradient(180deg, ${c}10, ${c}06)`, borderColor: `${c}33`, animationDelay: `${60 + index * 70}ms`, '--tc': c }}>
      <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full opacity-60 blur-2xl transition-opacity duration-500 group-hover:opacity-100" style={{ background: `${c}26` }} />
      <div className="relative hidden h-[116px] items-center justify-center overflow-hidden rounded-xl border bg-white/70 min-[560px]:flex" style={{ borderColor: `${c}26`, backgroundImage: `radial-gradient(${c}1f 1px, transparent 1px)`, backgroundSize: '12px 12px' }}>
        <div className="transition-transform duration-500 group-hover:scale-110"><ToolPreview id={tool.id} iconBg={c} /></div>
      </div>
      <div className="relative mt-3 flex items-center gap-2.5">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl" style={{ background: `${c}22`, color: c }}><Icon size={18} strokeWidth={2.2} /></span>
        <div className="min-w-0">
          <h3 className="truncate text-[15px] font-extrabold text-[#13234f]">{tool.title}</h3>
          <span className="inline-block rounded-md px-1.5 py-px text-[9px] font-bold uppercase tracking-wide" style={{ background: `${c}1c`, color: c }}>{tool.tag}</span>
        </div>
      </div>
      <p className="relative mb-3.5 mt-2 flex-1 text-[12px] leading-relaxed text-slate-500">{tool.desc}</p>
      <div className="relative flex gap-2">
        <button onClick={() => onNavigate(tool.path)} className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl text-[13px] font-bold text-white shadow-md transition-all hover:-translate-y-px hover:shadow-lg"
          style={{ background: `linear-gradient(135deg, ${c}, ${c}cc)`, boxShadow: `0 6px 16px ${c}40` }}>
          {tool.btnLabel}<ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" />
        </button>
        {tool.settingsPath && (
          <button onClick={() => onNavigate(tool.settingsPath)} title="Template settings" className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border bg-white text-slate-500 transition hover:bg-slate-50" style={{ borderColor: `${c}40` }}>
            <Settings size={14} />
          </button>
        )}
      </div>
    </div>
  );
}

/* ─── Quick link card ───────────────────────────────────────────────────── */
function QuickLinkCard({ link, onNavigate }) {
  const Icon = link.icon; const { c } = link;
  return (
    <button onClick={() => onNavigate(link.path)} className="group flex w-full items-center gap-3 rounded-xl border bg-white px-3.5 py-3 text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
      style={{ borderColor: '#e2e8f0' }} onMouseEnter={(e) => { e.currentTarget.style.borderColor = `${c}66`; }} onMouseLeave={(e) => { e.currentTarget.style.borderColor = '#e2e8f0'; }}>
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg transition-transform duration-300 group-hover:scale-105" style={{ background: `${c}18`, color: c }}><Icon size={16} strokeWidth={2.2} /></span>
      <div className="min-w-0 flex-1">
        <div className="truncate text-[13px] font-bold text-slate-800">{link.label}</div>
        <div className="mt-0.5 text-[11px] text-slate-400">{link.sub}</div>
      </div>
      <span className="grid h-6 w-6 place-items-center rounded-full bg-slate-50 text-slate-400 transition-all group-hover:translate-x-0.5 group-hover:bg-white" style={{}}><ChevronRight size={13} /></span>
    </button>
  );
}

/* ─── Tool Preview Illustrations ─────────────────────────────────────────── */
function ToolPreview({ id, iconBg }) {
  if (id === 'quotation-pdf') {
    return (
      <div style={{ position: 'relative', width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ position: 'absolute', width: 68, height: 90, background: 'white', border: '1px solid #b8e3e0', borderRadius: 6, transform: 'rotate(-5deg) translate(-8px, 4px)', boxShadow: '0 2px 8px rgba(14,160,154,0.1)' }}>
          <div style={{ margin: '6px 5px 3px', height: 6, background: '#d3efed', borderRadius: 2 }} />
          {[1,2,3,4].map(i => <div key={i} style={{ margin: '2px 5px', height: 3, background: '#e6f6f5', borderRadius: 1, width: i % 3 === 0 ? '60%' : '90%' }} />)}
        </div>
        <div style={{ position: 'relative', width: 70, height: 92, background: 'white', border: '1.5px solid #14a09a', borderRadius: 7, boxShadow: '0 4px 16px rgba(14,160,154,0.2)' }}>
          <div style={{ height: 18, background: 'linear-gradient(135deg, #14a09a, #0b6f6b)', margin: 5, borderRadius: 4 }} />
          <div style={{ margin: '4px 5px 2px', height: 5, background: '#b8e3e0', borderRadius: 2 }} />
          <div style={{ margin: '2px 5px', height: 3, background: '#d3efed', borderRadius: 1, width: '75%' }} />
          <div style={{ margin: '4px 5px 2px', height: 4, background: '#5fc5bf', borderRadius: 2, width: '55%' }} />
          {[1,2,3].map(i => <div key={i} style={{ margin: '2px 5px', height: 3, background: '#e6f6f5', borderRadius: 1, width: i === 2 ? '60%' : '90%' }} />)}
          <div style={{ position: 'absolute', bottom: 5, right: 5, fontSize: 7, fontWeight: 700, color: '#14a09a', background: '#d3efed', padding: '1px 4px', borderRadius: 3 }}>PDF</div>
        </div>
      </div>
    );
  }
  if (id === 'voucher') {
    return (
      <div style={{ position: 'relative', width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ width: 110, height: 68, background: 'white', border: '1.5px solid #f59e0b', borderRadius: 8, boxShadow: '0 4px 16px rgba(245,158,11,0.2)', overflow: 'hidden' }}>
          <div style={{ height: 22, background: 'linear-gradient(135deg, #f59e0b, #d97706)', display: 'flex', alignItems: 'center', padding: '0 8px', gap: 4 }}>
            <div style={{ width: 12, height: 12, background: 'rgba(255,255,255,0.3)', borderRadius: '50%' }} />
            <div style={{ fontSize: 6, fontWeight: 800, color: 'white', letterSpacing: 1 }}>CONFIRMATION VOUCHER</div>
          </div>
          <div style={{ padding: '5px 8px' }}>
            <div style={{ display: 'flex', gap: 3, marginBottom: 3 }}>
              {['Hotel','Transfer','Activity'].map(t => (
                <div key={t} style={{ fontSize: 5, fontWeight: 700, color: '#d97706', background: '#fef3c7', padding: '1px 3px', borderRadius: 2 }}>{t}</div>
              ))}
            </div>
            <div style={{ height: 3, background: '#fde68a', borderRadius: 1, marginBottom: 2 }} />
            <div style={{ height: 3, background: '#fef3c7', borderRadius: 1, width: '70%' }} />
          </div>
        </div>
      </div>
    );
  }
  if (id === 'packages') {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, width: '100%', height: '100%' }}>
        {[{ label: 'Bangkok\nPattaya', color: '#10b981' }, { label: 'Phuket\nKrabi', color: '#0891b2' }].map((pkg, i) => (
          <div key={i} style={{ width: 58, height: 75, borderRadius: 8, background: `linear-gradient(160deg, ${pkg.color}dd 0%, ${pkg.color} 100%)`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', boxShadow: `0 4px 12px ${pkg.color}44`, border: '2px solid white' }}>
            <Star size={12} color="gold" fill="gold" style={{ marginBottom: 4 }} />
            <div style={{ fontSize: 7, fontWeight: 800, color: 'white', textAlign: 'center', lineHeight: 1.3, whiteSpace: 'pre-line' }}>{pkg.label}</div>
            <div style={{ fontSize: 6, color: 'rgba(255,255,255,0.8)', marginTop: 4 }}>PACKAGE</div>
          </div>
        ))}
      </div>
    );
  }
  if (id === 'flyer') {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5, width: '100%', height: '100%' }}>
        {[
          { bg: 'linear-gradient(160deg, #8b5cf6 0%, #6d28d9 100%)', label: 'THAILAND\nFAMILY PACKAGE' },
          { bg: 'linear-gradient(160deg, #ec4899 0%, #db2777 100%)', label: 'HONEYMOON\nSIMULATOR' },
        ].map((f, i) => (
          <div key={i} style={{ width: 55, height: 75, borderRadius: 8, background: f.bg, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', padding: 6, boxShadow: '0 4px 12px rgba(139,92,246,0.3)', border: '2px solid white' }}>
            <div style={{ fontSize: 6, fontWeight: 800, color: 'white', textAlign: 'center', lineHeight: 1.3, whiteSpace: 'pre-line' }}>{f.label}</div>
          </div>
        ))}
      </div>
    );
  }
  return null;
}
