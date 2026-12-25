import React, { useState } from 'react';
import PageHero, { StatCard, heroButton, heroPrimary } from '../../components/ui/PageHero';
import { createPortal } from 'react-dom';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Plus, Search, Download, MoreVertical, Eye, Edit, Copy, X, BookOpen,
  Layers, FileEdit, Send, Clock, Edit3, CheckSquare, CheckCircle2, XCircle
, FileText } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import usePaginatedRecords from '../../hooks/usePaginatedRecords';
import MiniBars from '../../components/ui/MiniBars';
import StatusBadge from '../../components/ui/StatusBadge';
import TablePagination from '../../components/ui/TablePagination';
import RemoteSortHeader from '../../components/ui/RemoteSortHeader';
import useRowSelection from '../../hooks/useRowSelection';
import { BulkDeleteBar, SelectAllCell, SelectCell } from '../../components/ui/BulkSelect';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { formatDate, isTodayDate } from '../../lib/date';
import { apiClient } from '../../lib/api';
import { downloadExcelTable } from '../../lib/exportTable';
import StatCards from '../../components/ui/StatCards';
import toast from 'react-hot-toast';

const STATUSES = ['All', 'Draft', 'Sent', 'Follow-up', 'Revised', 'Accepted', 'Confirmed', 'Rejected', 'Expired', 'Cancelled'];

const isRecordNew = (date) => isTodayDate(date);

export default function Quotations() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { deleteQuotation, addQuotation, convertQuotationToBooking } = useApp();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState(() => STATUSES.includes(searchParams.get('status')) ? searchParams.get('status') : 'All');
  const [sortBy, setSortBy] = useState('updatedAt');
  const [sortDir, setSortDir] = useState('desc');
  const [deleteId, setDeleteId] = useState(null);
  const [openMenuId, setOpenMenuId] = useState(null);
  const [menuPos, setMenuPos] = useState({ top: 0, right: 0 });
  const { records: quotations, pagination, summary, loading, setPage, reload } = usePaginatedRecords('/quotations', {
    search, filters: { status: statusFilter }, sortBy, sortDir,
  });
  const selection = useRowSelection(quotations);
  const statusCount = (status) => status === 'All' ? summary.total : (summary.statusCounts?.[status] || 0);
  const [exporting, setExporting] = useState(false);
  const exportQuotations = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      // Export every quotation matching the current search / status, not just the visible page.
      const all = [];
      for (let page = 1; page <= 200; page += 1) {
        const params = new URLSearchParams({ page: String(page), limit: '100', summary: 'false' });
        if (search.trim()) params.set('search', search.trim());
        if (sortBy) params.set('sortBy', sortBy);
        if (sortDir) params.set('sortDir', sortDir);
        if (statusFilter && statusFilter !== 'All') params.set('status', statusFilter);
        const response = await apiClient.get(`/quotations?${params.toString()}`);
        const rows = response.data || [];
        all.push(...rows);
        if (page >= (response.pagination?.totalPages || 1) || !rows.length) break;
      }
      if (!all.length) { toast.error('No quotations to export.'); return; }
      downloadExcelTable({
        filename: `quotations-${new Date().toISOString().slice(0, 10)}`,
        head: ['Quotation ID', 'Version', 'Agent', 'Guest', 'Travel Date', 'Adults', 'Children', 'Selling Price', 'Margin %', 'Status', 'Valid Until'],
        rows: all.map((q) => [q.id, q.version ? `V${String(q.version).replace(/^v/i, '')}` : '', q.agentName || '', q.guestName || '', formatDate(q.travelDate), Number(q.adults || 0), Number(q.children || 0), Number(q.pricing?.totalSelling || 0), Number(q.pricing?.margin || 0), q.status || '', formatDate(q.validUntil)]),
      });
      toast.success(`Exported ${all.length} quotations.`);
    } catch (error) {
      toast.error(error.message || 'Export failed.');
    } finally {
      setExporting(false);
    }
  };

  const handleSort = (column) => {
    if (sortBy === column) setSortDir((current) => current === 'asc' ? 'desc' : 'asc');
    else { setSortBy(column); setSortDir('asc'); }
  };

  const statCards = [
    { label: 'Total', count: statusCount('All'), icon: Layers, gradient: 'from-blue-500 to-indigo-600', shadow: 'shadow-blue-500/20', textColor: 'text-blue-500' },
    { label: 'Draft', count: statusCount('Draft'), icon: FileEdit, gradient: 'from-slate-400 to-slate-500', shadow: 'shadow-slate-500/20', textColor: 'text-slate-500' },
    { label: 'Sent', count: statusCount('Sent'), icon: Send, gradient: 'from-sky-400 to-blue-500', shadow: 'shadow-sky-500/20', textColor: 'text-sky-500' },
    { label: 'Follow-up', count: statusCount('Follow-up'), icon: Clock, gradient: 'from-purple-500 to-pink-600', shadow: 'shadow-purple-500/20', textColor: 'text-purple-500' },
    { label: 'Revised', count: statusCount('Revised'), icon: Edit3, gradient: 'from-amber-400 to-orange-500', shadow: 'shadow-orange-500/20', textColor: 'text-orange-500' },
    { label: 'Accepted', count: statusCount('Accepted'), icon: CheckSquare, gradient: 'from-teal-400 to-emerald-500', shadow: 'shadow-emerald-500/20', textColor: 'text-emerald-500' },
    { label: 'Confirmed', count: statusCount('Confirmed'), icon: CheckCircle2, gradient: 'from-emerald-500 to-green-600', shadow: 'shadow-green-500/20', textColor: 'text-green-500' },
    { label: 'Rejected', count: statusCount('Rejected'), icon: XCircle },
    { label: 'Expired', count: statusCount('Expired'), icon: Clock },
    { label: 'Cancelled', count: statusCount('Cancelled'), icon: XCircle, gradient: 'from-red-400 to-red-600', shadow: 'shadow-red-500/20', textColor: 'text-red-500' },
  ];

  const fmt = (n) => `฿${Number(n || 0).toLocaleString()}`;

  const handleConvert = async (id) => {
    const quotation = quotations.find((item) => item.id === id);
    if (quotation?.bookingId) { toast.error(`This quotation is already booked as ${quotation.bookingId}.`); return; }
    try {
      const booking = await convertQuotationToBooking(id);
      if (booking) { reload(); toast.success(`Booking ${booking.id} created!`); navigate(`/app/bookings/${booking.id}`); }
    } catch (error) { toast.error(error.message); }
  };

  const handleDuplicate = async (q) => {
    const dup = { ...q, id: undefined, status: 'Draft', version: 1, versions: [], createdAt: new Date().toISOString() };
    try { await addQuotation(dup); reload(); toast.success('Quotation duplicated!'); }
    catch (error) { toast.error(error.message); }
  };

  const SortTh = ({ column, children, className = '' }) => (
    <RemoteSortHeader column={column} sortBy={sortBy} sortDir={sortDir} onSort={handleSort} className={className}>{children}</RemoteSortHeader>
  );
  const CARD_TONE = { All: 'navy', Draft: 'slate', Sent: 'sky', 'Follow-up': 'violet', Revised: 'amber', Accepted: 'teal', Confirmed: 'green', Rejected: 'rose', Expired: 'slate', Cancelled: 'rose' };
  const initialsOf = (name = '') => String(name).split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?';
  const TONE = { Draft: '#94a3b8', Sent: '#0ea5e9', 'Follow-up': '#8b5cf6', Revised: '#f59e0b', Accepted: '#14b8a6', Confirmed: '#10b981', Rejected: '#e11d48', Expired: '#64748b', Cancelled: '#f43f5e' };

  return (
    <div className="min-h-full space-y-2.5 bg-gradient-to-b from-[#eaf3f8] to-[#f6f8fc] p-3 sm:px-4">
      <PageHero icon={FileText} title="Quotations" subtitle={<><b>{statusCount('All')}</b> quotations · <b>{statusCount('Sent') + statusCount('Follow-up')}</b> awaiting reply · <b>{statusCount('Accepted') + statusCount('Confirmed')}</b> won</>}>
        <div className="relative min-w-[190px] flex-1 sm:w-72 sm:flex-none">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search ID, agent, guest…" className="h-9 w-full rounded-xl border-0 bg-white pl-9 pr-8 text-xs font-medium text-slate-700 outline-none placeholder:text-slate-400 focus:ring-2 focus:ring-teal-300" />
          {search && <button aria-label="Clear search" onClick={() => setSearch('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"><X className="h-3.5 w-3.5" /></button>}
        </div>
        <button type="button" onClick={exportQuotations} disabled={exporting} className={heroButton}><Download className="h-3.5 w-3.5" />{exporting ? 'Exporting…' : 'Export'}</button>
        <button onClick={() => navigate('/app/quotations/new')} className={heroPrimary}><Plus className="h-4 w-4" /> New quotation</button>
      </PageHero>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5 xl:grid-cols-10">
        {statCards.map((c) => {
          const key = c.label === 'Total' ? 'All' : c.label;
          const total = statusCount('All');
          return <StatCard key={key} label={key} value={c.count} icon={c.icon} tone={CARD_TONE[key]} share={total ? Math.round((c.count / total) * 100) : 0} active={statusFilter === key} onClick={() => setStatusFilter(key)} />;
        })}
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-[0_10px_28px_-20px_rgba(19,35,79,.4)]">
        <div className="overflow-x-auto">
          <table data-sortable="false" className="tn-grid w-full min-w-[1180px]">
            <thead>
              <tr>
                <SelectAllCell selection={selection} disabled={!quotations.length} label="quotations" />
                <SortTh column="id">Quotation</SortTh>
                <th>Ver</th>
                <th>Booking</th>
                <SortTh column="guestName">Guest</SortTh>
                <SortTh column="agentName">Agent</SortTh>
                <SortTh column="travelDate">Travel date</SortTh>
                <SortTh column="adults">Pax</SortTh>
                <SortTh column="pricing.totalSelling">Selling</SortTh>
                <SortTh column="pricing.margin">Margin</SortTh>
                <SortTh column="status">Status</SortTh>
                <SortTh column="validUntil">Valid until</SortTh>
                <th className="!text-right !pr-4">Actions</th>
              </tr>
            </thead>
            <tbody>
              {quotations.map(q => (
                <tr key={q.id} aria-selected={selection.isSelected(q.id)} className={`hv-row cursor-pointer ${selection.isSelected(q.id) ? 'bg-teal-50' : 'bg-white hover:bg-slate-50'}`} onClick={() => navigate(`/app/quotations/${q.id}`)}>
                  <SelectCell selection={selection} id={q.id} />
                  <td><span className="font-mono text-[11.5px] font-bold text-[#0e8a85]">{q.id}</span>{isRecordNew(q.quotationDate || q.createdAt || q.date) && <span className="ml-1.5 rounded bg-emerald-100 px-1 text-[8.5px] font-extrabold uppercase text-emerald-700">New</span>}</td>
                  <td><span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-extrabold text-slate-500">V{q.version}</span></td>
                  <td className="font-mono !text-[11px] font-semibold text-slate-500">{q.bookingId || <span className="text-slate-300">—</span>}</td>
                  <td><div className="flex items-center gap-2"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-[9px] font-extrabold text-white" style={{ background: TONE[q.status] || '#13234f' }}>{initialsOf(q.guestName)}</span><span className="inline-block max-w-[220px] overflow-hidden text-ellipsis !whitespace-nowrap font-extrabold text-[#13234f]" title={q.guestName}>{q.guestName || '—'}</span></div></td>
                  <td className="max-w-[190px] truncate text-slate-600" title={q.agentName}>{q.agentName || '—'}</td>
                  <td className="font-semibold text-[#13234f]">{formatDate(q.travelDate)}</td>
                  <td className="font-semibold text-slate-600"><b className="text-[#13234f]">{q.adults || 0}</b>A <b className="text-[#13234f]">{q.children || 0}</b>C</td>
                  <td className="!text-right font-extrabold tabular-nums text-[#13234f]">{fmt(q.pricing?.totalSelling)}</td>
                  <td><span className={`rounded-md px-1.5 py-0.5 text-[11px] font-extrabold ${q.pricing?.margin >= 15 ? 'bg-emerald-50 text-emerald-700' : q.pricing?.margin >= 10 ? 'bg-amber-50 text-amber-700' : 'bg-rose-50 text-rose-700'}`}>{q.pricing?.margin?.toFixed(1) ?? '0.0'}%</span></td>
                  <td><StatusBadge status={q.status} /></td>
                  <td className="text-slate-500">{formatDate(q.validUntil)}</td>
                  <td>
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={(e) => { e.stopPropagation(); navigate(`/app/quotations/${q.id}`); }} className="grid h-7 w-7 place-items-center rounded-full bg-violet-50 text-violet-600 transition hover:bg-violet-600 hover:text-white" title="Open">
                        <Eye className="w-3.5 h-3.5" />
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
                              const menuHeight = 220; // Estimated height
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
                          <MoreVertical className="w-3.5 h-3.5" />
                        </button>
                        {openMenuId === q.id && createPortal(
                          <div 
                            className="fixed mt-1 w-52 bg-white rounded-xl shadow-dropdown border border-slate-200 py-1 z-[100] fade-in"
                            style={menuPos}
                          >
                            <button onClick={(e) => { e.stopPropagation(); navigate(`/app/quotations/${q.id}`); setOpenMenuId(null); }} className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50">
                              <Edit className="w-4 h-4" /> Open Builder
                            </button>
                            <button onClick={(e) => { e.stopPropagation(); handleDuplicate(q); setOpenMenuId(null); }} className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50">
                              <Copy className="w-4 h-4" /> Duplicate
                            </button>
                            {(q.status === 'Accepted' || q.status === 'Confirmed') && (
                              <button onClick={(e) => { e.stopPropagation(); handleConvert(q.id); setOpenMenuId(null); }} className="w-full flex items-center gap-2 px-3 py-2 text-sm text-green-600 hover:bg-green-50">
                                <BookOpen className="w-4 h-4" /> Convert to Booking
                              </button>
                            )}
                            <div className="border-t mt-1 pt-1">
                              <button onClick={(e) => { e.stopPropagation(); setDeleteId(q.id); setOpenMenuId(null); }} className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50">
                                <X className="w-4 h-4" /> Delete
                              </button>
                            </div>
                          </div>,
                          document.body
                        )}
                      </div>
                    </div>
                  </td>
                </tr>
              ))}
              {!loading && quotations.length === 0 && (
                <tr><td colSpan="13" className="py-12 text-center"><div className="text-sm font-extrabold text-[#13234f]">No quotations found</div><p className="mt-0.5 text-xs text-slate-400">Try another status or start a new quotation.</p></td></tr>
              )}
            </tbody>
          </table>
        </div>
        <TablePagination pagination={pagination} loading={loading} onPageChange={setPage} label="quotations" />
      </div>

      <BulkDeleteBar selection={selection} one="quotation" many="quotations" deleteOne={deleteQuotation}
        note={(rows) => { const booked = rows.filter((row) => row.bookingId).map((row) => row.bookingId); return booked.length ? `Already booked: ${booked.slice(0, 4).join(', ')}${booked.length > 4 ? ` and ${booked.length - 4} more` : ''}. The booking stays, but its quotation will be gone.` : 'The selected quotations and their versions will be permanently deleted.'; }}
        onDone={({ failed }) => { if (!failed && selection.allSelected && pagination.page > 1 && pagination.page >= pagination.totalPages) setPage(pagination.page - 1); reload(); }} />

      <ConfirmDialog isOpen={!!deleteId} onClose={() => setDeleteId(null)}
        onConfirm={async () => { try { await deleteQuotation(deleteId); reload(); toast.success('Quotation deleted'); } catch (error) { toast.error(error.message); } }}
        title="Delete Quotation" message="Are you sure you want to delete this quotation?" />
      {openMenuId && <div className="fixed inset-0 z-10" onClick={() => setOpenMenuId(null)} />}
    </div>
  );
}
