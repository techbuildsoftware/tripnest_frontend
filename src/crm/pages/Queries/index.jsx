import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Plus, Search, Download, MoreVertical,
  Eye, Edit, Copy, ArrowRight, X,
  Layers, Sparkles, Activity, FileText, CheckCircle2, XCircle,
  Building, User, Users, Mail, Phone, MapPin, Calendar, Settings, Grid, Plane, Flame, Link, ChevronRight, ChevronDown, ChevronUp, ArrowUpDown, SlidersHorizontal
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import usePaginatedRecords from '../../hooks/usePaginatedRecords';
import TablePagination from '../../components/ui/TablePagination';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { formatDate, formatDateTime, isTodayDate, todayIsoInTimeZone } from '../../lib/date';
import toast from 'react-hot-toast';
import { apiClient } from '../../lib/api';
import QueryDetailModal from './QueryDetailModal';
import StatCards from '../../components/ui/StatCards';

const PRIORITIES = ['All', 'Urgent', 'High', 'Medium', 'Normal'];
const STATUSES = ['All', 'New', 'Working', 'Quoted', 'Confirmed', 'Lost'];

const isRecordNew = (date) => isTodayDate(date);

export default function Queries() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { deleteQuery, addQuery } = useApp();
  const [search, setSearch] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState(() => STATUSES.includes(searchParams.get('status')) ? searchParams.get('status') : 'All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [sortBy, setSortBy] = useState('queryDate');
  const [sortDir, setSortDir] = useState('desc');
  const [deleteId, setDeleteId] = useState(null);
  const [openMenuId, setOpenMenuId] = useState(null);
  const [menuPos, setMenuPos] = useState({ top: 0, right: 0 });
  const [viewQuery, setViewQuery] = useState(null);
  const { records: queries, pagination, summary, loading, setPage, reload } = usePaginatedRecords('/queries', {
    search, filters: { status: statusFilter, priority: priorityFilter }, sortBy, sortDir,
  });
  const statusCount = (status) => status === 'All' ? summary.total : (summary.statusCounts?.[status] || 0);

  const statCards = [
    { label: 'Total', count: statusCount('All'), icon: Layers, gradient: 'from-blue-500 to-indigo-600', shadow: 'shadow-blue-500/20', textColor: 'text-blue-500' },
    { label: 'New', count: statusCount('New'), icon: Sparkles, gradient: 'from-purple-500 to-pink-600', shadow: 'shadow-purple-500/20', textColor: 'text-purple-500' },
    { label: 'Working', count: statusCount('Working'), icon: Activity, gradient: 'from-amber-400 to-orange-500', shadow: 'shadow-orange-500/20', textColor: 'text-orange-500' },
    { label: 'Quoted', count: statusCount('Quoted'), icon: FileText, gradient: 'from-sky-400 to-blue-500', shadow: 'shadow-sky-500/20', textColor: 'text-sky-500' },
    { label: 'Confirmed', count: statusCount('Confirmed'), icon: CheckCircle2, gradient: 'from-emerald-400 to-green-600', shadow: 'shadow-emerald-500/20', textColor: 'text-emerald-500' },
    { label: 'Lost', count: statusCount('Lost'), icon: XCircle, gradient: 'from-slate-400 to-slate-600', shadow: 'shadow-slate-500/20', textColor: 'text-slate-500' },
  ];

  const [exporting, setExporting] = useState(false);
  const exportQueries = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      // Export every record matching the current search / filters, not just the visible page.
      const all = [];
      const limit = 100;
      for (let page = 1; page <= 200; page += 1) {
        const params = new URLSearchParams({ page: String(page), limit: String(limit), summary: 'false' });
        if (search.trim()) params.set('search', search.trim());
        if (sortBy) params.set('sortBy', sortBy);
        if (sortDir) params.set('sortDir', sortDir);
        if (statusFilter && statusFilter !== 'All') params.set('status', statusFilter);
        if (priorityFilter && priorityFilter !== 'All') params.set('priority', priorityFilter);
        const response = await apiClient.get(`/queries?${params.toString()}`);
        const rows = response.data || [];
        all.push(...rows);
        const totalPages = response.pagination?.totalPages || 1;
        if (page >= totalPages || !rows.length) break;
      }
      if (!all.length) { toast.error('No queries to export.'); return; }
      const head = ['Query ID', 'Query Date', 'Travel Date', 'Agent', 'Client', 'Destination', 'Adults', 'Children', 'Priority', 'Status', 'Follow-up'];
      const body = all.map((q) => [q.id, formatDate(q.queryDate), formatDate(q.travelDate), q.agentName || '', q.contactPerson || '', q.destination || '', Number(q.adults || 0), Number(q.children || 0), q.priority || '', q.status || '', formatDate(q.followUpDate)]);
      const esc = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const html = `<html xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"><style>table{border-collapse:collapse;font-family:Calibri,Arial;font-size:11pt}th{background:#173567;color:#ffffff;font-weight:bold;border:1px solid #0f2547;padding:6px 10px;text-align:left}td{border:1px solid #cbd5e1;padding:5px 10px;mso-number-format:"\\@"}td.n{mso-number-format:"0";text-align:right}tr:nth-child(even) td{background:#f1f5f9}</style></head><body><table><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${body.map((r) => `<tr>${r.map((v) => `<td${typeof v === 'number' ? ' class="n"' : ''}>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></body></html>`;
      const url = URL.createObjectURL(new Blob([html], { type: 'application/vnd.ms-excel;charset=utf-8' }));
      const a = document.createElement('a');
      a.href = url; a.download = `queries-${new Date().toISOString().slice(0, 10)}.xls`; a.click();
      URL.revokeObjectURL(url);
      toast.success(`Exported ${all.length} queries.`);
    } catch (error) {
      toast.error(error.message || 'Export failed.');
    } finally {
      setExporting(false);
    }
  };

  const handleSort = (col) => {
    if (sortBy === col) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortBy(col); setSortDir('desc'); }
  };

  const handleDuplicate = async (q) => {
    const dup = { ...q, id: undefined, queryDate: todayIsoInTimeZone(), status: 'New', quotations: [] };
    try { await addQuery(dup); reload(); toast.success('Query duplicated!'); }
    catch (error) { toast.error(error.message); }
  };

  const PRIORITY_UI = {
    Urgent: { dot: 'bg-rose-500', chip: 'bg-rose-50 text-rose-600 ring-rose-200' },
    High: { dot: 'bg-orange-500', chip: 'bg-orange-50 text-orange-600 ring-orange-200' },
    Medium: { dot: 'bg-amber-400', chip: 'bg-amber-50 text-amber-600 ring-amber-200' },
    Normal: { dot: 'bg-slate-400', chip: 'bg-slate-100 text-slate-500 ring-slate-200' },
    Cold: { dot: 'bg-sky-400', chip: 'bg-sky-50 text-sky-600 ring-sky-200' },
  };
  const STATUS_UI = {
    New: { dot: 'bg-sky-500', chip: 'bg-sky-50 text-sky-700 ring-sky-200', bar: '#0ea5e9' },
    Working: { dot: 'bg-amber-500', chip: 'bg-amber-50 text-amber-700 ring-amber-200', bar: '#f59e0b' },
    Quoted: { dot: 'bg-violet-500', chip: 'bg-violet-50 text-violet-700 ring-violet-200', bar: '#8b5cf6' },
    Confirmed: { dot: 'bg-emerald-500', chip: 'bg-emerald-50 text-emerald-700 ring-emerald-200', bar: '#10b981' },
    Lost: { dot: 'bg-rose-500', chip: 'bg-rose-50 text-rose-700 ring-rose-200', bar: '#f43f5e' },
  };
  const AVATAR_TONES = ['#13234f', '#0e8a85', '#7c3aed', '#0284c7', '#d97706', '#e11d48'];
  const initialsOf = (name = '') => String(name).split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?';
  const toneOf = (name = '') => AVATAR_TONES[[...String(name)].reduce((a, c) => a + c.charCodeAt(0), 0) % AVATAR_TONES.length];
  const todayIso = todayIsoInTimeZone();
  const followUpState = (q) => {
    const d = String(q.followUpDate || '').slice(0, 10);
    if (!d || q.status === 'Confirmed' || q.status === 'Lost') return 'none';
    if (d < todayIso) return 'overdue';
    if (d === todayIso) return 'today';
    return 'upcoming';
  };
  const SortTh = ({ column, children, className = '' }) => {
    const active = sortBy === column;
    return (
      <th
        onClick={() => handleSort(column)}
        aria-sort={active ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}
        className={`group cursor-pointer select-none whitespace-nowrap px-3 py-3 text-left text-[10px] font-extrabold uppercase tracking-[0.09em] ${active ? 'text-[#5eead4]' : 'text-white/80 hover:bg-white/10 hover:text-white'} ${className}`}
      >
        <span className="inline-flex items-center gap-1">
          {children}
          {active ? (sortDir === 'asc' ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />) : <ChevronDown className="h-3 w-3 opacity-0 transition-opacity group-hover:opacity-50" />}
        </span>
      </th>
    );
  };
  const totalCount = statusCount('All');
  const activeFilters = (statusFilter !== 'All' ? 1 : 0) + (priorityFilter !== 'All' ? 1 : 0) + (search.trim() ? 1 : 0);

  return (
    <div className="qlist space-y-4 p-6">
      <style>{`
        @keyframes ql-rise { from { opacity: 0; transform: translateY(10px) } to { opacity: 1; transform: none } }
        .qlist .ql-in { animation: ql-rise .45s cubic-bezier(.2,.7,.2,1) both }
        .qlist tbody tr.ql-row { animation: ql-rise .35s cubic-bezier(.2,.7,.2,1) both }
        .qlist tbody tr.ql-row:hover { background: linear-gradient(90deg, rgba(14,138,133,.07), rgba(14,138,133,.015)) }
        @media (prefers-reduced-motion: reduce) { .qlist .ql-in, .qlist tbody tr.ql-row { animation: none } }
      `}</style>

      {/* Header */}
      <div className="ql-in flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-[#0e8a85]/25 bg-[#0e8a85]/10 text-[#0e8a85]"><Search className="h-5 w-5" /></div>
            <div className="min-w-0">
              <h1 className="text-[22px] font-extrabold leading-tight tracking-tight text-[#13234f]">Queries</h1>
              <p className="mt-0.5 text-xs text-slate-400 sm:text-[13px]"><b className="font-extrabold text-[#0e8a85]">{totalCount}</b> travel enquiries &amp; leads in your pipeline</p>
            </div>
          </div>
          <button type="button" title="Filters" aria-expanded={filtersOpen} onClick={() => setFiltersOpen(o => !o)} className={`relative grid h-9 w-9 shrink-0 place-items-center rounded-xl border shadow-sm sm:hidden ${filtersOpen ? 'border-[#0e8a85]/40 bg-[#0e8a85]/10 text-[#0e8a85]' : 'border-slate-200 bg-white text-slate-600'}`}>
            <SlidersHorizontal className="h-4 w-4" />
            {activeFilters > 0 && <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#0e8a85]" />}
          </button>
        </div>

        <div className="flex max-w-4xl flex-1 flex-col items-center gap-2 sm:flex-row xl:ml-auto">
          <div className="relative w-full flex-1">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search by Query ID, agent, destination…"
              className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-8 text-[12.5px] font-medium text-slate-700 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-[#0e8a85] focus:ring-4 focus:ring-[#0e8a85]/10"
            />
            {search && <button onClick={() => setSearch('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"><X className="h-3.5 w-3.5" /></button>}
          </div>
          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} aria-label="Status filter" className={`${filtersOpen ? 'block' : 'hidden'} h-10 w-full flex-shrink-0 cursor-pointer rounded-xl border border-slate-200 bg-white px-3 text-[12.5px] font-bold text-[#13234f] shadow-sm outline-none focus:border-[#0e8a85] sm:block sm:w-32`}>
            {STATUSES.map(s => <option key={s} value={s}>{s === 'All' ? 'All status' : s}</option>)}
          </select>
          <select value={priorityFilter} onChange={e => setPriorityFilter(e.target.value)} aria-label="Priority filter" className={`${filtersOpen ? 'block' : 'hidden'} h-10 w-full flex-shrink-0 cursor-pointer rounded-xl border border-slate-200 bg-white px-3 text-[12.5px] font-bold text-[#13234f] shadow-sm outline-none focus:border-[#0e8a85] sm:block sm:w-32`}>
            {PRIORITIES.map(p => <option key={p} value={p}>{p === 'All' ? 'All priority' : p}</option>)}
          </select>
          <div className="flex w-full shrink-0 items-center gap-2 sm:w-auto">
            <button type="button" onClick={exportQueries} disabled={exporting} className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-[12.5px] font-bold text-slate-600 shadow-sm transition hover:border-[#0e8a85]/40 hover:text-[#0e8a85] disabled:opacity-60 sm:w-auto"><Download className="h-3.5 w-3.5" /> {exporting ? 'Exporting…' : 'Export'}</button>
            <button onClick={() => navigate('/app/queries/new')} className="inline-flex h-10 w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-4 text-[12.5px] font-bold text-white shadow-lg shadow-[#0e8a85]/30 transition hover:-translate-y-0.5 sm:w-auto" style={{ background: 'linear-gradient(135deg,#0e8a85,#13234f)' }}>
              <Plus className="h-4 w-4" /> New Query
            </button>
          </div>
        </div>
      </div>

      {/* Stat cards */}
      <StatCards
        cards={statCards}
        active={statusFilter === 'All' ? 'Total' : statusFilter}
        onSelect={(c) => setStatusFilter(c.label === 'Total' ? 'All' : c.label)}
        cols="grid-cols-2 md:grid-cols-3 xl:grid-cols-6"
      />

      {/* Table */}
      <div className="ql-in overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(19,35,79,.04),0_14px_32px_-22px_rgba(19,35,79,.28)]" style={{ animationDelay: '120ms' }}>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-[#173567]">
              <tr>
                <SortTh column="id" className="pl-5">Query ID</SortTh>
                <SortTh column="queryDate">Query Date</SortTh>
                <SortTh column="travelDate">Travel Date</SortTh>
                <SortTh column="agentName">Agent</SortTh>
                <SortTh column="contactPerson">Client</SortTh>
                <SortTh column="destination">Destination</SortTh>
                <SortTh column="adults">Pax</SortTh>
                <SortTh column="priority">Priority</SortTh>
                <SortTh column="status">Status</SortTh>
                <SortTh column="followUpDate">Follow-up</SortTh>
                <th className="whitespace-nowrap px-3 py-3 text-right text-[10px] font-extrabold uppercase tracking-[0.09em] text-white/80">Actions</th>
              </tr>
            </thead>
            <tbody className="[&>tr>td]:border-b [&>tr>td]:border-slate-100">
              {queries.map((q, idx) => {
                const st = STATUS_UI[q.status] || STATUS_UI.Lost;
                const pr = PRIORITY_UI[q.priority] || PRIORITY_UI.Normal;
                const fu = followUpState(q);
                const dests = String(q.destination || '').split(',').map((d) => d.trim()).filter(Boolean);
                return (
                  <tr key={q.id} className="ql-row group cursor-pointer transition-colors" style={{ animationDelay: `${Math.min(idx, 14) * 22}ms` }} onClick={() => setViewQuery(q)}>
                    <td className="whitespace-nowrap py-2.5 pl-5 pr-3">
                      <div className="flex items-center gap-1.5">
                        <button onClick={(e) => { e.stopPropagation(); navigate(`/app/queries/${q.id}`); }} className="rounded-md bg-[#0e8a85]/8 px-1.5 py-0.5 font-mono text-[11.5px] font-bold text-[#0e8a85] transition hover:bg-[#0e8a85]/15" style={{ background: 'rgba(14,138,133,.08)' }}>
                          {q.id}
                        </button>
                        {isRecordNew(q.createdAt || q.queryDate) && (
                          <span className="rounded-full bg-emerald-100 px-1.5 py-0.5 text-[8.5px] font-extrabold uppercase tracking-wide text-emerald-700">New</span>
                        )}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-xs font-medium text-slate-500">{formatDate(q.queryDate)}</td>
                    <td className="whitespace-nowrap px-3 py-2.5">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#13234f]"><Plane className="h-3 w-3 text-[#0e8a85]" />{formatDate(q.travelDate)}</span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5">
                      <div className="flex items-center gap-2">
                        <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-[9px] font-extrabold text-white" style={{ background: toneOf(q.agentName) }}>{initialsOf(q.agentName)}</span>
                        <span className="text-[12.5px] font-bold text-[#13234f]">{q.agentName || '—'}</span>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-[12.5px] text-slate-600">{q.contactPerson || '—'}</td>
                    <td className="px-3 py-2.5">
                      <div className="flex flex-wrap gap-1">
                        {dests.length ? dests.map((d) => (
                          <span key={d} className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-slate-50 px-2 py-0.5 text-[11.5px] font-semibold text-slate-600 ring-1 ring-slate-200"><MapPin className="h-2.5 w-2.5 text-[#0e8a85]" />{d}</span>
                        )) : <span className="text-xs text-slate-300">—</span>}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5">
                      <span className="inline-flex items-center gap-1 rounded-lg bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-500 ring-1 ring-slate-100">
                        <Users className="h-3 w-3 text-slate-400" />
                        <b className="text-[#13234f]">{q.adults || 0}</b>A <b className="text-[#13234f]">{q.children || 0}</b>C
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5">
                      <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold ring-1 ${pr.chip}`}><i className={`h-1.5 w-1.5 rounded-full ${pr.dot}`} />{q.priority || 'Normal'}</span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5">
                      <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold ring-1 ${st.chip}`}><i className={`h-1.5 w-1.5 rounded-full ${st.dot}`} />{q.status}</span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5">
                      <span className={`inline-flex items-center gap-1 text-xs font-semibold ${fu === 'overdue' ? 'text-rose-600' : fu === 'today' ? 'text-amber-600' : 'text-slate-500'}`}>
                        {fu === 'overdue' && <i className="h-1.5 w-1.5 rounded-full bg-rose-500" />}
                        {fu === 'today' && <i className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-500" />}
                        {formatDate(q.followUpDate)}
                        {fu === 'overdue' && <span className="rounded bg-rose-50 px-1 text-[9px] font-extrabold uppercase">Due</span>}
                        {fu === 'today' && <span className="rounded bg-amber-50 px-1 text-[9px] font-extrabold uppercase">Today</span>}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="relative flex items-center justify-end gap-0.5">
                        <button onClick={(e) => { e.stopPropagation(); setViewQuery(q); }} className="rounded-lg p-1.5 text-slate-400 transition hover:bg-[#0e8a85]/10 hover:text-[#0e8a85]" title="View">
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        <button onClick={(e) => { e.stopPropagation(); navigate(`/app/queries/${q.id}`); }} className="rounded-lg p-1.5 text-slate-400 transition hover:bg-[#0e8a85]/10 hover:text-[#0e8a85]" title="Edit">
                          <Edit className="h-3.5 w-3.5" />
                        </button>
                        <div className="relative">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              if (openMenuId === q.id) {
                                setOpenMenuId(null);
                              } else {
                                const rect = e.currentTarget.getBoundingClientRect();
                                const spaceBelow = window.innerHeight - rect.bottom;
                                const menuHeight = 220;
                                if (spaceBelow < menuHeight) {
                                  setMenuPos({ bottom: window.innerHeight - rect.top, right: window.innerWidth - rect.right });
                                } else {
                                  setMenuPos({ top: rect.bottom, right: window.innerWidth - rect.right });
                                }
                                setOpenMenuId(q.id);
                              }
                            }}
                            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                          >
                            <MoreVertical className="h-3.5 w-3.5" />
                          </button>
                          {openMenuId === q.id && createPortal(
                            <div
                              className="fixed z-[100] mt-1 w-52 rounded-2xl border border-slate-200 bg-white py-1.5 shadow-dropdown fade-in"
                              style={menuPos}
                            >
                              <button onClick={(e) => { e.stopPropagation(); setViewQuery(q); setOpenMenuId(null); }} className="flex w-full items-center gap-2.5 px-3.5 py-2 text-[13px] font-medium text-slate-700 hover:bg-slate-50">
                                <Eye className="h-4 w-4 text-slate-400" /> View details
                              </button>
                              <button onClick={(e) => { e.stopPropagation(); navigate(`/app/queries/${q.id}`); setOpenMenuId(null); }} className="flex w-full items-center gap-2.5 px-3.5 py-2 text-[13px] font-medium text-slate-700 hover:bg-slate-50">
                                <Edit className="h-4 w-4 text-slate-400" /> Edit query
                              </button>
                              <button onClick={(e) => { e.stopPropagation(); handleDuplicate(q); setOpenMenuId(null); }} className="flex w-full items-center gap-2.5 px-3.5 py-2 text-[13px] font-medium text-slate-700 hover:bg-slate-50">
                                <Copy className="h-4 w-4 text-slate-400" /> Duplicate
                              </button>
                              <button onClick={(e) => { e.stopPropagation(); navigate(`/app/quotations/new?query=${encodeURIComponent(q.id)}`); setOpenMenuId(null); }} className="flex w-full items-center gap-2.5 px-3.5 py-2 text-[13px] font-bold text-[#0e8a85] hover:bg-[#0e8a85]/5">
                                <ArrowRight className="h-4 w-4" /> Convert to quotation
                              </button>
                              <div className="mt-1 border-t border-slate-100 pt-1">
                                <button onClick={(e) => { e.stopPropagation(); setDeleteId(q.id); setOpenMenuId(null); }} className="flex w-full items-center gap-2.5 px-3.5 py-2 text-[13px] font-medium text-rose-600 hover:bg-rose-50">
                                  <X className="h-4 w-4" /> Close query
                                </button>
                              </div>
                            </div>,
                            document.body
                          )}
                        </div>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {!loading && queries.length === 0 && (
                <tr><td colSpan="11" className="py-14 text-center">
                  <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-400"><Search className="h-5 w-5" /></span>
                  <div className="mt-3 text-sm font-semibold text-slate-500">No queries found</div>
                  <p className="mt-0.5 text-xs text-slate-400">Try changing the filters, or start a new enquiry.</p>
                  <button onClick={() => navigate('/app/queries/new')} className="mx-auto mt-4 inline-flex h-9 items-center gap-1.5 rounded-xl px-4 text-xs font-bold text-white shadow-lg shadow-[#0e8a85]/30" style={{ background: 'linear-gradient(135deg,#0e8a85,#13234f)' }}><Plus className="h-4 w-4" /> Create first query</button>
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
        <TablePagination pagination={pagination} loading={loading} onPageChange={setPage} label="queries" />
      </div>

      <ConfirmDialog
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={async () => { try { await deleteQuery(deleteId); reload(); toast.success('Query closed'); } catch (error) { toast.error(error.message); } }}
        title="Close Query"
        message="Are you sure you want to close this query? This action cannot be undone."
        confirmLabel="Close Query"
      />

      {viewQuery && (
        <QueryDetailModal
          query={viewQuery}
          onClose={() => setViewQuery(null)}
          onEdit={() => { const id = viewQuery.id; setViewQuery(null); navigate(`/app/queries/${id}`); }}
          onQuote={() => { const id = viewQuery.id; setViewQuery(null); navigate(`/app/quotations/new?query=${encodeURIComponent(id)}`); }}
        />
      )}

      {/* Close menus on outside click */}
      {openMenuId && <div className="fixed inset-0 z-10" onClick={() => setOpenMenuId(null)} />}
    </div>
  );
}
