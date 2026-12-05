import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, BookOpen, CircleDollarSign, Landmark, Search, SlidersHorizontal, TrendingDown, TrendingUp, Wallet, CalendarClock, Receipt } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import StatTile from '../../components/ui/StatTile';
import MiniBars from '../../components/ui/MiniBars';
import { accountLedger } from '../../lib/bookingPayments';
import { formatDate, todayIsoInTimeZone } from '../../lib/date';

const fmt = (value) => `฿${Number(value || 0).toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
const TABS = ['Receivables', 'Supplier Payables', 'Cash Ledger', 'Profit Report', 'Payment Planner'];
const TAB_ICON = { Receivables: Receipt, 'Supplier Payables': Landmark, 'Cash Ledger': BookOpen, 'Profit Report': TrendingUp, 'Payment Planner': CalendarClock };
const TAB_HINT = { Receivables: 'Money clients still owe you', 'Supplier Payables': 'Money you still owe suppliers', 'Cash Ledger': 'Every payment that has been made', 'Profit Report': 'Margin and gross profit per booking', 'Payment Planner': '' };
const isOverdue = (date, amount) => amount > 0 && date && String(date).slice(0, 10) < todayIsoInTimeZone();
const Empty = ({ message }) => <div className="p-10 text-center text-sm text-slate-400">{message}</div>;
const OpenBooking = ({ id, navigate, label = 'Open' }) => <button onClick={() => navigate(`/app/bookings/${id}?tab=Payments`)} className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-800">{label}<ArrowRight className="h-3 w-3" /></button>;
const earliestDate = (dates) => dates.filter(Boolean).map((date) => String(date).slice(0, 10)).sort()[0] || '';

function groupBookingRows(rows, kind) {
  const fields = kind === 'client'
    ? { total: 'totalSelling', paid: 'clientPaid', outstanding: 'clientRemaining', due: 'paymentDeadline' }
    : { total: 'totalCost', paid: 'supplierPaid', outstanding: 'supplierRemaining', due: 'dueDate' };
  return Object.values(rows.reduce((groups, row) => {
    const group = groups[row.bookingId] || {
      bookingId: row.bookingId, guestName: row.guestName, agentName: row.agentName,
      total: 0, paid: 0, outstanding: 0, services: [], dueDate: '', suppliers: [],
      selling: 0, quotedCost: 0, settledCost: 0, marginProfit: 0, supplierProfit: 0, totalGrossProfit: 0,
    };
    if (kind === 'client') {
      group.total = Number(row.clientInvoiceTotal || 0);
      group.paid = Number(row.clientInvoicePaid || 0);
      group.outstanding = Number(row.clientInvoiceRemaining || 0);
    } else {
      group.total += Number(row[fields.total] || 0);
      group.paid += Number(row[fields.paid] || 0);
      group.outstanding += Number(row[fields.outstanding] || 0);
    }
    group.services.push({ name: row.name, type: row.type, outstanding: Number(row[fields.outstanding] || 0) });
    group.selling += Number(row.totalSelling || 0);
    group.quotedCost += Number(row.totalCost || 0);
    group.settledCost += Number(row.effectiveSupplierCost || 0);
    group.marginProfit += Number(row.plannedProfit || 0);
    group.supplierProfit += Number(row.supplierSavings || 0);
    group.totalGrossProfit += Number(row.grossProfit || 0);
    if (row.supplier) group.suppliers.push(row.supplier);
    group.dueDate = earliestDate([group.dueDate, row[fields.due]]);
    groups[row.bookingId] = group;
    return groups;
  }, {})).map((group) => ({ ...group, suppliers: [...new Set(group.suppliers)], serviceCount: group.services.length }));
}

export default function Accounts() {
  const navigate = useNavigate();
  const location = useLocation();
  const { bookings } = useApp();
  const [activeTab, setActiveTab] = useState('Receivables');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const { rows, payments, totals } = useMemo(() => accountLedger(bookings), [bookings]);
  useEffect(() => {
    const requestedTab = new URLSearchParams(location.search).get('tab');
    if (TABS.includes(requestedTab) && requestedTab !== 'Payment Planner') setActiveTab(requestedTab);
  }, [location.search]);
  const query = search.trim().toLowerCase();
  const match = (row) => !query || [row.bookingId, row.guestName, row.agentName, row.supplier, row.name, row.type].some((value) => String(value || '').toLowerCase().includes(query));
  const receivables = rows.filter((row) => row.clientInvoiceRemaining > 0 && match(row));
  const payables = rows.filter((row) => row.supplierRemaining > 0 && match(row));
  const receivableBookings = groupBookingRows(receivables, 'client');
  const payableBookings = groupBookingRows(payables, 'supplier');
  const filteredRows = rows.filter(match);
  const overdueReceivables = receivableBookings.filter((row) => isOverdue(row.dueDate, row.outstanding));
  const overduePayables = payableBookings.filter((row) => isOverdue(row.dueDate, row.outstanding));
  const receivedPayments = payments.filter((payment) => ['Client Payment', 'Receivable'].includes(payment.type) && payment.status === 'Paid');
  const supplierPayments = payments.filter((payment) => payment.type === 'Supplier Payment' && payment.status === 'Paid');
  const cashIn = receivedPayments.reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
  const cashOut = supplierPayments.reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
  const status = (date, outstanding) => isOverdue(date, outstanding) ? 'Overdue' : outstanding <= 0 ? 'Settled' : 'Open';
  const applyStatus = (row) => statusFilter === 'All' || status(row.dueDate, row.outstanding) === statusFilter;
  const TAB_COUNT = { Receivables: receivableBookings.length, 'Supplier Payables': payableBookings.length, 'Cash Ledger': payments.filter((x) => x.status === 'Paid').length };
  const cards = [
    { label: 'Client outstanding', value: fmt(totals.clientOutstanding), sub: `${overdueReceivables.length} overdue booking(s)`, icon: CircleDollarSign, color: 'from-blue-500 to-indigo-600', bar: 'text-blue-500' },
    { label: 'Supplier outstanding', value: fmt(totals.supplierOutstanding), sub: `${overduePayables.length} overdue booking(s)`, icon: TrendingDown, color: 'from-orange-400 to-red-500', bar: 'text-orange-500' },
    { label: 'Margin profit', value: fmt(totals.markupProfit), sub: `${totals.sellingTotal ? ((totals.markupProfit / totals.sellingTotal) * 100).toFixed(1) : 0}% quotation margin`, icon: TrendingUp, color: 'from-blue-500 to-indigo-600', bar: 'text-indigo-500' },
    { label: 'Supplier profit', value: fmt(totals.supplierSavings), sub: 'After final settlement', icon: TrendingUp, color: 'from-teal-400 to-emerald-600', bar: 'text-emerald-500' },
    { label: 'Total gross profit', value: fmt(totals.grossProfit), sub: `${totals.sellingTotal ? ((totals.grossProfit / totals.sellingTotal) * 100).toFixed(1) : 0}% final margin`, icon: TrendingUp, color: 'from-green-500 to-emerald-700', bar: 'text-green-600' },
    { label: 'Net collected cash', value: fmt(totals.realisedCash), sub: `In ${fmt(cashIn)} - Out ${fmt(cashOut)}`, icon: Wallet, color: 'from-purple-500 to-violet-700', bar: 'text-purple-500' },
  ];

  return <div className="space-y-3 sm:space-y-4 p-3 sm:p-6">
    <div className="flex flex-col gap-2 xl:flex-row xl:items-center xl:justify-between">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex items-center gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-[#0e8a85]/10 border border-[#0e8a85]/25 text-[#0e8a85]"><CircleDollarSign className="h-5 w-5" /></span><div className="min-w-0"><h1 className="page-title">Accounts & Profitability</h1><p className="mt-0.5 text-xs sm:text-sm text-slate-500 line-clamp-2">Live client receivables and supplier payables, allocated service by service.</p></div></div>
        <button type="button" onClick={() => setFiltersOpen((open) => !open)} aria-expanded={filtersOpen} title="Filters" className={`xl:hidden relative grid h-9 w-9 shrink-0 place-items-center rounded-lg border ${filtersOpen ? 'border-blue-300 bg-blue-50 text-blue-700' : 'border-slate-200 bg-white text-slate-600'}`}><SlidersHorizontal className="h-4 w-4" />{(search || statusFilter !== 'All') && <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-blue-600 ring-2 ring-white" />}</button>
      </div>
      <div className={`${filtersOpen ? 'flex' : 'hidden'} xl:flex w-full gap-2 xl:w-auto`}><div className="relative min-w-0 flex-1 xl:w-72"><Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} className="form-input h-8 w-full pl-8 text-xs" placeholder="Booking, guest, supplier or service" /></div><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="form-select h-8 w-28 py-1 text-xs"><option>All</option><option>Open</option><option>Overdue</option><option>Settled</option></select></div>
    </div>
    <div className="grid grid-cols-2 divide-x divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white sm:grid-cols-3 sm:divide-y-0 xl:grid-cols-6">
      {cards.map(({ label, value, sub, icon: Icon }) => (
        <div key={label} className="px-3.5 py-2.5"><div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400"><Icon className="h-3 w-3 text-[#0e8a85]" />{label}</div><div className="mt-0.5 text-[16px] font-black leading-tight text-[#13234f]">{value}</div><div className="truncate text-[10.5px] font-medium text-slate-400" title={sub}>{sub}</div></div>
      ))}
    </div>
    <section className="acct-card overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_1px_3px_rgba(15,23,42,.05)]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
        <div className="flex max-w-full gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-slate-50 p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {TABS.map((tab) => { const Icon = TAB_ICON[tab]; const active = activeTab === tab; const count = TAB_COUNT[tab]; return (
            <button key={tab} onClick={() => { if (tab === 'Payment Planner') navigate('/app/accounts/payment-planner'); else { setActiveTab(tab); if (location.search) navigate('/app/accounts', { replace: true }); } }}
              className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-bold transition-all ${active ? 'bg-[#173567] text-white shadow-sm' : 'text-slate-500 hover:bg-white hover:text-[#13234f]'}`}>
              <Icon className="h-3.5 w-3.5" strokeWidth={2.2} />{tab}
              {count != null && <span className={`rounded-full px-1.5 py-px text-[10px] font-extrabold ${active ? 'bg-white/20 text-white' : 'bg-slate-200/80 text-slate-500'}`}>{count}</span>}
            </button>); })}
        </div>
        <p className="hidden text-xs font-medium text-slate-400 lg:block">{TAB_HINT[activeTab]}</p>
      </div>
      {activeTab === 'Receivables' && <Receivables rows={receivableBookings.filter(applyStatus)} navigate={navigate} status={status} />}
      {activeTab === 'Supplier Payables' && <Payables rows={payableBookings.filter(applyStatus)} navigate={navigate} status={status} />}
      {activeTab === 'Cash Ledger' && <CashLedger payments={payments} query={query} />}
      {activeTab === 'Profit Report' && <ProfitReport rows={filteredRows} />}
    </section>
  </div>;
}

const IdChip = ({ id }) => <span className="inline-flex rounded-md border border-teal-100 bg-teal-50 px-2 py-0.5 font-mono text-[11px] font-bold text-[#0b6f6b]">{id}</span>;
const StatusPill = ({ date, outstanding, status }) => { const over = isOverdue(date, outstanding); return <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${over ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'}`}><i className={`h-1.5 w-1.5 rounded-full ${over ? 'bg-rose-500' : 'bg-amber-500'}`} />{status(date, outstanding)}</span>; };
function Receivables({ rows, navigate, status }) {
  return <div className="overflow-x-auto"><table className="acct-table w-full"><thead className="bg-[#173567]"><tr>{['Booking', 'Client / Agent', 'Services', 'Invoice', 'Outstanding', 'Gross profit', 'Margin', 'Due date', 'Status', ''].map((x, i) => <th className="table-header" key={i}>{x}</th>)}</tr></thead>
    <tbody className="divide-y divide-slate-100">{rows.map((row) => { const pct = row.total ? Math.min(100, Math.round((row.paid / row.total) * 100)) : 0; return (
      <tr className="table-row" key={row.bookingId}>
        <td className="table-cell"><IdChip id={row.bookingId} /></td>
        <td className="table-cell"><div className="font-semibold text-slate-800">{row.guestName}</div><div className="text-xs text-slate-400">{row.agentName}</div></td>
        <td className="table-cell"><div className="text-[13px] font-semibold text-slate-700">{row.serviceCount} service{row.serviceCount === 1 ? '' : 's'}</div><div className="max-w-[200px] truncate text-xs text-slate-400" title={row.services.map((item) => item.name).join(', ')}>{row.services.map((item) => item.name).join(' • ')}</div></td>
        <td className="table-cell"><div className="font-semibold text-slate-800">{fmt(row.total)}</div><div className="text-xs text-emerald-600">{fmt(row.paid)} received · {pct}%</div></td>
        <td className="table-cell font-bold text-orange-600">{fmt(row.outstanding)}</td>
        <td className="table-cell"><div className={`font-bold ${row.totalGrossProfit >= 0 ? 'text-emerald-700' : 'text-red-700'}`}>{fmt(row.totalGrossProfit)}</div><div className="text-xs text-slate-400">Margin {fmt(row.marginProfit)} · Supplier {fmt(row.supplierProfit)}</div></td>
        <td className="table-cell"><span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-700">{row.selling ? ((row.totalGrossProfit / row.selling) * 100).toFixed(1) : 0}%</span></td>
        <td className="table-cell whitespace-nowrap text-xs text-slate-600">{formatDate(row.dueDate)}</td>
        <td className="table-cell"><StatusPill date={row.dueDate} outstanding={row.outstanding} status={status} /></td>
        <td className="table-cell text-right"><OpenBooking id={row.bookingId} navigate={navigate} label="Open" /></td>
      </tr>); })}{!rows.length && <tr><td colSpan="10"><Empty message="No client receivables found." /></td></tr>}</tbody></table></div>;
}
function Payables({ rows, navigate, status }) { return <div className="overflow-x-auto"><table className="acct-table w-full"><thead className="bg-[#173567]"><tr>{['Booking / guest', 'Suppliers', 'Included services', 'Committed', 'Paid', 'Outstanding', 'Next due', 'Status', 'Action'].map((x) => <th className="table-header" key={x}>{x}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{rows.map((row) => <tr className="table-row" key={row.bookingId}><td className="table-cell"><IdChip id={row.bookingId} /><div className="mt-1 text-xs text-slate-500">{row.guestName}</div></td><td className="table-cell"><div className="max-w-[170px] truncate font-medium" title={row.suppliers.join(', ')}>{row.suppliers.join(', ') || 'Unassigned'}</div><div className="text-xs text-slate-400">{row.suppliers.length} supplier{row.suppliers.length === 1 ? '' : 's'}</div></td><td className="table-cell"><div className="font-semibold">{row.serviceCount} hotel/service item{row.serviceCount === 1 ? '' : 's'}</div><div className="max-w-[230px] truncate text-xs text-slate-400" title={row.services.map((item) => item.name).join(', ')}>{row.services.map((item) => item.name).join(' • ')}</div></td><td className="table-cell">{fmt(row.total)}</td><td className="table-cell text-emerald-600">{fmt(row.paid)}</td><td className="table-cell font-bold text-orange-600">{fmt(row.outstanding)}</td><td className="table-cell text-xs">{formatDate(row.dueDate)}</td><td className="table-cell"><span className={`badge ${isOverdue(row.dueDate, row.outstanding) ? 'bg-red-100 text-red-700' : 'bg-orange-100 text-orange-700'}`}>{status(row.dueDate, row.outstanding)}</span></td><td className="table-cell"><OpenBooking id={row.bookingId} navigate={navigate} label="Open booking" /></td></tr>)}{!rows.length && <tr><td colSpan="9"><Empty message="No supplier payables found." /></td></tr>}</tbody></table></div>; }
function CashLedger({ payments, query }) { const rows = payments.filter((payment) => payment.status === 'Paid' && (!query || [payment.bookingId, payment.supplier, payment.related].join(' ').toLowerCase().includes(query))).sort((a, b) => String(b.date || '').localeCompare(String(a.date || ''))); return <div className="overflow-x-auto"><table className="acct-table w-full"><thead className="bg-[#173567]"><tr>{['Date', 'Booking', 'Direction', 'Related party', 'Service', 'Method', 'Reference', 'Amount'].map((x) => <th className="table-header" key={x}>{x}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{rows.map((payment) => { const isIn = ['Client Payment', 'Receivable'].includes(payment.type); return <tr key={`${payment.bookingId}-${payment.id}`} className="table-row"><td className="table-cell text-xs">{formatDate(payment.date)}</td><td className="table-cell font-mono text-xs text-blue-600">{payment.bookingId}</td><td className={`table-cell font-bold ${isIn ? 'text-emerald-600' : 'text-red-600'}`}>{isIn ? 'Client received' : 'Supplier paid'}</td><td className="table-cell">{payment.supplier || '—'}</td><td className="table-cell text-xs">{payment.related || '—'}</td><td className="table-cell text-xs">{payment.method || '—'}</td><td className="table-cell font-mono text-xs">{payment.ref || payment.reference || '—'}</td><td className={`table-cell font-bold ${isIn ? 'text-emerald-600' : 'text-red-600'}`}>{isIn ? '+' : '-'}{fmt(payment.amount)}</td></tr>; })}{!rows.length && <tr><td colSpan="8"><Empty message="No settled payments have been recorded." /></td></tr>}</tbody></table></div>; }
function ProfitReport({ rows }) {
  const bookings = groupBookingRows(rows, 'client');
  const total = (key) => bookings.reduce((sum, booking) => sum + Number(booking[key] || 0), 0);
  const selling = total('selling'); const totalGrossProfit = total('totalGrossProfit');
  const settledCost = total('settledCost'); const marginProfit = total('marginProfit'); const supplierProfit = total('supplierProfit');
  const pct = (profit, base) => (base ? (profit / base) * 100 : 0);
  const blended = pct(totalGrossProfit, selling);
  const costShare = selling ? Math.min(100, Math.max(0, (settledCost / selling) * 100)) : 0;
  const profitShare = selling ? Math.min(100 - costShare, Math.max(0, (totalGrossProfit / selling) * 100)) : 0;
  const top = [...bookings].sort((a, b) => b.totalGrossProfit - a.totalGrossProfit).slice(0, 5);
  const topMax = Math.max(1, ...top.map((b) => Math.abs(b.totalGrossProfit)));
  const marginTone = (m) => (m >= 10 ? { bar: '#0e8a85', text: 'text-[#0b6f6b]', bg: 'bg-[#0e8a85]/10' } : m >= 0 ? { bar: '#d97706', text: 'text-amber-700', bg: 'bg-amber-50' } : { bar: '#e11d48', text: 'text-rose-700', bg: 'bg-rose-50' });
  const initials = (name = '') => name.split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0]).join('').toUpperCase() || '?';

  return (
    <div>
      {bookings.length > 0 && (
        <div className="grid gap-3 border-b border-slate-100 bg-[#f8fafc] p-3.5 lg:grid-cols-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,.03)] lg:col-span-3">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-slate-400">Where the selling price goes</div>
                <div className="mt-1 flex items-baseline gap-2"><span className="text-[26px] font-extrabold leading-none tracking-tight text-[#13234f]">{fmt(selling)}</span><span className="text-[11.5px] font-semibold text-slate-400">total selling · {bookings.length} bookings</span></div>
              </div>
              <div className="rounded-xl border border-[#0e8a85]/20 bg-[#0e8a85]/[.07] px-3 py-1.5 text-right">
                <div className="text-[9.5px] font-bold uppercase tracking-wider text-[#0b6f6b]">Blended margin</div>
                <div className="text-[20px] font-extrabold leading-tight text-[#0b6f6b]">{blended.toFixed(1)}%</div>
              </div>
            </div>
            <div className="mt-4 flex h-3 overflow-hidden rounded-full bg-slate-100">
              <div className="h-full bg-[#173567] transition-all duration-700" style={{ width: `${costShare}%` }} />
              <div className="h-full bg-[#0e8a85] transition-all duration-700" style={{ width: `${profitShare}%` }} />
            </div>
            <div className="mt-3 grid grid-cols-3 gap-3">
              {[
                { l: 'Settled cost', v: settledCost, c: '#173567', s: `${costShare.toFixed(1)}% of selling` },
                { l: 'Margin profit', v: marginProfit, c: '#2a7fba', s: 'Quotation markup' },
                { l: 'Supplier profit', v: supplierProfit, c: '#0e8a85', s: 'Settlement savings' },
              ].map((k) => (
                <div key={k.l} className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-slate-400"><span className="h-2 w-2 rounded-full" style={{ background: k.c }} />{k.l}</div>
                  <div className="mt-0.5 truncate text-[15px] font-extrabold text-slate-800">{fmt(k.v)}</div>
                  <div className="text-[10.5px] font-medium text-slate-400">{k.s}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,.03)] lg:col-span-2">
            <div className="mb-2.5 flex items-center justify-between">
              <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-slate-400">Top bookings by profit</div>
              <TrendingUp className="h-3.5 w-3.5 text-[#0e8a85]" />
            </div>
            <div className="space-y-2.5">
              {top.map((b, i) => (
                <div key={b.bookingId} className="flex items-center gap-2.5">
                  <span className="grid h-5 w-5 shrink-0 place-items-center rounded-md bg-[#173567]/[.08] text-[10px] font-extrabold text-[#173567]">{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2 text-[11.5px]"><span className="truncate font-bold text-slate-700">{b.guestName}</span><span className="shrink-0 font-extrabold text-[#0b6f6b]">{fmt(b.totalGrossProfit)}</span></div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-gradient-to-r from-[#0e8a85] to-[#22c3a6] transition-all duration-700" style={{ width: `${Math.max(4, (Math.abs(b.totalGrossProfit) / topMax) * 100)}%` }} /></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="acct-table w-full min-w-[980px]">
          <thead className="bg-[#173567]">
            <tr>{['Booking', 'Guest / Agent', 'Services', 'Selling', 'Settled cost', 'Margin · Supplier', 'Gross profit', 'Margin'].map((x, i) => <th className={`table-header ${i >= 3 && i <= 6 ? 'text-right' : ''}`} key={x}>{x}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {bookings.map((booking) => {
              const m = pct(booking.totalGrossProfit, booking.selling); const tone = marginTone(m);
              return (
                <tr key={booking.bookingId} className="table-row">
                  <td className="table-cell"><IdChip id={booking.bookingId} /></td>
                  <td className="table-cell">
                    <div className="flex items-center gap-2.5">
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#173567]/[.07] text-[11px] font-extrabold text-[#173567]">{initials(booking.guestName)}</span>
                      <div className="min-w-0"><div className="truncate text-[12.5px] font-bold text-slate-800">{booking.guestName}</div><div className="truncate text-[11px] font-medium text-slate-400">{booking.agentName}</div></div>
                    </div>
                  </td>
                  <td className="table-cell">
                    <div className="flex items-center gap-2"><span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-extrabold text-slate-600">{booking.serviceCount}</span><span className="max-w-[210px] truncate text-[11.5px] text-slate-500" title={booking.services.map((item) => item.name).join(', ')}>{booking.services.map((item) => item.name).join(' • ')}</span></div>
                  </td>
                  <td className="table-cell text-right text-[12.5px] font-bold tabular-nums text-slate-800">{fmt(booking.selling)}</td>
                  <td className="table-cell text-right tabular-nums"><div className="text-[12.5px] font-semibold text-slate-700">{fmt(booking.settledCost)}</div><div className="text-[10.5px] text-slate-400">Quoted {fmt(booking.quotedCost)}</div></td>
                  <td className="table-cell text-right tabular-nums"><div className={`text-[12.5px] font-bold ${booking.marginProfit >= 0 ? 'text-[#2a7fba]' : 'text-rose-600'}`}>{fmt(booking.marginProfit)}</div><div className="text-[10.5px] font-semibold text-[#0e8a85]">+ {fmt(booking.supplierProfit)}</div></td>
                  <td className="table-cell text-right"><span className={`inline-flex rounded-lg px-2.5 py-1 text-[12.5px] font-extrabold tabular-nums ${booking.totalGrossProfit >= 0 ? 'bg-[#0e8a85]/10 text-[#0b6f6b]' : 'bg-rose-50 text-rose-700'}`}>{fmt(booking.totalGrossProfit)}</span></td>
                  <td className="table-cell">
                    <div className="flex min-w-[96px] items-center gap-2"><div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full transition-all duration-700" style={{ width: `${Math.min(100, Math.max(4, (m / 15) * 100))}%`, background: tone.bar }} /></div><span className={`w-11 shrink-0 text-right text-[12px] font-extrabold tabular-nums ${tone.text}`}>{m.toFixed(1)}%</span></div>
                  </td>
                </tr>
              );
            })}
            {!bookings.length && <tr><td colSpan="8"><Empty message="No booking profitability data found." /></td></tr>}
          </tbody>
          {bookings.length > 0 && (
            <tfoot>
              <tr className="no-row-anim bg-[#173567] text-white">
                <td colSpan="3" className="px-4 py-3.5">
                  <div className="flex items-center gap-2.5">
                    <span className="grid h-8 w-8 place-items-center rounded-lg bg-white/12 text-white"><TrendingUp className="h-4 w-4" /></span>
                    <div className="leading-tight"><div className="text-[12px] font-extrabold uppercase tracking-wider">Grand total</div><div className="text-[10.5px] font-medium text-white/60">{bookings.length} bookings</div></div>
                  </div>
                </td>
                <td className="px-4 py-3.5 text-right tabular-nums"><div className="text-[14px] font-extrabold">{fmt(selling)}</div><div className="text-[10px] font-semibold uppercase tracking-wider text-white/55">Selling</div></td>
                <td className="px-4 py-3.5 text-right tabular-nums"><div className="text-[14px] font-extrabold">{fmt(settledCost)}</div><div className="text-[10px] font-semibold uppercase tracking-wider text-white/55">Cost</div></td>
                <td className="px-4 py-3.5 text-right tabular-nums"><div className="text-[14px] font-extrabold">{fmt(marginProfit)}</div><div className="text-[10.5px] font-semibold text-[#5eead4]">+ {fmt(supplierProfit)} supplier</div></td>
                <td className="px-4 py-3.5 text-right"><span className="inline-flex rounded-lg bg-white px-3 py-1.5 text-[14px] font-extrabold tabular-nums text-[#0b6f6b] shadow-sm">{fmt(totalGrossProfit)}</span></td>
                <td className="px-4 py-3.5">
                  <div className="flex min-w-[96px] items-center gap-2"><div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/20"><div className="h-full rounded-full bg-[#5eead4]" style={{ width: `${Math.min(100, Math.max(4, (blended / 15) * 100))}%` }} /></div><span className="w-11 shrink-0 text-right text-[13px] font-extrabold tabular-nums">{blended.toFixed(1)}%</span></div>
                </td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
}
