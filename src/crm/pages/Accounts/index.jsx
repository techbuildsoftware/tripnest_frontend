import React, { useEffect, useMemo, useState } from 'react';
import PageHero, { StatCard } from '../../components/ui/PageHero';
import ExpandText from '../../components/ui/ExpandText';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, BookOpen, CircleDollarSign, Landmark, Search, TrendingDown, TrendingUp, Wallet, CalendarClock, Receipt } from 'lucide-react';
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
const OpenBooking = ({ id, navigate, label = 'Open' }) => <button onClick={() => navigate(`/app/bookings/${id}?tab=Payments`)} className="inline-flex h-6 items-center gap-1 rounded-full bg-teal-50 px-2.5 text-[11px] font-bold text-[#0b6f6b] hover:bg-[#0e8a85] hover:text-white">{label}<ArrowRight className="h-3 w-3" /></button>;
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
    { label: 'Client outstanding', value: fmt(totals.clientOutstanding), sub: `${overdueReceivables.length} overdue`, icon: CircleDollarSign, color: 'from-blue-500 to-indigo-600', bar: 'text-blue-500' },
    { label: 'Supplier outstanding', value: fmt(totals.supplierOutstanding), sub: `${overduePayables.length} overdue`, icon: TrendingDown, color: 'from-orange-400 to-red-500', bar: 'text-orange-500' },
    { label: 'Margin profit', value: fmt(totals.markupProfit), sub: `${totals.sellingTotal ? ((totals.markupProfit / totals.sellingTotal) * 100).toFixed(1) : 0}% quotation margin`, icon: TrendingUp, color: 'from-blue-500 to-indigo-600', bar: 'text-indigo-500' },
    { label: 'Supplier profit', value: fmt(totals.supplierSavings), sub: 'After final settlement', icon: TrendingUp, color: 'from-teal-400 to-emerald-600', bar: 'text-emerald-500' },
    { label: 'Total gross profit', value: fmt(totals.grossProfit), sub: `${totals.sellingTotal ? ((totals.grossProfit / totals.sellingTotal) * 100).toFixed(1) : 0}% final margin`, icon: TrendingUp, color: 'from-green-500 to-emerald-700', bar: 'text-green-600' },
    { label: 'Net collected cash', value: fmt(totals.realisedCash), sub: `In ${fmt(cashIn)} - Out ${fmt(cashOut)}`, icon: Wallet, color: 'from-purple-500 to-violet-700', bar: 'text-purple-500' },
  ];

  return <div className="min-h-full space-y-2.5 bg-gradient-to-b from-[#eaf3f8] to-[#f6f8fc] p-3 sm:px-4">
    <PageHero icon={CircleDollarSign} title="Accounts & Profitability" subtitle={<>Client receivables and supplier payables · <b>{fmt(totals.clientOutstanding)}</b> to collect</>}>
      <div className="relative min-w-[190px] flex-1 sm:w-80 sm:flex-none">
        <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
        <input value={search} onChange={(event) => setSearch(event.target.value)} className="h-9 w-full rounded-xl border-0 bg-white pl-9 pr-3 text-xs font-medium text-slate-700 outline-none placeholder:text-slate-400 focus:ring-2 focus:ring-teal-300" placeholder="Search booking, guest, supplier…" />
      </div>
      <select aria-label="Payment status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="h-9 rounded-xl border-0 bg-white px-3 text-xs font-bold text-slate-700 outline-none"><option value="All">All status</option><option>Open</option><option>Overdue</option><option>Settled</option></select>
    </PageHero>
    <div className="grid grid-cols-2 gap-2 lg:grid-cols-3 xl:grid-cols-6">
      {cards.map(({ label, value, sub, icon }, i) => <StatCard key={label} icon={icon} label={label} value={value} note={sub} tone={['amber', 'rose', 'sky', 'green', 'teal', 'violet'][i % 6]} />)}
    </div>
    <section className="overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-[0_10px_28px_-20px_rgba(19,35,79,.4)]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-3 py-2">
        <div className="flex max-w-full gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-slate-50 p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {TABS.map((tab) => { const Icon = TAB_ICON[tab]; const active = activeTab === tab; const count = TAB_COUNT[tab]; return (
            <button key={tab} onClick={() => { if (tab === 'Payment Planner') navigate('/app/accounts/payment-planner'); else { setActiveTab(tab); if (location.search) navigate('/app/accounts', { replace: true }); } }}
              className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${active ? 'bg-[#e6f6f4] text-[#0b6f6b] ring-1 ring-[#bfe6e2]' : 'text-slate-500 hover:bg-white hover:text-[#13234f]'}`}>
              <Icon className="h-3.5 w-3.5" strokeWidth={2.2} />{tab}
              {count != null && <span className={`rounded-full px-1.5 py-px text-[10px] font-extrabold ${active ? 'bg-white text-[#0b6f6b]' : 'bg-slate-200/80 text-slate-500'}`}>{count}</span>}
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

const IdChip = ({ id }) => <span className="font-mono text-[11.5px] font-bold text-[#0e8a85]">{id}</span>;
const StatusPill = ({ date, outstanding, status }) => { const label = status(date, outstanding); const tone = isOverdue(date, outstanding) ? ['bg-rose-50 text-rose-700', 'bg-rose-500'] : label === 'Settled' ? ['bg-emerald-50 text-emerald-700', 'bg-emerald-500'] : ['bg-amber-50 text-amber-700', 'bg-amber-500']; return <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10.5px] font-bold ${tone[0]}`}><i className={`h-1.5 w-1.5 rounded-full ${tone[1]}`} />{label}</span>; };
const Count = ({ n }) => <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10.5px] font-extrabold text-slate-600">{n}</span>;
const Grid = ({ head, right = [], minWidth, children }) => <div className="overflow-x-auto"><table data-sortable="false" className="tn-grid w-full" style={{ minWidth }}><thead><tr>{head.map((label) => <th key={label} className={right.includes(label) ? '!text-right' : ''}>{label}</th>)}</tr></thead><tbody>{children}</tbody></table></div>;
function Receivables({ rows, navigate, status }) {
  return <Grid minWidth={1220} head={['Booking', 'Client', 'Agent', 'Qty', 'Services', 'Invoice', 'Received', 'Outstanding', 'Gross profit', 'Margin', 'Due date', 'Status', 'Action']} right={['Invoice', 'Received', 'Outstanding', 'Gross profit']}>
    {rows.map((row) => { const pct = row.total ? Math.min(100, Math.round((row.paid / row.total) * 100)) : 0; return (
      <tr className="hv-row" key={row.bookingId}>
        <td><IdChip id={row.bookingId} /></td>
        <td className="max-w-[150px] truncate font-extrabold text-[#13234f]" title={row.guestName}>{row.guestName || '—'}</td>
        <td className="max-w-[130px] truncate text-slate-600" title={row.agentName}>{row.agentName || '—'}</td>
        <td><Count n={row.serviceCount} /></td>
        <td><ExpandText items={row.services.map((item) => item.name)} title="Services" width={170} className="text-slate-500" /></td>
        <td className="!text-right font-bold tabular-nums text-[#13234f]">{fmt(row.total)}</td>
        <td className="!text-right font-semibold tabular-nums text-emerald-600">{fmt(row.paid)} <span className="text-[10px] text-slate-400">{pct}%</span></td>
        <td className="!text-right font-extrabold tabular-nums text-orange-600">{fmt(row.outstanding)}</td>
        <td className={`!text-right font-extrabold tabular-nums ${row.totalGrossProfit >= 0 ? 'text-emerald-700' : 'text-red-700'}`} title={`Margin ${fmt(row.marginProfit)} · Supplier ${fmt(row.supplierProfit)}`}>{fmt(row.totalGrossProfit)}</td>
        <td><span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-extrabold text-slate-700">{row.selling ? ((row.totalGrossProfit / row.selling) * 100).toFixed(1) : 0}%</span></td>
        <td className="text-slate-600">{formatDate(row.dueDate)}</td>
        <td><StatusPill date={row.dueDate} outstanding={row.outstanding} status={status} /></td>
        <td><OpenBooking id={row.bookingId} navigate={navigate} /></td>
      </tr>); })}
    {!rows.length && <tr><td colSpan="13"><Empty message="No client receivables found." /></td></tr>}
  </Grid>;
}
function Payables({ rows, navigate, status }) {
  return <Grid minWidth={1150} head={['Booking', 'Guest', 'Suppliers', 'Qty', 'Services', 'Committed', 'Paid', 'Outstanding', 'Next due', 'Status', 'Action']} right={['Committed', 'Paid', 'Outstanding']}>
    {rows.map((row) => <tr className="hv-row" key={row.bookingId}>
      <td><IdChip id={row.bookingId} /></td>
      <td className="max-w-[150px] truncate font-extrabold text-[#13234f]" title={row.guestName}>{row.guestName || '—'}</td>
      <td><ExpandText items={row.suppliers.length ? row.suppliers : ['Unassigned']} title="Suppliers" width={180} className="font-semibold text-slate-700" /></td>
      <td><Count n={row.serviceCount} /></td>
      <td><ExpandText items={row.services.map((item) => item.name)} title="Services" width={190} className="text-slate-500" /></td>
      <td className="!text-right font-bold tabular-nums text-[#13234f]">{fmt(row.total)}</td>
      <td className="!text-right font-semibold tabular-nums text-emerald-600">{fmt(row.paid)}</td>
      <td className="!text-right font-extrabold tabular-nums text-orange-600">{fmt(row.outstanding)}</td>
      <td className="text-slate-600">{formatDate(row.dueDate)}</td>
      <td><StatusPill date={row.dueDate} outstanding={row.outstanding} status={status} /></td>
      <td><OpenBooking id={row.bookingId} navigate={navigate} label="Open" /></td>
    </tr>)}
    {!rows.length && <tr><td colSpan="11"><Empty message="No supplier payables found." /></td></tr>}
  </Grid>;
}
function CashLedger({ payments, query }) {
  const rows = payments.filter((payment) => payment.status === 'Paid' && (!query || [payment.bookingId, payment.supplier, payment.related].join(' ').toLowerCase().includes(query))).sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
  return <Grid minWidth={980} head={['Date', 'Booking', 'Direction', 'Related party', 'Service', 'Method', 'Reference', 'Amount']} right={['Amount']}>
    {rows.map((payment) => { const isIn = ['Client Payment', 'Receivable'].includes(payment.type); return <tr key={`${payment.bookingId}-${payment.id}`} className="hv-row">
      <td className="text-slate-600">{formatDate(payment.date)}</td>
      <td><IdChip id={payment.bookingId} /></td>
      <td><span className={`rounded-md px-1.5 py-0.5 text-[10.5px] font-extrabold ${isIn ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>{isIn ? 'Client received' : 'Supplier paid'}</span></td>
      <td><ExpandText text={payment.supplier} title="Related party" width={200} className="font-semibold text-slate-700" /></td>
      <td><ExpandText text={payment.related} title="Service" width={260} className="text-slate-600" /></td>
      <td className="text-slate-600">{payment.method || '—'}</td>
      <td className="font-mono !text-[11px] text-slate-500">{payment.ref || payment.reference || '—'}</td>
      <td className={`!text-right font-extrabold tabular-nums ${isIn ? 'text-emerald-600' : 'text-rose-600'}`}>{isIn ? '+' : '-'}{fmt(payment.amount)}</td>
    </tr>; })}
    {!rows.length && <tr><td colSpan="8"><Empty message="No settled payments have been recorded." /></td></tr>}
  </Grid>;
}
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

      <Grid minWidth={1240} head={['Booking', 'Guest', 'Agent', 'Qty', 'Services', 'Selling', 'Settled cost', 'Quoted cost', 'Margin profit', 'Supplier profit', 'Gross profit', 'Margin']} right={['Selling', 'Settled cost', 'Quoted cost', 'Margin profit', 'Supplier profit', 'Gross profit']}>
        {bookings.map((booking) => { const m = pct(booking.totalGrossProfit, booking.selling); const tone = marginTone(m); return (
          <tr key={booking.bookingId} className="hv-row">
            <td><IdChip id={booking.bookingId} /></td>
            <td className="max-w-[140px] truncate font-extrabold text-[#13234f]" title={booking.guestName}>{booking.guestName || '—'}</td>
            <td className="max-w-[120px] truncate text-slate-600" title={booking.agentName}>{booking.agentName || '—'}</td>
            <td><Count n={booking.serviceCount} /></td>
            <td><ExpandText items={booking.services.map((item) => item.name)} title="Services" width={130} className="text-slate-500" /></td>
            <td className="!text-right font-bold tabular-nums text-[#13234f]">{fmt(booking.selling)}</td>
            <td className="!text-right font-semibold tabular-nums text-slate-700">{fmt(booking.settledCost)}</td>
            <td className="!text-right tabular-nums text-slate-400">{fmt(booking.quotedCost)}</td>
            <td className={`!text-right font-bold tabular-nums ${booking.marginProfit >= 0 ? 'text-[#2a7fba]' : 'text-rose-600'}`}>{fmt(booking.marginProfit)}</td>
            <td className="!text-right font-semibold tabular-nums text-[#0e8a85]">{fmt(booking.supplierProfit)}</td>
            <td className={`!text-right font-extrabold tabular-nums ${booking.totalGrossProfit >= 0 ? 'text-[#0b6f6b]' : 'text-rose-700'}`}>{fmt(booking.totalGrossProfit)}</td>
            <td><span className={`rounded-md px-1.5 py-0.5 text-[11px] font-extrabold ${tone.bg} ${tone.text}`}>{m.toFixed(1)}%</span></td>
          </tr>); })}
        {bookings.length > 0 && <tr className="font-extrabold text-[#13234f]" style={{ background: '#e8f1f8' }}>
          <td colSpan="5" className="uppercase tracking-wider">Grand total · {bookings.length} bookings</td>
          <td className="!text-right tabular-nums">{fmt(selling)}</td>
          <td className="!text-right tabular-nums">{fmt(settledCost)}</td>
          <td className="!text-right tabular-nums">{fmt(total('quotedCost'))}</td>
          <td className="!text-right tabular-nums">{fmt(marginProfit)}</td>
          <td className="!text-right tabular-nums">{fmt(supplierProfit)}</td>
          <td className="!text-right tabular-nums text-[#0b6f6b]">{fmt(totalGrossProfit)}</td>
          <td>{blended.toFixed(1)}%</td>
        </tr>}
        {!bookings.length && <tr><td colSpan="12"><Empty message="No booking profitability data found." /></td></tr>}
      </Grid>
    </div>
  );
}
