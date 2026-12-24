import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Area, Bar, CartesianGrid, Cell, ComposedChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import {
  ArrowDownRight, ArrowUpRight, CalendarDays, ChevronLeft, ChevronRight, FilePlus2, MessageSquarePlus,
  PlaneLanding, PlaneTakeoff, BedDouble, LogOut as CheckOutIcon, Users, FileText,
  CheckCircle2, XCircle, Plane, Trophy, MapPin, ArrowRight, Receipt, BarChart3, Briefcase,
} from 'lucide-react';
import { apiClient } from '../../lib/api';
import ExportButtons from '../../components/ui/ExportButtons';
import { useDisplayCurrency } from '../../lib/displayCurrency';
import { useAuth } from '../../context/AuthContext';
import { todayIsoInTimeZone } from '../../lib/date';
import heroImg from '../../assets/thailand_phiphi.jpg';
import phuketImg from '../../assets/thailand_phuket.jpg';
import krabiImg from '../../assets/thailand_krabi.jpg';
import bangkokImg from '../../assets/thailand_bangkok.jpg';
import chiangmaiImg from '../../assets/thailand_chiangmai.jpg';
import samuiImg from '../../assets/thailand_kohsamui.jpg';

/* ───────────────────────── helpers ───────────────────────── */
const NAVY = '#13234f';
const SOFT = ['#0e8a85', '#173567', '#7fb8d6', '#9ad4cf', '#b8c4d6', '#d9c9a3'];
const TEAL = '#0e8a85';
const SYMBOLS = { THB: '฿', INR: '₹', USD: '$', AED: 'AED ', EUR: '€', GBP: '£', SGD: 'S$' };
const symbolOf = (code) => SYMBOLS[code] || `${code} `;
// Indian lakh / crore units only make sense for rupees; other currencies use K / M.
const compactMoney = (n, code) => {
  const v = Number(n || 0);
  const s = `${v < 0 ? '-' : ''}${symbolOf(code)}`;
  const a = Math.abs(v);
  if (code === 'INR') {
    if (a >= 10000000) return `${s}${(a / 10000000).toFixed(2)}Cr`;
    if (a >= 100000) return `${s}${(a / 100000).toFixed(2)}L`;
  } else if (a >= 1000000) return `${s}${(a / 1000000).toFixed(2)}M`;
  if (a >= 1000) return `${s}${(a / 1000).toFixed(1)}K`;
  return `${s}${a.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
};
const fullMoney = (n, code) => `${symbolOf(code)}${Number(n || 0).toLocaleString(code === 'INR' ? 'en-IN' : 'en-US', { maximumFractionDigits: 2 })}`;
const NO_FILTERS = { from: '', to: '', country: '', agent: '', status: '' };
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const monthTitle = (ym) => { const [y, m] = ym.split('-').map(Number); return `${MONTHS[m - 1]} ${y}`; };
const destImage = (name = '') => {
  const n = name.toLowerCase();
  if (n.includes('phuket')) return phuketImg;
  if (n.includes('krabi')) return krabiImg;
  if (n.includes('bangkok') || n.includes('pattaya')) return bangkokImg;
  if (n.includes('chiang')) return chiangmaiImg;
  if (n.includes('samui')) return samuiImg;
  if (n.includes('phi')) return heroImg;
  return null;
};
const pctDelta = (cur, prev) => {
  if (!prev) return cur > 0 ? { v: 100, up: true } : null;
  const d = Math.round(((cur - prev) / prev) * 100);
  return { v: Math.abs(d), up: d >= 0 };
};
const EV_COLOR = { arrival: '#64a6c8', departure: '#9b8fc9', checkin: '#4fb3a5', checkout: '#d9a95b' };
const EV_META = {
  arrival: { icon: PlaneLanding, label: 'Arrival', tone: 'bg-sky-50 text-sky-600' },
  departure: { icon: PlaneTakeoff, label: 'Departure', tone: 'bg-violet-50 text-violet-600' },
  checkin: { icon: BedDouble, label: 'Check-in', tone: 'bg-emerald-50 text-emerald-600' },
  checkout: { icon: CheckOutIcon, label: 'Check-out', tone: 'bg-amber-50 text-amber-600' },
};

function useCount(target, ms = 800) {
  const [v, setV] = useState(0);
  const raf = useRef(0);
  useEffect(() => {
    const to = Number(target) || 0;
    const t0 = performance.now();
    const tick = (t) => {
      const p = Math.min(1, (t - t0) / ms);
      setV(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [target, ms]);
  return v;
}
const Count = ({ value, money }) => { const v = useCount(value); return <>{money ? compactMoney(v === Math.round(Number(value) || 0) ? value : v, money) : v.toLocaleString()}</>; };

const Card = ({ className = '', children, delay = 0 }) => (
  <section
    className={`dz-rise flex min-h-0 min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-[0_8px_24px_-16px_rgba(19,35,79,.28)] ${className}`}
    style={{ animationDelay: `${delay}ms` }}
  >
    {children}
  </section>
);
const CardHead = ({ title, sub, right, onOpen }) => (
  <header className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-100 px-4 py-2.5">
    <div className="min-w-0">
      <h3 className="truncate text-[13px] font-bold text-[#13234f]">{onOpen ? <button type="button" onClick={onOpen} className="hover:text-[#0e8a85] hover:underline" title="Open detailed records">{title} ›</button> : title}</h3>
      {sub && <p className="truncate text-[11px] font-medium text-slate-400">{sub}</p>}
    </div>
    {right}
  </header>
);
const Empty = ({ text }) => (
  <div className="grid flex-1 place-items-center px-4 py-6 text-center text-[12px] font-medium text-slate-400">{text}</div>
);
const SeeAll = ({ onClick, label = 'View all' }) => (
  <button type="button" onClick={onClick} className="inline-flex shrink-0 items-center gap-1 text-[11.5px] font-bold text-[#0e8a85] hover:underline">
    {label} <ArrowRight className="h-3 w-3" />
  </button>
);

/* ───────────────────────── KPI tile (compact) ───────────────────────── */
const KPI_TONES = { navy: ['#3157a8', '#13234f'], teal: ['#19b3a6', '#0b7773'], violet: ['#9b7bf0', '#6a47c9'], rose: ['#f47c8f', '#d63f5c'], amber: ['#f9a83c', '#e8740c'], sky: ['#45b6ee', '#1d7fc0'] };
function Kpi({ icon: Icon, label, value, suffix = '', delta, tone, onClick, delay }) {
  const [light, dark] = KPI_TONES[tone] || KPI_TONES.teal;
  return (
    <button
      type="button"
      onClick={onClick}
      style={{ animationDelay: `${delay}ms`, background: `linear-gradient(135deg, #fff 45%, ${light}1f)` }}
      className="dz-rise group relative flex min-w-0 items-center gap-2.5 overflow-hidden rounded-2xl border border-slate-200/70 px-3 py-2.5 text-left shadow-[0_8px_20px_-16px_rgba(19,35,79,.35)] transition hover:shadow-[0_14px_26px_-14px_rgba(19,35,79,.4)] hover:brightness-[1.02]"
    >
      <span className="absolute inset-y-0 left-0 w-1" style={{ background: `linear-gradient(${light}, ${dark})` }} />
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-white transition group-hover:scale-110" style={{ background: `linear-gradient(135deg, ${light}, ${dark})`, boxShadow: `0 8px 16px -8px ${dark}` }}>
        <Icon className="h-[17px] w-[17px]" strokeWidth={2.2} />
      </span>
      <span className="min-w-0 flex-1 leading-tight">
        <span className="block truncate text-[10px] font-bold uppercase tracking-wide text-slate-500">{label}</span>
        <span className="block text-[21px] font-extrabold text-[#13234f]"><Count value={value} />{suffix}</span>
      </span>
      {delta && (
        <span className={`hidden shrink-0 items-center rounded-full px-1.5 py-0.5 text-[10px] font-bold sm:inline-flex ${delta.up ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-600'}`}>
          {delta.up ? <ArrowUpRight className="h-2.5 w-2.5" /> : <ArrowDownRight className="h-2.5 w-2.5" />}{delta.v}%
        </span>
      )}
    </button>
  );
}

/* ───────────────────────── Drill-down records ───────────────────────── */
function DrillDown({ drill, code, money, onClose, navigate }) {
  useEffect(() => {
    const close = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [onClose]);
  const { type, title, rows } = drill;
  const columns = {
    bookings: [['Booking', 'id'], ['Guest', 'guest'], ['Agent', 'agent'], ['Status', 'status'], ['Arrival', 'arrival'], ['Departure', 'departure'], ['Pax', 'pax'], ...(money ? [[`Amount (${code})`, 'amount'], [`Balance (${code})`, 'balance']] : [])],
    queries: [['Enquiry', 'id'], ['Guest', 'guest'], ['Agent', 'agent'], ['Destination', 'destination'], ['Date', 'date'], ['Status', 'status'], ['Source', 'source']],
    quotations: [['Quotation', 'id'], ['Guest', 'guest'], ['Agent', 'agent'], ['Destination', 'destination'], ['Created', 'date'], ['Status', 'status']],
  }[type];
  const show = (value) => (typeof value === 'number' ? value.toLocaleString('en-US', { maximumFractionDigits: 2 }) : value || '—');
  const total = type === 'bookings' && money ? rows.reduce((sum, r) => sum + (Number(r.amount) || 0), 0) : null;
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/40 p-3" onClick={onClose}>
      <div role="dialog" aria-label={title} className="flex max-h-[85vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl bg-white shadow-xl" onClick={(e) => e.stopPropagation()}>
        <header className="flex flex-wrap items-center gap-2 border-b border-slate-200 px-4 py-2.5">
          <div className="mr-auto">
            <h3 className="text-[14px] font-bold text-[#13234f]">{title}</h3>
            <p className="text-[11px] text-slate-500">{rows.length} record{rows.length === 1 ? '' : 's'}{total !== null ? ` · total ${fullMoney(total, code)}` : ''}</p>
          </div>
          <ExportButtons filename={`dashboard-${type}`} title={title} disabled={!rows.length} sections={() => [{ title, head: columns.map(([label]) => label), rows: rows.map((r) => columns.map(([, key]) => r[key] ?? '')) }]} />
          <button type="button" onClick={onClose} className="h-8 rounded-lg px-3 text-[12px] font-bold text-slate-600 hover:bg-slate-100">Close</button>
        </header>
        <div className="overflow-auto">
          <table className="w-full min-w-[720px] text-left text-[12px]">
            <thead className="sticky top-0 bg-slate-50 text-[10px] uppercase tracking-wide text-slate-500">
              <tr>{columns.map(([label]) => <th key={label} className="px-3 py-2 font-bold">{label}</th>)}</tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && navigate(`/app/${type}/${r.id}`)} onClick={() => navigate(`/app/${type}/${r.id}`)} className="cursor-pointer border-t border-slate-100 hover:bg-[#e6f6f4]">
                  {columns.map(([label, key]) => <td key={label} className="px-3 py-2">{show(r[key])}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
          {!rows.length && <Empty text="No records match." />}
        </div>
      </div>
    </div>
  );
}

/* ───────────────────────── Page ───────────────────────── */
export default function Dashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const today = todayIsoInTimeZone();
  const [month, setMonth] = useState(() => today.slice(0, 7));
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [metric, setMetric] = useState('revenue');
  const [board, setBoard] = useState('agents');
  const [day, setDay] = useState(today);
  const [currency, setCurrency] = useDisplayCurrency();
  const [filters, setFilters] = useState(NO_FILTERS);
  const [drill, setDrill] = useState(null);

  useEffect(() => {
    let live = true;
    const params = new URLSearchParams({ month, currency });
    Object.entries(filters).forEach(([key, value]) => { if (value) params.set(key, value); });
    const load = () => apiClient.get(`/dashboard?${params}`)
      .then((r) => { if (live) { setData(r.data); setError(''); } })
      .catch((e) => { if (live) setError(e.message || 'Unable to load dashboard data.'); });
    load();
    // New website bookings and status changes appear without a page refresh.
    const timer = setInterval(() => { if (!document.hidden) load(); }, 20000);
    return () => { live = false; clearInterval(timer); };
  }, [month, currency, filters]);

  useEffect(() => { setDay(month === today.slice(0, 7) ? today : `${month}-01`); }, [month, today]);

  const d = data || {};
  const s = d.summary || {};
  const monthly = useMemo(() => (d.monthly || []).map((m) => ({ ...m, queries: +m.queries || 0, bookings: +m.bookings || 0, revenue: +m.revenue || 0 })), [d.monthly]);
  const mi = Number(month.slice(5, 7)) - 1;
  const cur = monthly[mi] || {};
  const prev = mi > 0 ? (monthly[mi - 1] || {}) : null;
  const events = d.calendar?.events || [];
  const years = useMemo(() => [...new Set([...(d.availableYears || []).map(String), month.slice(0, 4), today.slice(0, 4)])].sort().reverse(), [d.availableYears, month, today]);

  const shift = (n) => { const [y, m] = month.split('-').map(Number); setMonth(new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7)); };

  /* calendar model */
  const year = Number(month.slice(0, 4));
  const daysInMonth = new Date(year, mi + 1, 0).getDate();
  const firstDow = (new Date(year, mi, 1).getDay() + 6) % 7; // Monday first
  const cells = useMemo(() => {
    const arr = [...Array(firstDow).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
    while (arr.length % 7) arr.push(null);
    return arr;
  }, [firstDow, daysInMonth]);
  const eventsByDay = useMemo(() => {
    const map = {};
    events.forEach((e) => { (map[e.date] = map[e.date] || []).push(e); });
    return map;
  }, [events]);
  const dayEvents = eventsByDay[day] || [];
  const dayLabel = new Intl.DateTimeFormat('en-US', { weekday: 'long', day: 'numeric', month: 'short' }).format(new Date(`${day}T00:00:00`));

  const arrivalsToday = s.todayArrivals?.bookings || 0;
  const departuresToday = s.todayDepartures?.bookings || 0;

  const code = d.currency || currency;
  const money = d.canSeeMoney !== false;
  const fmt = (v) => compactMoney(v, code);
  const records = d.records || { bookings: [], queries: [], quotations: [] };
  const options = d.filterOptions || { currencies: ['THB'], countries: [], agents: [], statuses: [] };
  const openBookings = (title, test = () => true, list = records.bookings) => setDrill({ type: 'bookings', title, rows: list.filter(test) });
  const openQueries = (title, test = () => true) => setDrill({ type: 'queries', title, rows: records.queries.filter(test) });
  const openQuotations = (title) => setDrill({ type: 'quotations', title, rows: records.quotations });
  const byIds = (ids = []) => (row) => ids.includes(row.id);
  const isConfirmedRow = (row) => !['Cancelled', 'Pending'].includes(row.status);
  const openBoard = (row) => openBookings(row.name, byIds(row.bookingIds));
  const filtered = Object.values(filters).some(Boolean);

  const exportSections = () => {
    const amount = money ? [`Amount (${code})`, `Paid (${code})`, `Balance (${code})`] : [];
    return [
      { title: 'Summary', head: ['Measure', 'Value'], rows: [
        ['Period', `${d.period?.from} to ${d.period?.to}`], ['Country', filters.country || 'All'], ['Agent', options.agents.find((a) => a.id === filters.agent)?.name || 'All'], ['Booking status', filters.status || 'All'],
        ['Enquiries', s.totalQueries || 0], ['Quotations', s.quotations || 0], ['Confirmed bookings', s.confirmedBookings || 0], ['Pending bookings', s.pendingBookings || 0], ['Travellers', s.totalPax || 0],
        ...(money ? [[`Revenue (${code})`, s.revenue || 0], [`Paid (${code})`, s.amountPaid || 0], [`Outstanding (${code})`, s.amountLeft || 0]] : []),
      ] },
      { title: 'Sales funnel', head: ['Stage', 'Enquiries'], rows: [['Enquiry', d.funnel?.enquiries || 0], ['Quotation sent', d.funnel?.quoted || 0], ['Confirmed booking', d.funnel?.converted || 0], ['Bookings without an enquiry', d.funnel?.directBookings || 0]] },
      { title: 'Agent leaderboard', head: ['Agent', 'Bookings', ...(money ? [`Revenue (${code})`, 'Commission %', `Commission (${code})`] : []), 'Enquiries', 'Conversion %'], rows: (d.topAgents || []).map((a) => [a.name, a.bookings, ...(money ? [a.revenue, a.commissionPercent ?? 'Not set', a.commission ?? 'Not set'] : []), a.enquiries, a.conversion ?? '-']) },
      ...(money ? [{ title: 'Revenue mix', head: ['Type', `Revenue (${code})`], rows: (d.revenueBreakdown || []).map((m) => [m.name, m.value]) }] : []),
      { title: 'Bookings', head: ['Booking', 'Guest', 'Agent', 'Destination', 'Status', 'Booked on', 'Arrival', 'Departure', 'Pax', ...amount], rows: records.bookings.map((r) => [r.id, r.guest, r.agent, r.destination, r.status, r.bookedOn, r.arrival, r.departure, r.pax, ...(money ? [r.amount, r.paid, r.balance] : [])]) },
      { title: 'Enquiries', head: ['Enquiry', 'Guest', 'Agent', 'Destination', 'Date', 'Status', 'Source'], rows: records.queries.map((r) => [r.id, r.guest, r.agent, r.destination, r.date, r.status, r.source]) },
    ];
  };

  const stateCounts = s.bookingStatusCounts || {};
  const donut = [
    { name: 'Confirmed', value: stateCounts.Confirmed || 0, color: '#0e8a85' },
    { name: 'Pending', value: stateCounts.Pending || 0, color: '#d9a95b' },
    { name: 'Upcoming', value: stateCounts.Upcoming || 0, color: '#7fb8d6' },
    { name: 'Traveling', value: stateCounts.Traveling || 0, color: '#173567' },
    { name: 'Completed', value: stateCounts.Completed || 0, color: '#9ad4cf' },
    { name: 'Cancelled', value: stateCounts.Cancelled || 0, color: '#e8a0a8' },
  ];
  const donutTotal = donut.reduce((a, b) => a + b.value, 0);

  const enquiries = +s.totalQueries || 0;
  const quotes = +s.quotations || 0;
  const confirmed = +s.confirmedBookings || 0;
  const funnel = [
    { label: 'Enquiries', value: enquiries, color: '#173567' },
    { label: 'Quotation sent', value: d.funnel?.quoted || 0, color: '#4fb3a5', test: (r) => r.quoted },
    { label: 'Booking confirmed', value: d.funnel?.converted || 0, color: TEAL, test: (r) => r.converted },
  ];
  const conv = enquiries ? Math.round(((d.funnel?.converted || 0) / enquiries) * 100) : 0;

  const mix = d.revenueBreakdown || [];
  const mixTotal = mix.reduce((a, b) => a + (+b.value || 0), 0);
  const sources = d.leadSources || [];
  const srcTotal = sources.reduce((a, b) => a + (+b.value || 0), 0);

  const boards = {
    agents: { label: 'Agents', rows: d.topAgents || [] },
    hotels: { label: 'Hotels', rows: d.topHotels || [] },
    suppliers: { label: 'Suppliers', rows: d.topSuppliers || [] },
    sightseeing: { label: 'Sightseeing', rows: d.topSightseeing || [] },
    b2c: { label: 'B2C', rows: d.topB2C || [] },
  };
  const boardRows = boards[board].rows.slice(0, 5);
  const boardMax = Math.max(1, ...boardRows.map((r) => +r.revenue || 0));

  const metricCfg = {
    revenue: { label: 'Revenue', key: 'revenue', color: TEAL, fmt },
    bookings: { label: 'Bookings', key: 'bookings', color: '#173567', fmt: (v) => v },
    queries: { label: 'Enquiries', key: 'queries', color: '#64748b', fmt: (v) => v },
  }[metric];

  const first = String(user?.name || 'there').split(' ')[0];
  const hour = Number(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hour12: false, timeZone: 'Asia/Bangkok' }).format(new Date()));
  const greet = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const fullDate = new Intl.DateTimeFormat('en-US', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }).format(new Date());

  const loading = !data && !error;
  const perTraveller = (+s.revenue || 0) / Math.max(1, +s.totalPax || 0);
  const avgBooking = (+s.revenue || 0) / Math.max(1, confirmed);

  return (
    <div className="dz min-h-full w-full max-w-full overflow-x-clip bg-gradient-to-b from-[#eaf3f8] to-[#f6f8fc] pb-5">
      <style>{`
        @keyframes dz-rise { from { opacity: 0; transform: translateY(12px) } to { opacity: 1; transform: none } }
        @keyframes dz-grow { from { width: 0 } }
        @keyframes dz-fly { 0% { transform: translateX(-6%); opacity: 0 } 10% { opacity: .8 } 90% { opacity: .8 } 100% { transform: translateX(104%); opacity: 0 } }
        @keyframes dz-kb { from { transform: scale(1.02) } to { transform: scale(1.1) } }
        .dz-rise { opacity: 0; animation: dz-rise .5s cubic-bezier(.2,.7,.2,1) forwards }
        #main-scroll .dz-hero h1 { color: #fff !important; font-size: 21px !important }
        #main-scroll .dz-hero h1 + p { color: rgba(255,255,255,.88) !important }
        #main-scroll .dz-hero h1 + p b { color: #fff }
        .dz-bar { animation: dz-grow .9s cubic-bezier(.2,.7,.2,1) both }
        .dz-scroll::-webkit-scrollbar { height: 5px; width: 5px } .dz-scroll::-webkit-scrollbar-thumb { background: #d3dce8; border-radius: 6px }
        @media (prefers-reduced-motion: reduce) { .dz *, .dz { animation: none !important } .dz-rise { opacity: 1 } }
      `}</style>

      {/* ═════════ HEADER ═════════ */}
      <div className="px-3 pt-3 sm:px-4">
        <div className="dz-hero flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl bg-cover bg-center px-4 py-4 shadow-[0_16px_32px_-20px_rgba(19,35,79,.7)]" style={{ backgroundImage: `linear-gradient(100deg, rgba(15,28,66,.96) 0%, rgba(19,35,79,.88) 40%, rgba(14,138,133,.72) 100%), url(${heroImg})` }}>
          <div className="mr-auto flex min-w-0 items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/15 text-white ring-1 ring-white/25"><BarChart3 className="h-[18px] w-[18px]" /></span>
            <div className="min-w-0">
              <h1 className="truncate">{greet}, {first}</h1>
              <p className="truncate">
                {fullDate} · {arrivalsToday + departuresToday > 0
                  ? <><b>{arrivalsToday}</b> arrival{arrivalsToday === 1 ? '' : 's'} · <b>{departuresToday}</b> departure{departuresToday === 1 ? '' : 's'} today</>
                  : 'no arrivals or departures today'}
              </p>
            </div>
          </div>

          <div className="hidden flex-wrap items-center gap-1.5 lg:flex">
            {[
              { l: 'Enquiry', i: MessageSquarePlus, p: '/app/queries/new', primary: true },
              { l: 'Quotation', i: FilePlus2, p: '/app/quotations/new' },
              { l: 'Bookings', i: CalendarDays, p: '/app/bookings' },
              { l: 'Payments', i: Receipt, p: '/app/accounts/invoices-payments' },
              { l: 'Reports', i: BarChart3, p: '/app/reports' },
            ].map((a) => (
              <button
                key={a.l}
                type="button"
                onClick={() => navigate(a.p)}
                className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[12px] font-bold transition ${a.primary ? 'bg-gradient-to-r from-[#f9a83c] to-[#ef6c0c] text-white shadow-lg hover:brightness-110' : 'border border-white/25 bg-white/10 text-white hover:bg-white/20'}`}
              >
                <a.i className="h-3.5 w-3.5" /> {a.l}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2.5">
            <div className="flex items-center rounded-lg border border-slate-200 bg-white p-0.5">
              <button type="button" onClick={() => shift(-1)} className="grid h-7 w-7 place-items-center rounded-md text-slate-500 hover:bg-slate-100" aria-label="Previous month"><ChevronLeft className="h-4 w-4" /></button>
              <span className="min-w-[78px] text-center text-[12.5px] font-bold text-[#13234f]">{monthTitle(month)}</span>
              <button type="button" onClick={() => shift(1)} className="grid h-7 w-7 place-items-center rounded-md text-slate-500 hover:bg-slate-100" aria-label="Next month"><ChevronRight className="h-4 w-4" /></button>
            </div>
            <select
              value={month.slice(0, 4)}
              onChange={(e) => setMonth(`${e.target.value}-${month.slice(5, 7)}`)}
              className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-[12.5px] font-bold text-[#13234f] outline-none"
            >
              {years.map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
            <div className="rounded-lg bg-[#e6f6f4] px-3 py-1 text-right leading-tight ring-1 ring-[#c5ebe7]">
              <button type="button" onClick={() => openBookings('Revenue: confirmed bookings', isConfirmedRow)} className="block text-right" title={money ? fullMoney(s.revenue, code) : 'Restricted'}>
                <span className="block text-[9.5px] font-bold uppercase tracking-wider text-[#0b6f6b]/70">Revenue · {code}</span>
                <span className="block text-[17px] font-extrabold text-[#0b6f6b]">{money ? <Count value={s.revenue} money={code} /> : 'Restricted'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-3 px-3 pt-3 sm:px-4">
        {/* ═════════ FILTERS · EXPORT ═════════ */}
        <div className="flex flex-wrap items-end gap-2 rounded-2xl border border-slate-200/70 bg-white/80 px-3 py-2">
          {[['from', 'From'], ['to', 'To']].map(([key, label]) => (
            <label key={key} className="text-[10px] font-bold uppercase tracking-wide text-slate-400">{label}
              <input type="date" value={filters[key]} onChange={(e) => setFilters((f) => ({ ...f, [key]: e.target.value }))} className="mt-0.5 block h-8 rounded-lg border border-slate-200 px-2 text-[12px] font-semibold text-[#13234f]" />
            </label>
          ))}
          {[
            ['country', 'Country', options.countries.map((c) => [c, c])],
            ['agent', 'Agent', options.agents.map((a) => [a.id, a.name])],
            ['status', 'Booking status', options.statuses.map((c) => [c, c])],
          ].map(([key, label, list]) => (
            <label key={key} className="text-[10px] font-bold uppercase tracking-wide text-slate-400">{label}
              <select value={filters[key]} onChange={(e) => setFilters((f) => ({ ...f, [key]: e.target.value }))} className="mt-0.5 block h-8 max-w-[170px] rounded-lg border border-slate-200 bg-white px-2 text-[12px] font-semibold text-[#13234f]">
                <option value="">All</option>
                {list.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
              </select>
            </label>
          ))}
          <label className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Currency
            <select value={code} onChange={(e) => setCurrency(e.target.value)} className="mt-0.5 block h-8 rounded-lg border border-slate-200 bg-white px-2 text-[12px] font-semibold text-[#13234f]">
              {options.currencies.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
          {filtered && <button type="button" onClick={() => setFilters(NO_FILTERS)} className="h-8 rounded-lg px-2 text-[12px] font-bold text-rose-600 hover:bg-rose-50">Clear filters</button>}
          <div className="ml-auto"><ExportButtons filename="dashboard" title="TripNest dashboard" subtitle={`${d.period?.from} to ${d.period?.to}${money ? ` · ${code}` : ''}`} sections={exportSections} disabled={!data} /></div>
        </div>
        {d.unconvertedRecords?.length > 0 && <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[12.5px] font-medium text-amber-800">No exchange rate to {code} for: {d.unconvertedRecords.join(', ')}. Their amounts are not included.</div>}
        {error && <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[12.5px] font-medium text-rose-700">{error}</div>}

        {/* ═════════ KPI STRIP ═════════ */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
          <Kpi delay={0} icon={Users} label="Enquiries" value={enquiries} tone="navy" delta={prev ? pctDelta(cur.queries || 0, prev.queries || 0) : null} onClick={() => openQueries('Enquiries')} />
          <Kpi delay={40} icon={FileText} label="Quotations" value={quotes} tone="violet" onClick={() => openQuotations('Quotations')} />
          <Kpi delay={80} icon={CheckCircle2} label="Confirmed" value={confirmed} tone="teal" delta={prev ? pctDelta(cur.bookings || 0, prev.bookings || 0) : null} onClick={() => openBookings('Confirmed bookings', isConfirmedRow)} />
          <Kpi delay={100} icon={CalendarDays} label="Pending" value={+s.pendingBookings || 0} tone="amber" onClick={() => openBookings('Bookings awaiting confirmation', (r) => r.status === 'Pending')} />
          <Kpi delay={120} icon={XCircle} label="Lost enquiries" value={+s.lostQueries || 0} tone="rose" onClick={() => openQueries('Lost enquiries', (r) => r.status.toLowerCase() === 'lost')} />
          <Kpi delay={160} icon={Briefcase} label="All bookings" value={+s.totalBookings || 0} tone="amber" onClick={() => openBookings('All bookings')} />
          <Kpi delay={180} icon={BarChart3} label="Conversion" value={conv} suffix="%" tone="navy" onClick={() => openQueries('Converted enquiries', (r) => r.converted)} />
          <Kpi delay={200} icon={Users} label="Travellers" value={+s.totalPax || 0} tone="sky" onClick={() => openBookings('Travellers on confirmed bookings', isConfirmedRow)} />
          <Kpi delay={220} icon={PlaneLanding} label="Arrivals today" value={arrivalsToday} tone="teal" onClick={() => openBookings('Arriving today', () => true, s.todayArrivals?.records || [])} />
          <Kpi delay={240} icon={PlaneTakeoff} label="Departures today" value={departuresToday} tone="violet" onClick={() => openBookings('Departing today', () => true, s.todayDepartures?.records || [])} />
        </div>

        {/* ═════════ ROW 1 · TREND · CALENDAR · DAY AGENDA ═════════ */}
        <div className="grid gap-3 xl:grid-cols-12">
          <Card delay={60} className="xl:col-span-5 xl:h-[350px]">
            <CardHead
              title="Performance trend"
              onOpen={() => (metric === 'queries' ? openQueries('Enquiries in period') : openBookings('Confirmed bookings in period', isConfirmedRow))}
              sub={`Monthly · ${month.slice(0, 4)}`}
              right={(
                <div className="flex rounded-lg bg-slate-100 p-0.5">
                  {[['revenue', 'Revenue'], ['bookings', 'Bookings'], ['queries', 'Enquiries']].map(([k, l]) => (
                    <button key={k} type="button" onClick={() => setMetric(k)} className={`rounded-md px-2.5 py-1 text-[11px] font-bold transition ${metric === k ? 'bg-white text-[#13234f] shadow-sm' : 'text-slate-500 hover:text-[#13234f]'}`}>{l}</button>
                  ))}
                </div>
              )}
            />
            <div className="h-[230px] px-2 pb-2 pt-1 xl:h-auto xl:min-h-0 xl:flex-1">
              {loading ? <div className="crm-shimmer m-2 h-[90%] rounded-xl" /> : (
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={monthly} margin={{ top: 10, right: 10, left: 0, bottom: 0 }} style={{ cursor: 'pointer' }} onClick={(e) => {
                    const point = monthly.find((m) => m.month === e?.activeLabel);
                    if (!point) return;
                    if (metric === 'queries') openQueries(`Enquiries · ${point.month}`, (r) => r.date.startsWith(point.key));
                    else openBookings(`Bookings · ${point.month}`, (r) => isConfirmedRow(r) && r.bookedOn.startsWith(point.key));
                  }}>
                    <defs>
                      <linearGradient id="dzArea" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={metricCfg.color} stopOpacity={0.35} />
                        <stop offset="100%" stopColor={metricCfg.color} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 6" vertical={false} stroke="#e6ecf3" />
                    <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 600 }} />
                    <YAxis tickLine={false} axisLine={false} width={50} tick={{ fontSize: 10, fill: '#94a3b8' }} tickFormatter={(v) => (metric === 'revenue' ? fmt(v).replace(symbolOf(code), '') : v)} />
                    <Tooltip
                      cursor={{ stroke: metricCfg.color, strokeOpacity: 0.25 }}
                      contentStyle={{ borderRadius: 10, border: '1px solid #e2e8f0', boxShadow: '0 10px 24px -12px rgba(19,35,79,.35)', fontSize: 12 }}
                      formatter={(v) => [metricCfg.fmt(v), metricCfg.label]}
                    />
                    <Bar dataKey={metricCfg.key} tooltipType="none" barSize={14} radius={[5, 5, 0, 0]} fill={metricCfg.color} fillOpacity={0.25} animationDuration={800} />
                    <Area type="monotone" dataKey={metricCfg.key} stroke={metricCfg.color} strokeWidth={2.5} fill="url(#dzArea)" dot={{ r: 3, strokeWidth: 2, fill: '#fff' }} activeDot={{ r: 5 }} animationDuration={1000} />
                  </ComposedChart>
                </ResponsiveContainer>
              )}
            </div>
          </Card>

          {/* month calendar */}
          <Card delay={100} className="xl:col-span-4 xl:h-[350px]">
            <CardHead
              title={monthTitle(month)}
              sub={`${events.length} movement${events.length === 1 ? '' : 's'} this month`}
              right={(
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => { setMonth(today.slice(0, 7)); setDay(today); }} className="rounded-md bg-[#e6f6f4] px-2 py-1 text-[10.5px] font-bold text-[#0b6f6b] hover:bg-[#d5f0ec]">Today</button>
                </div>
              )}
            />
            <div className="flex flex-wrap items-center justify-center gap-x-3 px-3 pt-1.5">
              {Object.entries(EV_META).map(([k, m]) => (
                <span key={k} className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-500"><i className="h-2 w-2 rounded-full" style={{ background: EV_COLOR[k] }} />{m.label}</span>
              ))}
            </div>
            <div className="mt-2 grid shrink-0 grid-cols-7 gap-1 px-3">
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((w, i) => (
                <div key={w} className={`text-center text-[9.5px] font-bold uppercase tracking-wider ${i > 4 ? 'text-rose-300' : 'text-slate-400'}`}>{w}</div>
              ))}
            </div>
            <div className="mt-1 grid min-h-[230px] flex-1 grid-cols-7 gap-1 px-3 pb-3" style={{ gridTemplateRows: `repeat(${cells.length / 7}, minmax(0, 1fr))` }}>
              {cells.map((n, i) => {
                if (!n) return <div key={`b${i}`} className="rounded-lg bg-slate-50/50" />;
                const iso = `${month}-${String(n).padStart(2, '0')}`;
                const evs = eventsByDay[iso] || [];
                const counts = {};
                evs.forEach((e) => { counts[e.type] = (counts[e.type] || 0) + 1; });
                const sel = iso === day;
                const isToday = iso === today;
                return (
                  <button
                    key={iso}
                    type="button"
                    onClick={() => setDay(iso)}
                    style={!sel && evs.length ? { background: `rgba(14,138,133,${Math.min(0.03 + evs.length * 0.02, 0.1)})` } : undefined}
                    className={`relative flex min-w-0 flex-col justify-between rounded-lg border px-1.5 py-1 text-left transition ${sel ? 'border-[#0e8a85] bg-[#e6f6f4] text-[#0b6f6b]' : 'border-slate-100 bg-white text-slate-600 hover:border-[#0e8a85]/50'} ${isToday ? 'ring-1 ring-[#0e8a85]' : ''}`}
                  >
                    <span className="flex items-center justify-between">
                      <span className={`text-[12px] font-extrabold leading-none ${i % 7 > 4 ? 'text-rose-400' : 'text-[#13234f]'}`}>{n}</span>
                      {evs.length > 0 && <span className={`rounded px-1 text-[9px] font-extrabold leading-[14px] bg-white text-[#0e8a85] ring-1 ring-[#0e8a85]/20`}>{evs.length}</span>}
                    </span>
                    <span className="flex flex-wrap gap-x-1.5 gap-y-0">
                      {Object.entries(counts).map(([t, c]) => (
                        <span key={t} className="inline-flex items-center gap-[2px] text-[9px] font-bold">
                          <i className="h-1.5 w-1.5 rounded-full" style={{ background: EV_COLOR[t] }} />{c}
                        </span>
                      ))}
                    </span>
                  </button>
                );
              })}
            </div>
          </Card>

          {/* selected day agenda */}
          <Card delay={140} className="xl:col-span-3 xl:h-[350px]">
            <CardHead title={dayLabel} sub={`${dayEvents.length} item${dayEvents.length === 1 ? '' : 's'} scheduled`} right={<SeeAll onClick={() => navigate('/app/bookings')} label="Bookings" />} />
            <div className="dz-scroll mt-2 max-h-[260px] flex-1 space-y-1.5 overflow-y-auto px-3 pb-3 xl:max-h-none xl:min-h-0">
              {dayEvents.length ? dayEvents.map((e) => {
                const m = EV_META[e.type] || EV_META.arrival;
                return (
                  <button key={e.id} type="button" onClick={() => e.bookingId && navigate(`/app/bookings/${e.bookingId}`)} className="group flex w-full items-center gap-2.5 rounded-xl border border-slate-100 bg-slate-50/70 p-2 text-left transition hover:border-[#0e8a85]/30 hover:bg-white hover:shadow-sm">
                    <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${m.tone}`}><m.icon className="h-4 w-4" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[12.5px] font-bold text-[#13234f]">{e.title}</span>
                      <span className="block truncate text-[11px] text-slate-400">{m.label}{e.detail ? ` · ${e.detail}` : e.client ? ` · ${e.client}` : ''}{e.pax ? ` · ${e.pax} pax` : ''}</span>
                    </span>
                    {e.time && <span className="shrink-0 text-[11px] font-bold text-slate-500">{e.time}</span>}
                  </button>
                );
              }) : (
                <div className="grid h-full min-h-[120px] place-items-center text-center">
                  <div>
                    <span className="mx-auto grid h-10 w-10 place-items-center rounded-full bg-slate-100 text-slate-400"><CalendarDays className="h-5 w-5" /></span>
                    <p className="mt-2 text-[12px] font-medium text-slate-400">Nothing scheduled for this day.</p>
                  </div>
                </div>
              )}
            </div>
          </Card>
        </div>

        {/* ═════════ ROW 2 · FUNNEL · STATUS · LEADERBOARD · ENQUIRIES ═════════ */}
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-12">
          <Card delay={80} className="xl:col-span-3 xl:h-[268px]">
            <CardHead title="Sales funnel" sub={d.funnel?.directBookings ? `+ ${d.funnel.directBookings} booking(s) without enquiry` : 'Enquiry to booking'} onOpen={() => openQueries('Enquiries')} right={<span className="rounded-full bg-[#e6f6f4] px-2.5 py-0.5 text-[11px] font-bold text-[#0b6f6b]">{conv}% win</span>} />
            <div className="flex flex-1 flex-col justify-between px-4 pb-3 pt-2">
              <div className="space-y-2">
                {funnel.map((f, i) => {
                  const w = enquiries ? Math.max(6, Math.round((f.value / enquiries) * 100)) : 6;
                  return (
                    <button type="button" key={f.label} className="block w-full text-left" onClick={() => openQueries(f.label, f.test)}>
                      <div className="mb-0.5 flex items-baseline justify-between text-[11.5px]">
                        <span className="font-semibold text-slate-500">{f.label}</span>
                        <b className="text-[#13234f]">{f.value}</b>
                      </div>
                      <div className="h-[18px] overflow-hidden rounded-md bg-slate-100">
                        <div className="dz-bar flex h-full items-center justify-end rounded-md pr-1.5 text-[9.5px] font-bold text-white" style={{ width: `${w}%`, background: f.color, animationDelay: `${i * 120}ms` }}>
                          {enquiries ? `${Math.round((f.value / enquiries) * 100)}%` : ''}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-xl bg-slate-50 px-2.5 py-1.5">
                  <div className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400">Avg. booking</div>
                  <div className="text-[15px] font-extrabold text-[#13234f]">{money ? fmt(avgBooking) : '—'}</div>
                </div>
                <div className="rounded-xl bg-slate-50 px-2.5 py-1.5">
                  <div className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400">Per traveller</div>
                  <div className="text-[15px] font-extrabold text-[#13234f]">{money ? fmt(perTraveller) : '—'}</div>
                </div>
              </div>
            </div>
          </Card>

          <Card delay={120} className="xl:col-span-3 xl:h-[268px]">
            <CardHead title="Booking status" sub="Click a status" onOpen={() => openBookings('All bookings')} />
            <div className="flex flex-1 items-center gap-3 px-4 pb-3">
              <div className="relative h-[118px] w-[118px] shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={donutTotal ? donut : [{ name: 'None', value: 1, color: '#e2e8f0' }]} dataKey="value" innerRadius={38} outerRadius={54} paddingAngle={donutTotal ? 3 : 0} cornerRadius={5} stroke="none" startAngle={90} endAngle={-270} animationDuration={800} onClick={(slice) => slice?.name && openBookings(`${slice.name} bookings`, (r) => r.status === slice.name)} style={{ cursor: 'pointer' }}>
                      {(donutTotal ? donut : [{ color: '#e2e8f0' }]).map((e, i) => <Cell key={i} fill={e.color} />)}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
                  <div><div className="text-[20px] font-extrabold leading-none text-[#13234f]">{donutTotal}</div><div className="mt-0.5 text-[9px] font-bold uppercase tracking-wider text-slate-400">Total</div></div>
                </div>
              </div>
              <ul className="min-w-0 flex-1 space-y-1.5">
                {donut.map((x) => (
                  <li key={x.name}>
                    <button type="button" className="flex w-full items-center gap-2 text-left text-[12px] hover:underline" onClick={() => openBookings(`${x.name} bookings`, (r) => r.status === x.name)}>
                      <span className="h-2 w-2 rounded-full" style={{ background: x.color }} />
                      <span className="flex-1 truncate font-semibold text-slate-500">{x.name}</span>
                      <b className="text-[#13234f]">{x.value}</b>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </Card>

          <Card delay={160} className="xl:col-span-3 xl:h-[268px]">
            <CardHead title="Leaderboard" sub="Top 5 by revenue" onOpen={() => document.getElementById('agent-performance')?.scrollIntoView({ behavior: 'smooth' })} right={<Trophy className="h-4 w-4 text-slate-300" />} />
            <div className="dz-scroll mt-2 flex shrink-0 gap-1 overflow-x-auto px-4">
              {Object.entries(boards).map(([k, b]) => (
                <button key={k} type="button" onClick={() => setBoard(k)} className={`shrink-0 rounded-full px-2.5 py-1 text-[10.5px] font-bold transition ${board === k ? 'bg-[#e6f6f4] text-[#0b6f6b] ring-1 ring-[#bfe6e2]' : 'bg-slate-100 text-slate-500 hover:text-[#13234f]'}`}>{b.label}</button>
              ))}
            </div>
            <ol key={board} className="flex-1 space-y-1.5 overflow-hidden px-4 pb-3 pt-2.5">
              {boardRows.length ? boardRows.map((r, i) => (
                <li key={r.name}><button type="button" onClick={() => openBoard(r)} className="flex w-full items-center gap-2 text-left">
                  <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-md text-[10px] font-extrabold ${i === 0 ? 'bg-[#e6f6f4] text-[#0b6f6b]' : 'bg-slate-100 text-slate-500'}`}>{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2"><span className="truncate text-[12px] font-bold text-[#13234f]">{r.name}</span><b className="text-[11.5px] text-[#13234f]">{money ? fmt(r.revenue) : `${r.bookings} bkg`}</b></div>
                    <div className="mt-0.5 h-1 rounded-full bg-slate-100"><div className="dz-bar h-full rounded-full" style={{ width: `${((+r.revenue || 0) / boardMax) * 100}%`, background: TEAL, animationDelay: `${i * 80}ms` }} /></div>
                  </div>
                </button></li>
              )) : <Empty text="No data for this period." />}
            </ol>
          </Card>

          <Card delay={200} className="xl:col-span-3 xl:h-[268px]">
            <CardHead title="Latest enquiries" sub="Newest first" right={<SeeAll onClick={() => navigate('/app/queries')} />} />
            <ul className="mt-1 flex-1 overflow-hidden px-2 pb-2">
              {(d.recentEnquiries || []).length ? d.recentEnquiries.slice(0, 5).map((q, i) => {
                const st = { New: 'bg-emerald-50 text-emerald-600', Working: 'bg-sky-50 text-sky-600', Quoted: 'bg-violet-50 text-violet-600', Confirmed: 'bg-emerald-50 text-emerald-600', Lost: 'bg-rose-50 text-rose-600' }[q.status] || 'bg-slate-100 text-slate-500';
                return (
                  <li key={q.id || i}>
                    <button type="button" onClick={() => navigate(`/app/queries/${q.id}`)} className="flex w-full items-center gap-2.5 rounded-xl px-2 py-1.5 text-left transition hover:bg-slate-50">
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#e6f6f4] text-[10.5px] font-bold text-[#0b6f6b]">{String(q.guest || '?').slice(0, 2).toUpperCase()}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[12px] font-bold text-[#13234f]">{q.guest}</span>
                        <span className="block truncate text-[10.5px] text-slate-400">{[q.destination, q.date].filter(Boolean).join(' · ')}</span>
                      </span>
                      <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${st}`}>{q.status}</span>
                    </button>
                  </li>
                );
              }) : <Empty text="No enquiries yet." />}
            </ul>
          </Card>
        </div>

        {/* ═════════ ROW 3 · MIX · SOURCES · DESTINATIONS ═════════ */}
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-12">
          <Card delay={60} className="xl:col-span-3">
            <CardHead title="Revenue mix" sub="Click a type" onOpen={() => openBookings('Confirmed bookings', isConfirmedRow)} />
            <div className="px-4 pb-3 pt-2.5">
              {mixTotal ? (
                <>
                  <div className="flex h-2.5 overflow-hidden rounded-full bg-slate-100">
                    {mix.map((m, i) => <div key={m.name} className="dz-bar h-full" style={{ width: `${((+m.value || 0) / mixTotal) * 100}%`, background: SOFT[i % SOFT.length], animationDelay: `${i * 100}ms`, cursor: 'pointer' }} title={m.name} onClick={() => openBookings(`Revenue mix · ${m.name}`, byIds(m.bookingIds))} />)}
                  </div>
                  <ul className="mt-2.5 space-y-1.5">
                    {mix.map((m) => (
                      <li key={m.name} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && openBookings(`Revenue mix · ${m.name}`, byIds(m.bookingIds))} onClick={() => openBookings(`Revenue mix · ${m.name}`, byIds(m.bookingIds))} className="flex cursor-pointer items-center gap-2 text-[12px] hover:underline">
                        <span className="h-2 w-2 rounded-full" style={{ background: SOFT[mix.indexOf(m) % SOFT.length] }} />
                        <span className="flex-1 truncate font-semibold text-slate-500">{m.name}</span>
                        <span className="text-slate-400">{Math.round(((+m.value || 0) / mixTotal) * 100)}%</span>
                        <b className="w-[56px] text-right text-[#13234f]">{fmt(m.value)}</b>
                      </li>
                    ))}
                  </ul>
                </>
              ) : <Empty text={money ? 'No revenue yet.' : 'Financial figures are restricted for your role.'} />}
            </div>
          </Card>

          <Card delay={100} className="xl:col-span-3">
            <CardHead title="Lead sources" sub="Click a source" onOpen={() => openQueries('Enquiries')} />
            <div className="space-y-2 px-4 pb-3 pt-2.5">
              {srcTotal ? sources.slice(0, 5).map((x, i) => {
                const p = Math.round(((+x.value || 0) / srcTotal) * 100);
                return (
                  <div key={x.name} role="button" tabIndex={0} className="cursor-pointer" onClick={() => openQueries(`Lead source · ${x.name}`, (r) => r.source === x.name)} onKeyDown={(e) => e.key === 'Enter' && openQueries(`Lead source · ${x.name}`, (r) => r.source === x.name)}>
                    <div className="mb-0.5 flex justify-between text-[11.5px]"><span className="font-semibold text-slate-500">{x.name}</span><b className="text-[#13234f]">{x.value} <span className="font-medium text-slate-400">· {p}%</span></b></div>
                    <div className="h-1.5 rounded-full bg-slate-100"><div className="dz-bar h-full rounded-full" style={{ width: `${p}%`, background: SOFT[i % SOFT.length], animationDelay: `${i * 80}ms` }} /></div>
                  </div>
                );
              }) : <Empty text="No enquiries yet." />}
            </div>
          </Card>

          <Card delay={140} className="md:col-span-2 xl:col-span-6">
            <CardHead title="Popular destinations" sub="Share of confirmed bookings" onOpen={() => openBookings('Confirmed bookings', isConfirmedRow)} right={<MapPin className="h-4 w-4 text-slate-300" />} />
            <div className="grid gap-x-6 gap-y-2.5 px-4 pb-3 pt-3 sm:grid-cols-2">
              {(d.topDestinations || []).length ? d.topDestinations.slice(0, 6).map((t, i) => (
                <div key={t.name} role="button" tabIndex={0} className="cursor-pointer" onClick={() => openBoard(t)} onKeyDown={(e) => e.key === 'Enter' && openBoard(t)}>
                  <div className="mb-0.5 flex items-baseline justify-between text-[12px]">
                    <span className="truncate font-semibold text-slate-600">{t.name}</span>
                    <span className="shrink-0 text-slate-400"><b className="text-[#13234f]">{t.bookings}</b> booking{t.bookings === 1 ? '' : 's'} · {t.pct}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-100"><div className="dz-bar h-full rounded-full bg-[#0e8a85]" style={{ width: `${t.pct}%`, animationDelay: `${i * 80}ms` }} /></div>
                </div>
              )) : <div className="col-span-full"><Empty text="No destination data yet." /></div>}
            </div>
          </Card>
        </div>

        {/* ═════════ AGENT PERFORMANCE ═════════ */}
        <div id="agent-performance">
          <Card>
            <CardHead title="Agent performance" sub="Confirmed bookings in the selected period · click a row" />
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] text-left text-[12px]">
                <thead className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-500">
                  <tr>{['Agent', 'Bookings', ...(money ? ['Revenue', 'Commission'] : []), 'Enquiries', 'Conversion'].map((h) => <th key={h} className="px-4 py-2 font-bold">{h}</th>)}</tr>
                </thead>
                <tbody>
                  {(d.topAgents || []).map((a) => (
                    <tr key={a.key} onClick={() => openBoard(a)} className="cursor-pointer border-t border-slate-100 hover:bg-slate-50">
                      <td className="px-4 py-2 font-bold text-[#13234f]">{a.name}</td>
                      <td className="px-4 py-2">{a.bookings}</td>
                      {money && <td className="px-4 py-2">{fullMoney(a.revenue, code)}</td>}
                      {money && <td className="px-4 py-2">{a.commission === null ? <span className="text-slate-400">Rate not set</span> : `${fullMoney(a.commission, code)} (${a.commissionPercent}%)`}</td>}
                      <td className="px-4 py-2">{a.enquiries}</td>
                      <td className="px-4 py-2">{a.conversion === null ? '—' : `${a.conversion}%`}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!(d.topAgents || []).length && <Empty text="No agent activity for these filters." />}
            </div>
          </Card>
        </div>
      </div>
      {drill && <DrillDown drill={drill} code={code} money={money} onClose={() => setDrill(null)} navigate={navigate} />}
    </div>
  );
}
