import React, { useState } from 'react';
import PageHero, { StatCard, heroButton, heroPrimary } from '../../components/ui/PageHero';
import useRowSelection from '../../hooks/useRowSelection';
import { BulkDeleteBar, SelectAllCell, SelectCell } from '../../components/ui/BulkSelect';
import { createPortal } from 'react-dom';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Plus, Search, MoreVertical, Eye, Trash2, X, SlidersHorizontal,
  Layers, Calendar, Plane, CheckSquare, Clock, FileText, MapPin, Users, ArrowRight, User, LayoutGrid, List as ListIcon, ArrowUpDown, ChevronRight
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useApp } from '../../context/AppContext';
import usePaginatedRecords from '../../hooks/usePaginatedRecords';
import MiniBars from '../../components/ui/MiniBars';
import StatusBadge from '../../components/ui/StatusBadge';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import TablePagination from '../../components/ui/TablePagination';
import RemoteSortHeader from '../../components/ui/RemoteSortHeader';
import { ReportDateInput } from '../Reports/ReportDateRange.jsx';
import { formatDate, isTodayDate, todayIsoInTimeZone } from '../../lib/date';
import StatCards from '../../components/ui/StatCards';

const fmt = (n) => `฿${Number(n || 0).toLocaleString()}`;


const isoDay = (v) => String(v || '').slice(0, 10);
const dayDiff = (a, b) => Math.round((new Date(`${isoDay(b)}T00:00:00`) - new Date(`${isoDay(a)}T00:00:00`)) / 86400000);
const SORTS = [['updatedAt', 'Recently updated'], ['arrivalDate', 'Arrival date'], ['guestName', 'Guest name'], ['totalSelling', 'Sales value'], ['profit', 'Profit']];
const PAY_TONE = { Paid: 'text-emerald-600', Overdue: 'text-rose-600' };

function tripState(b, today) {
  if (b.status === 'Cancelled') return { key: 'cancelled', label: 'Cancelled', pct: 0, bar: 'bg-slate-300', rail: 'from-slate-300 to-slate-400' };
  const arr = isoDay(b.arrivalDate), dep = isoDay(b.departureDate);
  if (!arr || !dep) return { key: 'unknown', label: 'Dates not set', pct: 0, bar: 'bg-slate-300', rail: 'from-slate-300 to-slate-400' };
  const total = Math.max(1, dayDiff(arr, dep));
  if (today < arr) { const n = dayDiff(today, arr); return { key: 'upcoming', label: n === 0 ? 'Starts today' : `Starts in ${n} day${n === 1 ? '' : 's'}`, pct: 0, bar: 'bg-amber-400', rail: 'from-amber-400 to-orange-400' }; }
  if (today <= dep) { const d = dayDiff(arr, today); return { key: 'traveling', label: `Travelling · day ${d + 1} of ${total + 1}`, pct: Math.min(100, Math.round((d / total) * 100)), bar: 'bg-sky-500', rail: 'from-sky-400 to-[#0e8a85]' }; }
  return { key: 'completed', label: 'Trip completed', pct: 100, bar: 'bg-emerald-500', rail: 'from-emerald-400 to-teal-500' };
}

const isRecordNew = (date) => isTodayDate(date);
const NONE = [];
const initialsOf = (name = '') => String(name).replace(/\b(mr|mrs|ms|miss|dr)\b\.?|&/gi, ' ').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?';
const TRIP_CHIP = { upcoming: 'bg-amber-50 text-amber-700', traveling: 'bg-sky-50 text-sky-700', completed: 'bg-emerald-50 text-emerald-700', cancelled: 'bg-slate-100 text-slate-500', unknown: 'bg-slate-100 text-slate-500' };
const PAY_CHIP = { Paid: 'bg-emerald-50 text-emerald-700', Overdue: 'bg-rose-50 text-rose-700' };

export default function Bookings() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { deleteBooking, convertQuotationToBooking } = useApp();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState(() => ['All', 'Confirmed', 'Upcoming', 'Traveling', 'Completed', 'Cancelled', 'Today'].includes(searchParams.get('status')) ? searchParams.get('status') : 'All');
  const [sortBy, setSortBy] = useState('updatedAt');
  const [sortDir, setSortDir] = useState('desc');
  const arrivalDateFilter = searchParams.get('arrivalDate') || '';
  const departureDateFilter = searchParams.get('departureDate') || '';
  const travelStateFilter = searchParams.get('travelState') || '';
  const hasActiveFilters = Boolean(
    search ||
    statusFilter !== 'All' ||
    arrivalDateFilter ||
    departureDateFilter ||
    travelStateFilter
  );
  const [deleteId, setDeleteId] = useState(null);
  const [openMenuId, setOpenMenuId] = useState(null);
  const [menuPos, setMenuPos] = useState({ top: 0, right: 0 });
  const [showCreate, setShowCreate] = useState(false);
  const [creatingId, setCreatingId] = useState(null);
  const { records: bookings, pagination, summary, loading, setPage, reload } = usePaginatedRecords('/bookings', {
    search,
    filters: { status: statusFilter, arrivalDate: arrivalDateFilter, departureDate: departureDateFilter, travelState: travelStateFilter },
    // Keep this server-side so pagination, filtering, and refreshes always
    // show the most recently changed booking first.
    sortBy,
    sortDir,
  });
  const {
    records: availableQuotations,
    pagination: availableQuotationPagination,
    loading: availableQuotationsLoading,
    setPage: setAvailableQuotationPage,
    reload: reloadAvailableQuotations,
  } = usePaginatedRecords('/quotations', { filters: { availableForBooking: 'true' }, enabled: showCreate, includeSummary: false, pageLoading: false });
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [view, setView] = useState(() => { try { return window.localStorage.getItem('bookings-view') || 'list'; } catch { return 'list'; } });
  const changeView = (v) => { setView(v); try { window.localStorage.setItem('bookings-view', v); } catch { /* ignore */ } };
  const today = todayIsoInTimeZone();
  // Tick boxes exist only in the list view, so the card view selects nothing.
  const selection = useRowSelection(view === 'list' ? bookings : NONE);
  const statusCount = (status) => status === 'All' ? summary.total : (summary.statusCounts?.[status] || 0);
  const updateBookingFilter = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value); else next.delete(key);
    setSearchParams(next);
  };
  const clearBookingFilters = () => {
    setSearch('');
    setStatusFilter('All');
    const next = new URLSearchParams(searchParams);
    ['arrivalDate', 'departureDate', 'travelState', 'status'].forEach((key) => next.delete(key));
    setSearchParams(next);
  };
  const handleSort = (column) => {
    if (sortBy === column) setSortDir((current) => current === 'asc' ? 'desc' : 'asc');
    else { setSortBy(column); setSortDir('asc'); }
  };

  const SortTh = ({ column, children }) => <RemoteSortHeader column={column} sortBy={sortBy} sortDir={sortDir} onSort={handleSort} className="">{children}</RemoteSortHeader>;

  const createFromQuotation = async (quotation) => {
    setCreatingId(quotation.id);
    try {
      const booking = await convertQuotationToBooking(quotation.id);
      reload(); reloadAvailableQuotations();
      toast.success(`Booking ${booking.id} created.`);
      setShowCreate(false);
      navigate(`/app/bookings/${booking.id}`);
    } catch (error) { toast.error(error.message); } finally { setCreatingId(null); }
  };
  const statuses = ['All', 'Confirmed', 'Upcoming', 'Traveling', 'Completed', 'Cancelled', 'Today'];
  const openTrip = (id) => navigate(`/app/bookings/${id}`);

  const Card = ({ b }) => {
    const st = tripState(b, today);
    const nights = Math.max(0, dayDiff(b.arrivalDate, b.departureDate));
    return (
      <article onClick={() => openTrip(b.id)} className="group relative flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-[#0e8a85]/40 hover:shadow-lg">
        <span className={`h-1.5 w-full bg-gradient-to-r ${st.rail}`} />
        <div className="flex-1 p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-mono text-[11px] font-bold text-[#0e8a85]">{b.id}</span>
                {isRecordNew(b.bookingDate || b.createdAt || b.date) && <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-emerald-700">New</span>}
              </div>
              <h3 className="mt-1 truncate text-[15px] font-extrabold text-[#13234f]">{b.guestName || 'Unnamed guest'}</h3>
              <p className="mt-0.5 flex items-center gap-1 truncate text-[12px] font-medium text-slate-500"><MapPin className="h-3 w-3 shrink-0 text-rose-400" />{b.destination || 'Destination not set'}</p>
            </div>
            <StatusBadge status={b.status} />
          </div>

          <div className="mt-3 rounded-xl bg-[#f4f7fb] px-3 py-2.5">
            <div className="flex items-center justify-between gap-2 text-[11.5px] font-bold text-[#13234f]">
              <span>{formatDate(b.arrivalDate)}</span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-extrabold text-slate-500 ring-1 ring-slate-200">{nights}N</span>
              <span>{formatDate(b.departureDate)}</span>
            </div>
            <div className="relative mt-2 h-1.5 rounded-full bg-slate-200">
              <div className={`h-full rounded-full ${st.bar}`} style={{ width: `${st.pct}%` }} />
              <Plane className="absolute top-1/2 h-3.5 w-3.5 -translate-y-1/2 -translate-x-1/2 text-[#13234f]" style={{ left: `${Math.min(97, Math.max(3, st.pct))}%` }} />
            </div>
            <p className="mt-1.5 text-[11px] font-semibold text-slate-500">{st.label}</p>
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-semibold text-slate-600">
            {b.agentName && <span className="inline-flex max-w-full items-center gap-1 rounded-md bg-slate-100 px-2 py-1"><User className="h-3 w-3 shrink-0 text-slate-400" /><span className="truncate">{b.agentName}</span></span>}
            <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1"><Users className="h-3 w-3 text-slate-400" />{b.adults}A {b.children}C</span>
          </div>

          <div className="mt-3 grid grid-cols-3 divide-x divide-slate-200 rounded-xl border border-slate-200">
            <div className="px-3 py-2"><div className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400">Sales</div><div className="truncate text-[13px] font-extrabold text-[#13234f]">{fmt(b.totalSelling)}</div></div>
            <div className="px-3 py-2"><div className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400">Profit</div><div className="truncate text-[13px] font-extrabold text-emerald-600">{fmt(b.profit)}</div><div className="text-[10px] font-semibold text-slate-400">{b.margin?.toFixed?.(1) ?? 0}%</div></div>
            <div className="px-3 py-2"><div className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400">Payment</div><div className={`truncate text-[12.5px] font-extrabold ${PAY_TONE[b.paymentStatus] || 'text-amber-600'}`}>{b.paymentStatus || '—'}</div></div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-slate-100 bg-[#f8fafc] px-4 py-2" onClick={(e) => e.stopPropagation()}>
          {b.quotationId ? (
            <button type="button" onClick={() => navigate(`/app/quotations/${encodeURIComponent(b.quotationId)}`)} className="inline-flex items-center gap-1 font-mono text-[10.5px] font-semibold text-slate-500 hover:text-[#0e8a85]" title="Open quotation"><FileText className="h-3 w-3" />{b.quotationId}{b.quotationVersion ? ` · V${b.quotationVersion}` : ''}</button>
          ) : <span className="text-[10.5px] text-slate-400">No quotation</span>}
          <div className="flex items-center gap-1">
            <button type="button" onClick={() => setDeleteId(b.id)} title="Delete booking" className="grid h-7 w-7 place-items-center rounded-lg text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"><Trash2 className="h-3.5 w-3.5" /></button>
            <button type="button" onClick={() => openTrip(b.id)} className="inline-flex h-7 items-center gap-1 rounded-lg bg-[#0e8a85] px-2.5 text-[11px] font-bold text-white transition group-hover:bg-[#0e8a85]">Open <ChevronRight className="h-3 w-3" /></button>
          </div>
        </div>
      </article>
    );
  };

  return (
    <div className="min-h-full space-y-2.5 bg-gradient-to-b from-[#eaf3f8] to-[#f6f8fc] p-3 sm:px-4">
      <PageHero icon={CheckSquare} title="Bookings" subtitle={<><b>{statusCount('All')}</b> confirmed trips · <b>{statusCount('Traveling')}</b> travelling now · <b>{statusCount('Upcoming')}</b> upcoming</>}>
        <div className="relative min-w-[190px] flex-1 sm:w-64 sm:flex-none">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search guest, ID, agent…" className="h-9 w-full rounded-xl border-0 bg-white pl-9 pr-8 text-xs font-medium text-slate-700 outline-none placeholder:text-slate-400 focus:ring-2 focus:ring-teal-300" />
          {search && <button type="button" aria-label="Clear search" onClick={() => setSearch('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"><X className="h-3.5 w-3.5" /></button>}
        </div>
        <button type="button" onClick={() => setFiltersOpen((o) => !o)} aria-expanded={filtersOpen} className={`relative ${heroButton}`}>
          <SlidersHorizontal className="h-3.5 w-3.5" /> Dates
          {hasActiveFilters && <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-[#2dd4bf]" />}
        </button>
        <div className="inline-flex h-9 items-center rounded-xl border border-white/25 bg-white/10 p-0.5">
          {[['grid', LayoutGrid, 'Card view'], ['list', ListIcon, 'List view']].map(([key, Icon, label]) => (
            <button key={key} type="button" onClick={() => changeView(key)} title={label} aria-label={label} aria-pressed={view === key} className={`grid h-8 w-8 place-items-center rounded-lg ${view === key ? 'bg-white text-[#0b6f6b]' : 'text-white/70 hover:text-white'}`}><Icon className="h-3.5 w-3.5" /></button>
          ))}
        </div>
        <button type="button" onClick={() => setShowCreate(true)} className={heroPrimary}><Plus className="h-4 w-4" /> New booking</button>
      </PageHero>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-7">
        {[['All', 'All trips', Layers, 'navy'], ['Upcoming', 'Upcoming', Calendar, 'amber'], ['Traveling', 'Traveling', Plane, 'sky'], ['Completed', 'Completed', CheckSquare, 'teal'], ['Today', 'Arriving today', Clock, 'violet'], ['Confirmed', 'Confirmed', CheckSquare, 'green'], ['Cancelled', 'Cancelled', X, 'rose']].map(([key, label, icon, tone]) => (
          <StatCard key={key} label={label} value={statusCount(key)} icon={icon} tone={tone} share={statusCount('All') ? Math.min(100, Math.round((statusCount(key) / statusCount('All')) * 100)) : 0} active={statusFilter === key} onClick={() => setStatusFilter(key)} />
        ))}
      </div>

      <div className={`rounded-2xl border border-slate-200 bg-white p-3 shadow-sm ${filtersOpen ? 'block' : 'hidden'}`}>
        <div className="grid grid-cols-2 lg:grid-cols-[repeat(3,minmax(0,1fr))_auto] gap-1.5 sm:gap-2 items-center">
          <select value={travelStateFilter} onChange={(event) => updateBookingFilter('travelState', event.target.value)} className="form-select text-xs h-8 py-1 w-full min-w-0">
            <option value="">Any travel state</option>
            <option value="ongoing">Currently travelling</option>
          </select>

          <div className="form-input flex items-center h-8 px-2 text-[11px] w-full min-w-0 gap-1 bg-white [&_input]:text-[11px] [&_input]:min-w-0 [&_input]:w-full focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100" title="Arrival date from">
            <span className="text-[11px] font-medium text-slate-400 select-none shrink-0">Arr</span>
            <ReportDateInput value={arrivalDateFilter} onChange={(value) => updateBookingFilter('arrivalDate', value)} label="Arrival date from in DD-MM-YYYY format" placeholder="DD-MM-YYYY" />
          </div>

          <div className="form-input flex items-center h-8 px-2 text-[11px] w-full min-w-0 gap-1 bg-white [&_input]:text-[11px] [&_input]:min-w-0 [&_input]:w-full focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100" title="Departure date to">
            <span className="text-[11px] font-medium text-slate-400 select-none shrink-0">Dep</span>
            <ReportDateInput value={departureDateFilter} onChange={(value) => updateBookingFilter('departureDate', value)} label="Departure date to in DD-MM-YYYY format" placeholder="DD-MM-YYYY" />
          </div>

          <button
            type="button"
            onClick={clearBookingFilters}
            disabled={!hasActiveFilters}
            className="btn-secondary h-8 px-2.5 text-xs shrink-0 disabled:opacity-40 hidden lg:inline-flex justify-center"
            title="Clear all filters"
          >
            <X className="w-3.5 h-3.5 mr-1" /> Clear
          </button>
        </div>
      </div>

      {view === 'grid' && (
        <div className="flex items-center justify-end gap-1.5 text-xs">
          <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
          <select aria-label="Sort by" value={sortBy} onChange={(e) => { setSortBy(e.target.value); setSortDir(e.target.value === 'guestName' ? 'asc' : 'desc'); }} className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-700 focus:border-[#0e8a85] focus:outline-none">
            {SORTS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
          <button type="button" onClick={() => setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))} className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-bold text-slate-600 hover:border-[#0e8a85]">{sortDir === 'asc' ? 'Ascending' : 'Descending'}</button>
        </div>
      )}

      {/* results */}
      {view === 'grid' ? (
        <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-3">{bookings.map((b) => <Card key={b.id} b={b} />)}</div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-[0_10px_28px_-20px_rgba(19,35,79,.4)]">
          <div className="overflow-x-auto">
            <table data-sortable="false" className="tn-grid w-full min-w-[1180px]">
              <thead>
                <tr>
                  <SelectAllCell selection={selection} disabled={!bookings.length} label="bookings" />
                  <SortTh column="id">Booking</SortTh>
                  <SortTh column="guestName">Guest</SortTh>
                  <SortTh column="destination">Destination</SortTh>
                  <SortTh column="agentName">Agent</SortTh>
                  <SortTh column="arrivalDate">Arrival</SortTh>
                  <SortTh column="departureDate">Departure</SortTh>
                  <th>Nights</th>
                  <SortTh column="adults">Pax</SortTh>
                  <SortTh column="totalSelling">Sales</SortTh>
                  <SortTh column="profit">Profit</SortTh>
                  <SortTh column="paymentStatus">Payment</SortTh>
                  <th>Trip</th>
                  <SortTh column="status">Status</SortTh>
                  <th className="!text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {bookings.map((b) => {
                  const st = tripState(b, today);
                  const nights = isoDay(b.arrivalDate) && isoDay(b.departureDate) ? Math.max(0, dayDiff(isoDay(b.arrivalDate), isoDay(b.departureDate))) : '—';
                  return (
                    <tr key={b.id} onClick={() => openTrip(b.id)} aria-selected={selection.isSelected(b.id)} className={`hv-row cursor-pointer ${selection.isSelected(b.id) ? 'bg-teal-50' : 'bg-white hover:bg-slate-50'}`}>
                      <SelectCell selection={selection} id={b.id} />
                      <td><span className="font-mono text-[11.5px] font-bold text-[#0e8a85]">{b.id}</span>{isRecordNew(b.bookingDate || b.createdAt || b.date) && <span className="ml-1.5 rounded bg-emerald-100 px-1 text-[8.5px] font-extrabold uppercase text-emerald-700">New</span>}</td>
                      <td><div className="flex items-center gap-2"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#13234f] text-[9px] font-extrabold text-white">{initialsOf(b.guestName)}</span><span className="inline-block max-w-[170px] overflow-hidden text-ellipsis font-extrabold text-[#13234f]" title={b.guestName}>{b.guestName || '—'}</span></div></td>
                      <td className="max-w-[140px] truncate font-semibold text-slate-700" title={b.destination}>{b.destination || '—'}</td>
                      <td className="max-w-[130px] truncate text-slate-600" title={b.agentName}>{b.agentName || '—'}</td>
                      <td className="font-semibold text-[#13234f]">{formatDate(b.arrivalDate)}</td>
                      <td className="font-semibold text-[#13234f]">{formatDate(b.departureDate)}</td>
                      <td className="!text-center text-slate-600">{nights}</td>
                      <td className="font-semibold text-slate-600"><b className="text-[#13234f]">{b.adults || 0}</b>A <b className="text-[#13234f]">{b.children || 0}</b>C</td>
                      <td className="!text-right font-extrabold tabular-nums text-[#13234f]">{fmt(b.totalSelling)}</td>
                      <td className="!text-right font-extrabold tabular-nums text-emerald-600">{fmt(b.profit)}</td>
                      <td><span className={`rounded-md px-1.5 py-0.5 text-[10.5px] font-extrabold ${PAY_CHIP[b.paymentStatus] || 'bg-amber-50 text-amber-700'}`}>{b.paymentStatus || '—'}</span></td>
                      <td><span className={`rounded-md px-1.5 py-0.5 text-[10.5px] font-bold ${TRIP_CHIP[st.key]}`}>{st.label}</span></td>
                      <td><StatusBadge status={b.status} /></td>
                      <td onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1">
                          <button type="button" onClick={() => openTrip(b.id)} title="Open booking" className="grid h-7 w-7 place-items-center rounded-full bg-violet-50 text-violet-600 hover:bg-violet-600 hover:text-white"><Eye className="h-3.5 w-3.5" /></button>
                          <button type="button" onClick={() => setDeleteId(b.id)} title="Delete booking" className="grid h-7 w-7 place-items-center rounded-full bg-rose-50 text-rose-500 hover:bg-rose-600 hover:text-white"><Trash2 className="h-3.5 w-3.5" /></button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <TablePagination pagination={pagination} loading={loading} onPageChange={setPage} label="bookings" />
        </div>
      )}
      {!loading && bookings.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-14 text-center">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#0e8a85]/10 text-[#0e8a85]"><CheckSquare className="h-6 w-6" /></div>
          <p className="mt-3 text-sm font-extrabold text-[#13234f]">No bookings match</p>
          <p className="mt-0.5 text-xs text-slate-500">Try another status tab or clear the filters.</p>
          {hasActiveFilters && <button type="button" onClick={clearBookingFilters} className="mt-3 rounded-xl border border-slate-200 px-4 py-1.5 text-xs font-bold text-slate-600 hover:border-[#0e8a85]">Clear filters</button>}
        </div>
      )}
      {view === 'grid' && <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white"><TablePagination pagination={pagination} loading={loading} onPageChange={setPage} label="bookings" /></div>}

      <BulkDeleteBar selection={selection} one="booking" many="bookings" deleteOne={deleteBooking}
        note={(rows) => { const paid = rows.filter((row) => Number(row.paidAmount) > 0 || row.paymentStatus === 'Paid').map((row) => row.id); return paid.length ? `Money is recorded on ${paid.slice(0, 4).join(', ')}${paid.length > 4 ? ` and ${paid.length - 4} more` : ''}. Those payment records go with the booking.` : 'The selected bookings, their services and vouchers will be permanently deleted.'; }}
        onDone={({ failed }) => { if (!failed && selection.allSelected && pagination.page > 1 && pagination.page >= pagination.totalPages) setPage(pagination.page - 1); reload(); }} />

      <ConfirmDialog isOpen={!!deleteId} onClose={() => setDeleteId(null)}
        onConfirm={async () => { try { await deleteBooking(deleteId); reload(); toast.success('Booking deleted'); } catch (error) { toast.error(error.message); } }}
        title="Delete Booking" message="Are you sure you want to delete this booking?" />
      {openMenuId && <div className="fixed inset-0 z-10" onClick={() => setOpenMenuId(null)} />}
      {showCreate && (
        <div className="modal-overlay as-drawer z-50 !p-2 sm:!p-4" onClick={() => setShowCreate(false)}>
          <div className="modal-content flex max-h-[calc(100dvh-1rem)] w-[calc(100vw-1rem)] max-w-2xl flex-col overflow-hidden p-0 sm:w-full" onClick={e => e.stopPropagation()}>
            <div className="relative shrink-0 border-b border-slate-200 bg-gradient-to-r from-slate-50 to-blue-50/60 px-3 py-3 sm:px-4">
              <div className="flex items-center gap-3 pr-8">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-600 text-white shadow-md shadow-blue-500/25"><FileText className="h-5 w-5" /></span>
                <div className="min-w-0">
                  <h3 className="text-sm font-extrabold leading-tight text-slate-800">Create booking from quotation</h3>
                  <p className="mt-0.5 text-[11px] leading-snug text-slate-500">Only a saved quotation can create a booking. Existing booking links are excluded.</p>
                </div>
              </div>
              <button onClick={() => setShowCreate(false)} aria-label="Close" className="absolute right-2.5 top-2.5 grid h-7 w-7 place-items-center rounded-lg text-slate-400 hover:bg-white hover:text-slate-700"><X className="h-4 w-4" /></button>
            </div>
            <div className="min-h-0 flex-1 space-y-2 overflow-y-auto bg-slate-50/50 p-2.5 sm:p-3">
              {availableQuotationsLoading ? <div className="py-10 text-center text-xs text-slate-400">Loading available quotations…</div> : availableQuotations.length ? availableQuotations.map(quotation => (
                <div key={quotation.id} className="flex flex-col gap-2.5 rounded-xl border border-slate-200 bg-white p-2.5 shadow-sm transition-colors hover:border-blue-300 min-[460px]:flex-row min-[460px]:items-center sm:p-3">
                  <div className="flex min-w-0 flex-1 items-center gap-2.5">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-[11px] font-extrabold text-white">{String(quotation.guestName || 'G').replace(/^(mr|mrs|ms|miss)\.?\s+/i, '').trim().slice(0, 2).toUpperCase() || 'G'}</span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="truncate text-[13px] font-bold text-slate-800">{quotation.guestName || 'Unnamed guest'}</span>
                        <span className="rounded bg-blue-50 px-1.5 py-0.5 font-mono text-[10px] font-bold text-blue-700">{quotation.id}</span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] text-slate-500">
                        <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-1.5 py-0.5 font-medium"><Plane className="h-3 w-3 text-slate-400" />{quotation.destination || 'Destination not set'}</span>
                        <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-1.5 py-0.5 font-medium"><Calendar className="h-3 w-3 text-slate-400" />{quotation.travelDate ? formatDate(quotation.travelDate) : 'Date not set'}</span>
                        <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 font-semibold text-emerald-700">{quotation.status || 'Draft'}</span>
                      </div>
                    </div>
                  </div>
                  <button disabled={creatingId === quotation.id} onClick={() => createFromQuotation(quotation)} className="btn-primary h-8 shrink-0 justify-center whitespace-nowrap px-3 text-xs disabled:opacity-50"><CheckSquare className="mr-1 h-3.5 w-3.5" />{creatingId === quotation.id ? 'Creating…' : 'Create booking'}</button>
                </div>
              )) : <div className="py-10 text-center text-xs text-slate-400">No quotations are available to convert. Create or save a quotation first.</div>}
            </div>
            {availableQuotations.length > 0 && <div className="shrink-0 border-t border-slate-200 bg-white"><TablePagination pagination={availableQuotationPagination} loading={availableQuotationsLoading} onPageChange={setAvailableQuotationPage} label="available quotations" /></div>}
            <div className="shrink-0 border-t border-slate-200 bg-white px-3 py-2 text-right sm:p-3"><button onClick={() => setShowCreate(false)} className="btn-secondary h-8 w-full justify-center px-4 text-xs sm:w-auto"><X className="mr-1 h-3.5 w-3.5" />Close</button></div>
          </div>
        </div>
      )}
    </div>
  );
}
