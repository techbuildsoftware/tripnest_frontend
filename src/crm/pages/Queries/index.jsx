import React, { useState } from 'react';
import heroImg from '../../assets/thailand_phiphi.jpg';
import { createPortal } from 'react-dom';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Plus, Search, Download, MoreVertical,
  Eye, Edit, Copy, ArrowRight, X,
  Layers, Sparkles, Activity, FileText, CheckCircle2, XCircle,
  Building, User, Users, Mail, Phone, MapPin, Calendar, Settings, Grid, Plane, Flame, Link, ChevronRight, ChevronDown, ChevronUp, ArrowUpDown, SlidersHorizontal
, MessageSquare } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import usePaginatedRecords from '../../hooks/usePaginatedRecords';
import TablePagination from '../../components/ui/TablePagination';
import useRowSelection from '../../hooks/useRowSelection';
import { BulkDeleteBar, SelectAllCell, SelectCell } from '../../components/ui/BulkSelect';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { formatDate, formatDateTime, isTodayDate, todayIsoInTimeZone } from '../../lib/date';
import toast from 'react-hot-toast';
import { apiClient } from '../../lib/api';
import { TEMPERATURE_TONE } from './LeadPanel';
import LostDialog from './LostDialog';
import ContactButtons from './ContactButtons';
import useLeadMeta from '../../hooks/useLeadMeta';
import { useAuth } from '../../context/AuthContext';
import QueryDetailModal from './QueryDetailModal';
import StatCards from '../../components/ui/StatCards';

const PRIORITIES = ['All', 'Urgent', 'High', 'Medium', 'Normal', 'Cold'];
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
  const [lostId, setLostId] = useState(null);
  const [meta, setMeta] = useLeadMeta();
  const { user } = useAuth();
  const emptyFilters = { temperature: 'All', source: 'All', agentId: 'All', assignee: 'All', destination: 'All', travelFrom: '', travelTo: '', overdue: searchParams.get('overdue') === '1' ? '1' : '' };
  const [lead, setLead] = useState(emptyFilters);
  const setLeadFilter = (key, value) => setLead((current) => ({ ...current, [key]: value }));
  const { records: queries, pagination, summary, loading, setPage, reload } = usePaginatedRecords('/queries', {
    search, filters: { status: statusFilter, priority: priorityFilter, ...lead }, sortBy, sortDir,
  });
  const selection = useRowSelection(queries);
  const statusCount = (status) => status === 'All' ? summary.total : (summary.statusCounts?.[status] || 0);

  const statCards = [
    { key: 'All', label: 'All enquiries', icon: Layers, colors: ['#3157a8', '#13234f'] },
    { key: 'New', label: 'New', icon: Sparkles, colors: ['#45b6ee', '#1d7fc0'] },
    { key: 'Working', label: 'Working', icon: Activity, colors: ['#f9a83c', '#e8740c'] },
    { key: 'Quoted', label: 'Quoted', icon: FileText, colors: ['#9b7bf0', '#6a47c9'] },
    { key: 'Confirmed', label: 'Confirmed', icon: CheckCircle2, colors: ['#19b3a6', '#0b7773'] },
    { key: 'Lost', label: 'Lost', icon: XCircle, colors: ['#f47c8f', '#d63f5c'] },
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
        Object.entries(lead).forEach(([key, value]) => { if (value && value !== 'All') params.set(key, value); });
        const response = await apiClient.get(`/queries?${params.toString()}`);
        const rows = response.data || [];
        all.push(...rows);
        const totalPages = response.pagination?.totalPages || 1;
        if (page >= totalPages || !rows.length) break;
      }
      if (!all.length) { toast.error('No queries to export.'); return; }
      const head = ['Query ID', 'Query Date', 'Travel Date', 'Agent', 'Client', 'Mobile', 'Email', 'Destination', 'Adults', 'Children', 'Source', 'Rating', 'Assigned To', 'Priority', 'Status', 'Follow-up', 'Lost Reason', 'Lost Remarks'];
      const body = all.map((q) => [q.id, formatDate(q.queryDate), formatDate(q.travelDate), q.agentName || '', q.contactPerson || '', q.mobileNumber || '', q.contactEmail || '', q.destination || '', Number(q.adults || 0), Number(q.children || 0), q.leadSource || '', q.leadTemperature || '', q.assignedTo || '', q.priority || '', q.status || '', formatDate(q.followUpDate), q.lostReason || '', q.lostRemarks || '']);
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
    const dup = { ...q, id: undefined, queryDate: todayIsoInTimeZone(), status: 'New', quotations: [], followUpDate: '', lostReason: '', lostRemarks: '', assignedTo: '' };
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
        className={`group cursor-pointer select-none ${active ? '!text-[#0e8a85]' : ''} ${className}`}
      >
        <span className="inline-flex items-center gap-1">
          {children}
          {active ? (sortDir === 'asc' ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />) : <ChevronDown className="h-3 w-3 opacity-0 transition-opacity group-hover:opacity-50" />}
        </span>
      </th>
    );
  };
  const totalCount = statusCount('All');
  const activeFilters = Object.values(lead).filter((value) => value && value !== 'All').length;
  const selectClass = 'h-7 max-w-[150px] cursor-pointer rounded-lg border border-slate-200 bg-slate-50 px-1.5 text-xs font-semibold text-slate-600 outline-none focus:border-[#0e8a85]';
  const picker = (key, title, options) => (
    <select aria-label={title} value={lead[key]} onChange={(e) => setLeadFilter(key, e.target.value)} className={selectClass}>
      <option value="All">{title}</option>
      {options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
    </select>
  );
  const logContact = (q, type) => apiClient.post(`/queries/${encodeURIComponent(q.id)}/activities`, { type, note: `${type} started from the enquiry list` }).then(reload).catch((error) => toast.error(error.message));
  const toggleAuto = async () => {
    try {
      const response = await apiClient.put('/queries/assignment-settings', { auto: !meta.autoAssign });
      setMeta((current) => ({ ...current, autoAssign: response.data.auto }));
      toast.success(response.data.auto ? 'New enquiries will be assigned automatically.' : 'Automatic assignment is off.');
    } catch (error) { toast.error(error.message); }
  };

  return (
    <div className="qlist min-h-full space-y-2.5 bg-gradient-to-b from-[#eaf3f8] to-[#f6f8fc] p-3 sm:px-4">
      <style>{`
        #main-scroll .q-hero h1 { color: #fff !important; font-size: 20px !important }
        #main-scroll .q-hero h1 + p { color: rgba(255,255,255,.88) !important }
      `}</style>

      <div className="q-hero flex flex-wrap items-center gap-3 rounded-2xl bg-cover bg-center px-4 py-3 shadow-[0_16px_32px_-20px_rgba(19,35,79,.7)]" style={{ backgroundImage: `linear-gradient(100deg, rgba(15,28,66,.96) 0%, rgba(19,35,79,.88) 45%, rgba(14,138,133,.72) 100%), url(${heroImg})` }}>
        <div className="mr-auto flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/15 text-white ring-1 ring-white/25"><MessageSquare className="h-5 w-5" /></span>
          <div>
            <h1>Queries</h1>
            <p><b>{totalCount}</b> enquiries · <b>{totalCount ? Math.round((statusCount('Confirmed') / totalCount) * 100) : 0}%</b> confirmed · <b>{statusCount('New') + statusCount('Working')}</b> waiting for a quote</p>
          </div>
        </div>
        <div className="relative min-w-[190px] flex-1 sm:w-72 sm:flex-none">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search ID, agent, destination…" className="h-9 w-full rounded-xl border-0 bg-white pl-9 pr-8 text-xs font-medium text-slate-700 outline-none placeholder:text-slate-400 focus:ring-2 focus:ring-teal-300" />
          {search && <button aria-label="Clear search" onClick={() => setSearch('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"><X className="h-3.5 w-3.5" /></button>}
        </div>
        <button type="button" onClick={() => navigate('/app/reports/leads')} className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-3 text-xs font-bold text-white hover:bg-white/20"><Activity className="h-3.5 w-3.5" /> Performance report</button>
        <button type="button" onClick={exportQueries} disabled={exporting} className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-3 text-xs font-bold text-white hover:bg-white/20 disabled:opacity-60"><Download className="h-3.5 w-3.5" />{exporting ? 'Exporting…' : 'Export'}</button>
        <button onClick={() => navigate('/app/queries/new')} className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#f9a83c] to-[#ef6c0c] px-4 text-xs font-extrabold text-white shadow-lg hover:brightness-110"><Plus className="h-4 w-4" /> New query</button>
      </div>

      {/* Pipeline cards */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        {statCards.map(({ key, label, icon: Icon, colors: [light, dark] }) => {
          const on = statusFilter === key;
          const count = statusCount(key);
          const share = totalCount ? Math.round((count / totalCount) * 100) : 0;
          return (
            <button key={key} type="button" aria-pressed={on} onClick={() => setStatusFilter(key)} className="relative flex items-center gap-2.5 overflow-hidden rounded-xl border px-2.5 py-2 text-left shadow-[0_8px_20px_-16px_rgba(19,35,79,.4)] transition hover:brightness-[1.03]" style={on ? { background: `linear-gradient(135deg, ${light}, ${dark})`, borderColor: dark, color: '#fff' } : { background: `linear-gradient(135deg, #fff 45%, ${light}22)`, borderColor: '#e2e8f0' }}>
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-white" style={{ background: on ? 'rgba(255,255,255,.22)' : `linear-gradient(135deg, ${light}, ${dark})` }}><Icon className="h-4 w-4" /></span>
              <span className="min-w-0 flex-1 leading-tight">
                <span className={`block truncate text-[10px] font-bold uppercase tracking-wide ${on ? 'text-white/85' : 'text-slate-500'}`}>{label}</span>
                <span className={`block text-lg font-extrabold ${on ? 'text-white' : 'text-[#13234f]'}`}>{count}</span>
              </span>
              <span className={`text-[10px] font-bold ${on ? 'text-white/85' : 'text-slate-400'}`}>{share}%</span>
              <span className="absolute bottom-0 left-0 h-[3px]" style={{ width: `${share}%`, background: on ? 'rgba(255,255,255,.7)' : dark }} />
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200/70 bg-white px-2 py-1.5" data-testid="lead-filters">
        <SlidersHorizontal className="mx-1 h-3.5 w-3.5 text-[#0e8a85]" />
        <select value={priorityFilter} onChange={e => setPriorityFilter(e.target.value)} aria-label="Priority filter" className={selectClass}>
          {PRIORITIES.map(p => <option key={p} value={p}>{p === 'All' ? 'All priority' : p}</option>)}
        </select>
        {picker('destination', 'All destinations', meta.destinations.map((v) => [v, v]))}
        {picker('source', 'All sources', meta.sources.map((v) => [v, v]))}
        {picker('temperature', 'All ratings', meta.temperatures.map((v) => [v, v]))}
        {meta.agents.length > 0 && picker('agentId', 'All agents', meta.agents.map((a) => [a.id, a.name]))}
        {meta.consultants.length > 0 && picker('assignee', 'All consultants', [['none', 'Unassigned'], ...meta.consultants.map((c) => [c.id, c.name])])}
        <label className="flex items-center gap-1 text-[11px] font-bold text-slate-500">Travel <input type="date" aria-label="Travel from" value={lead.travelFrom} onChange={(e) => setLeadFilter('travelFrom', e.target.value)} className={selectClass} /></label>
        <label className="flex items-center gap-1 text-[11px] font-bold text-slate-500">to <input type="date" aria-label="Travel to" value={lead.travelTo} onChange={(e) => setLeadFilter('travelTo', e.target.value)} className={selectClass} /></label>
        <button type="button" onClick={() => setLeadFilter('overdue', lead.overdue ? '' : '1')} aria-pressed={Boolean(lead.overdue)} className={`h-7 rounded-lg border px-2.5 text-[11.5px] font-extrabold ${lead.overdue ? 'border-rose-600 bg-rose-600 text-white' : 'border-rose-200 bg-rose-50 text-rose-700'}`}>Overdue follow-ups</button>
        {activeFilters > 0 && <button type="button" onClick={() => setLead({ ...emptyFilters, overdue: '' })} className="text-xs font-bold text-[#0e8a85] underline">Clear</button>}
        {user?.role === 'Administrator' && <label className="ml-auto flex items-center gap-1.5 text-[11px] font-bold text-slate-500"><input type="checkbox" checked={meta.autoAssign} onChange={toggleAuto} /> Auto-assign new enquiries</label>}
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-[0_10px_28px_-20px_rgba(19,35,79,.4)]">
        <div className="overflow-x-auto">
          <table data-sortable="false" className="tn-grid w-full min-w-[1400px]">
            <thead>
              <tr>
                <SelectAllCell selection={selection} disabled={!queries.length} label="queries" />
                <SortTh column="id">Query</SortTh>
                <SortTh column="queryDate">Created</SortTh>
                <SortTh column="contactPerson">Client</SortTh>
                <SortTh column="agentName">Agent</SortTh>
                <th>Source</th>
                <SortTh column="assignedTo">Assigned</SortTh>
                <SortTh column="destination">Destination</SortTh>
                <SortTh column="travelDate">Travel date</SortTh>
                <SortTh column="adults">Pax</SortTh>
                <SortTh column="priority">Priority</SortTh>
                <SortTh column="status">Status</SortTh>
                <SortTh column="followUpDate">Follow-up</SortTh>
                <th className="!text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {queries.map((q) => {
                const st = STATUS_UI[q.status] || STATUS_UI.Lost;
                const pr = PRIORITY_UI[q.priority] || PRIORITY_UI.Normal;
                const fu = followUpState(q);
                return (
                  <tr key={q.id} aria-selected={selection.isSelected(q.id)} className={`hv-row group cursor-pointer ${selection.isSelected(q.id) ? 'bg-teal-50' : 'bg-white hover:bg-slate-50'}`} onClick={() => setViewQuery(q)}>
                    <SelectCell selection={selection} id={q.id} />
                    <td><button onClick={(e) => { e.stopPropagation(); navigate(`/app/queries/${q.id}`); }} className="font-mono text-[11.5px] font-bold text-[#0e8a85] hover:underline">{q.id}</button>{isRecordNew(q.createdAt || q.queryDate) && <span className="ml-1.5 rounded bg-emerald-100 px-1 text-[8.5px] font-extrabold uppercase text-emerald-700">New</span>}</td>
                    <td className="text-slate-500">{formatDate(q.queryDate)}</td>
                    <td><div className="flex items-center gap-2"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-[9px] font-extrabold text-white" style={{ background: toneOf(q.agentName) }}>{initialsOf(q.contactPerson || q.agentName)}</span><span className="inline-block max-w-[170px] overflow-hidden text-ellipsis !whitespace-nowrap font-extrabold text-[#13234f]" title={q.contactPerson}>{q.contactPerson || '—'}</span>{q.duplicateOf?.length > 0 && <span title={`Matches ${q.duplicateOf.join(', ')}`} className="rounded bg-amber-100 px-1 text-[8.5px] font-extrabold uppercase text-amber-800">Duplicate?</span>}</div></td>
                    <td className="max-w-[160px] truncate text-slate-600" title={q.agentName}>{q.agentName || '—'}</td>
                    <td className="text-slate-500">{q.leadSource || '—'}</td>
                    <td className="max-w-[130px] truncate text-slate-600" title={q.assignedTo}>{q.assignedTo || <span className="text-slate-300">—</span>}</td>
                    <td className="max-w-[170px] truncate font-semibold text-slate-700" title={q.destination}>{q.destination || '—'}</td>
                    <td className="font-semibold text-[#13234f]">{formatDate(q.travelDate)}</td>
                    <td className="font-semibold text-slate-600"><b className="text-[#13234f]">{q.adults || 0}</b>A <b className="text-[#13234f]">{q.children || 0}</b>C</td>
                    <td><span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10.5px] font-bold ring-1 ${pr.chip}`}><i className={`h-1.5 w-1.5 rounded-full ${pr.dot}`} />{q.priority || 'Normal'}</span>{q.leadTemperature && <span className={`ml-1 rounded-full px-2 py-0.5 text-[10.5px] font-extrabold ring-1 ${TEMPERATURE_TONE[q.leadTemperature]}`}>{q.leadTemperature}</span>}</td>
                    <td><span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10.5px] font-bold ring-1 ${st.chip}`}><i className={`h-1.5 w-1.5 rounded-full ${st.dot}`} />{q.status}</span></td>
                    <td><span className={`inline-flex items-center gap-1 font-semibold ${fu === 'overdue' ? 'text-rose-600' : fu === 'today' ? 'text-amber-600' : 'text-slate-500'}`}>{formatDate(q.followUpDate)}{fu === 'overdue' && <span className="rounded bg-rose-50 px-1 text-[9px] font-extrabold uppercase">Due</span>}{fu === 'today' && <span className="rounded bg-amber-50 px-1 text-[9px] font-extrabold uppercase">Today</span>}</span></td>
                    <td>
                      <div className="relative flex items-center justify-end gap-1">
                        <ContactButtons query={q} onContact={(type) => logContact(q, type)} />
                        <span className="mx-1 h-5 w-px bg-slate-200" />
                        <button onClick={(e) => { e.stopPropagation(); setViewQuery(q); }} className="grid h-7 w-7 place-items-center rounded-full bg-violet-50 text-violet-600 transition hover:bg-violet-600 hover:text-white" title="View">
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        <button onClick={(e) => { e.stopPropagation(); navigate(`/app/queries/${q.id}`); }} className="grid h-7 w-7 place-items-center rounded-full bg-amber-50 text-amber-600 transition hover:bg-amber-500 hover:text-white" title="Edit">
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
                            aria-label="More actions"
                            className="grid h-7 w-7 place-items-center rounded-full bg-slate-100 text-slate-500 transition hover:bg-[#13234f] hover:text-white"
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
                              {!['Lost', 'Confirmed'].includes(q.status) && <button onClick={(e) => { e.stopPropagation(); setLostId(q.id); setOpenMenuId(null); }} className="flex w-full items-center gap-2.5 px-3.5 py-2 text-[13px] font-medium text-slate-700 hover:bg-slate-50">
                                <XCircle className="h-4 w-4 text-slate-400" /> Mark as lost
                              </button>}
                              <div className="mt-1 border-t border-slate-100 pt-1">
                                <button onClick={(e) => { e.stopPropagation(); setDeleteId(q.id); setOpenMenuId(null); }} className="flex w-full items-center gap-2.5 px-3.5 py-2 text-[13px] font-medium text-rose-600 hover:bg-rose-50">
                                  <X className="h-4 w-4" /> Delete query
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
                <tr><td colSpan="14" className="py-12 text-center">
                  <div className="text-sm font-extrabold text-[#13234f]">No queries found</div>
                  <p className="mt-0.5 text-xs text-slate-400">Try changing the filters, or start a new enquiry.</p>
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
        <TablePagination pagination={pagination} loading={loading} onPageChange={setPage} label="queries" />
      </div>

      <BulkDeleteBar selection={selection} one="query" many="queries" deleteOne={deleteQuery}
        note={() => 'The selected enquiries and their history will be permanently deleted. To keep one for reports, use Mark as lost instead.'}
        onDone={({ failed }) => { if (!failed && selection.allSelected && pagination.page > 1 && pagination.page >= pagination.totalPages) setPage(pagination.page - 1); reload(); }} />

      <ConfirmDialog
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={async () => { try { await deleteQuery(deleteId); reload(); toast.success('Query deleted'); } catch (error) { toast.error(error.message); } }}
        title="Delete Query"
        message="This permanently deletes the enquiry and its history. To keep it for reports, use Mark as lost instead."
        confirmLabel="Delete Query"
      />

      {lostId && <LostDialog reasons={meta.lostReasons} onClose={() => setLostId(null)} onSave={async (values) => {
        try { await apiClient.post(`/queries/${encodeURIComponent(lostId)}/lead`, { status: 'Lost', ...values }); setLostId(null); reload(); toast.success('Marked as lost'); }
        catch (error) { toast.error(error.message); }
      }} />}

      {viewQuery && (
        <QueryDetailModal
          onChanged={(saved) => { setViewQuery(saved); reload(); }}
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
