import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlarmClock, ArrowDown, ArrowLeft, ArrowUp, CheckCircle2, FileText, Megaphone, MessageSquare, Target, UserRound, UsersRound, Wallet, XCircle } from 'lucide-react';
import PageLoader from '../../components/ui/PageLoader';
import PageHero, { heroButton, StatCard } from '../../components/ui/PageHero';
import DateInput from '../../components/ui/DateInput';
import { apiClient } from '../../lib/api';
import ExportButtons from '../../components/ui/ExportButtons';

const money = (value) => (value === null || value === undefined ? '-' : `฿${Math.round(Number(value)).toLocaleString('en-US')}`);
const HEAD = ['Name', 'Enquiries', 'Quoted', 'Confirmed', 'Lost', 'Open', 'Overdue', 'Hot open', 'Conversion %', 'Avg first response (h)', 'Booked revenue (THB)'];
const row = (r) => [r.name, r.enquiries, r.quoted, r.confirmed, r.lost, r.open, r.overdue, r.hot, r.conversion, r.responseHours ?? '-', r.revenue ?? '-'];

const card = 'overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-[0_10px_28px_-20px_rgba(19,35,79,.4)]';
const Meter = ({ value, color = '#0e8a85' }) => <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-slate-100"><span className="block h-full rounded-full" style={{ width: `${Math.min(100, Math.max(0, value))}%`, background: color }} /></span>;
const TableHeading = ({ icon: Icon, title, note, children }) => <div className="flex items-center gap-2.5 px-4 py-3"><span className="grid h-8 w-8 place-items-center rounded-lg bg-[#e6f4f3] text-[#0e8a85]"><Icon className="h-4 w-4" /></span><div className="mr-auto leading-tight"><h2 className="text-[14px] font-extrabold text-[#13234f]">{title}</h2><p className="text-[11.5px] text-slate-500">{note}</p></div>{children}</div>;
const initials = (name) => String(name || '?').split(/\s+/).slice(0, 2).map((word) => word[0]).join('').toUpperCase();
// Zeros stay quiet so the figures that need attention stand out.
const Count = ({ value, tone }) => (!value ? <span className="text-slate-300">0</span> : tone ? <span className="inline-block min-w-[26px] rounded-md px-1.5 py-0.5 text-center font-bold" style={{ background: `${tone}14`, color: tone }}>{value}</span> : <span className="font-semibold text-slate-700">{value}</span>);
const response = (hours) => (hours === null || hours === undefined ? 'Not recorded' : hours < 1 ? 'Under 1 hour' : `${hours} h`);
const COLUMNS = [['Name', 'name'], ['Enquiries', 'enquiries'], ['Quoted', 'quoted'], ['Confirmed', 'confirmed'], ['Lost', 'lost'], ['Open', 'open'], ['Hot', 'hot'], ['Overdue', 'overdue'], ['Conversion', 'conversion'], ['First response', 'responseHours'], ['Booked revenue', 'revenue']];

function PerformanceTable({ title, note, icon, rows, showMoney }) {
  const [sort, setSort] = useState(['enquiries', -1]);
  const columns = COLUMNS.filter(([, key]) => showMoney || key !== 'revenue');
  const sorted = [...rows].sort((a, b) => { const [key, way] = sort; const x = a[key]; const y = b[key]; return (typeof x === 'string' ? x.localeCompare(y) : Number(x ?? -1) - Number(y ?? -1)) * way; });
  const best = Math.max(1, ...rows.map((r) => Number(r.revenue || 0)));
  const sum = (key) => rows.reduce((total, r) => total + Number(r[key] || 0), 0);
  const enquiries = sum('enquiries');
  const align = (key) => (key === 'name' || key === 'conversion' ? 'text-left' : 'text-right');
  return (
    <section className={card}>
      <TableHeading icon={icon} title={title} note={note}><span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11.5px] font-bold text-slate-500">{rows.length}</span></TableHeading>
      <div className="overflow-x-auto">
        <table data-sortable="false" className="w-full min-w-[1080px] table-fixed text-[13px]">
          <colgroup>{columns.map(([, key]) => <col key={key} style={{ width: { name: '20%', conversion: '14%', responseHours: '11%', revenue: '14%' }[key] }} />)}</colgroup>
          <thead className="border-y border-slate-200 bg-[#eef3f9]"><tr>{columns.map(([label, key]) => <th key={key} aria-sort={sort[0] === key ? (sort[1] > 0 ? 'ascending' : 'descending') : undefined} className={`!px-3 !py-2.5 ${align(key) === 'text-right' ? '!text-right' : 'text-left'}`}><button type="button" onClick={() => setSort(sort[0] === key ? [key, -sort[1]] : [key, key === 'name' ? 1 : -1])} className="inline-flex items-center gap-1 hover:text-[#0e8a85]">{label}{sort[0] === key && (sort[1] > 0 ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />)}</button></th>)}</tr></thead>
          <tbody>
            {sorted.map((r) => <tr key={r.name} className="border-t border-slate-100 hover:bg-[#f7fbfc]">{columns.map(([, key]) => <td key={key} className={`!px-3 !py-2.5 tabular-nums ${align(key)}`}>
              {key === 'name' && <span className="flex items-center gap-2.5"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#13234f] text-[11px] font-extrabold text-white">{initials(r.name)}</span><b className="font-bold text-[#13234f]">{r.name}</b></span>}
              {['enquiries', 'quoted', 'open'].includes(key) && <Count value={r[key]} />}
              {key === 'confirmed' && <Count value={r[key]} tone="#128a4c" />}
              {['lost', 'overdue'].includes(key) && <Count value={r[key]} tone="#d63f5c" />}
              {key === 'hot' && <Count value={r[key]} tone="#c2600a" />}
              {key === 'conversion' && <span className="block w-32"><b className="text-[#13234f]">{r.conversion}%</b><Meter value={r.conversion} /></span>}
              {key === 'responseHours' && <span className={r.responseHours === null || r.responseHours === undefined ? 'text-slate-400' : 'font-semibold text-slate-700'}>{response(r.responseHours)}</span>}
              {key === 'revenue' && <span className="ml-auto block w-36"><b className="text-[#13234f]">{money(r.revenue || 0)}</b><Meter value={(Number(r.revenue || 0) / best) * 100} color="#3157a8" /></span>}
            </td>)}</tr>)}
            {!rows.length && <tr><td colSpan={columns.length} className="!py-10 text-center text-slate-400">No enquiries in this period.</td></tr>}
          </tbody>
          {rows.length > 1 && <tfoot><tr className="border-t-2 border-slate-200 bg-[#f5f8fc] font-extrabold text-[#13234f]">{columns.map(([, key]) => <td key={key} className={`!px-3 !py-2.5 tabular-nums ${align(key)}`}>{key === 'name' ? 'Total' : key === 'conversion' ? `${enquiries ? ((sum('confirmed') / enquiries) * 100).toFixed(1) : 0}%` : key === 'responseHours' ? '' : key === 'revenue' ? money(sum(key)) : sum(key)}</td>)}</tr></tfoot>}
        </table>
      </div>
    </section>
  );
}

export default function LeadPerformanceReport() {
  const navigate = useNavigate();
  const [range, setRange] = useState({ from: '', to: '' });
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    setError('');
    apiClient.get(`/queries/performance?${new URLSearchParams(range)}`, { cache: 'no-store' })
      .then((response) => active && setData(response.data))
      .catch((failure) => { if (active) { setData(null); setError(failure.message); } });
    return () => { active = false; };
  }, [range]);

  const tables = data ? [['By sales consultant', data.byConsultant], ['By partner agent', data.byAgent], ['By lead source', data.bySource]] : [];
  const sections = () => [
    ...tables.map(([title, rows]) => ({ title, head: HEAD, rows: rows.map(row) })),
    { title: 'Lost reasons', head: ['Reason', 'Enquiries'], rows: data.lostReasons.map((r) => [r.reason, r.count]) },
  ];
  return (
    <div className="min-h-full space-y-2.5 bg-gradient-to-b from-[#eaf3f8] to-[#f6f8fc] p-3 sm:px-4">
      <PageHero icon={Target} title="Enquiry analysis" subtitle="Conversion, follow-ups and booked revenue">
        <button type="button" onClick={() => navigate('/app/reports')} className={heroButton}><ArrowLeft className="h-3.5 w-3.5" /> All reports</button>
        <ExportButtons filename="lead-performance" title="Enquiry conversion and performance" subtitle={`Enquiries dated ${range.from || 'start'} to ${range.to || 'today'}`} sections={sections} disabled={!data} />
      </PageHero>
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200/70 bg-white p-2.5 text-xs font-bold text-slate-500">
        Enquiry date
        <div className="w-[160px]"><DateInput value={range.from} max={range.to || undefined} onChange={(from) => setRange({ ...range, from })} ariaLabel="From date" /></div> to
        <div className="w-[160px]"><DateInput value={range.to} min={range.from || undefined} onChange={(to) => setRange({ ...range, to })} ariaLabel="To date" /></div>
      </div>
      {error && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">{error}</p>}
      {!data && !error && <PageLoader label="Loading enquiries…" />}
      {data && (
        <>
          <div className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-6">
            <StatCard label="Enquiries" value={data.total.enquiries} icon={MessageSquare} tone="navy" />
            <StatCard label="Quoted" value={data.total.quoted} icon={FileText} tone="sky" />
            <StatCard label="Confirmed" value={data.total.confirmed} icon={CheckCircle2} tone="green" />
            <StatCard label="Conversion" value={`${data.total.conversion}%`} icon={Target} tone="teal" />
            <StatCard label="Overdue follow-ups" value={data.total.overdue || 0} icon={AlarmClock} tone="rose" />
            <StatCard label="Booked revenue" value={money(data.showMoney ? data.total.revenue || 0 : null)} icon={Wallet} tone="amber" />
          </div>
          <PerformanceTable title="Partner agents" note="Which agents send enquiries that become bookings" icon={UsersRound} rows={data.byAgent} showMoney={data.showMoney} />
          <PerformanceTable title="Sales consultants" note="Workload, follow-ups and results for each person" icon={UserRound} rows={data.byConsultant} showMoney={data.showMoney} />
          <PerformanceTable title="Lead sources" note="Where the enquiries come from" icon={Megaphone} rows={data.bySource} showMoney={data.showMoney} />
          {data.lostReasons.length > 0 && <section className={card}>
            <TableHeading icon={XCircle} title="Why enquiries were lost" note={`${data.total.lost} lost in this period`} />
            <div className="grid gap-x-8 gap-y-2.5 border-t border-slate-100 px-4 py-3 md:grid-cols-2">{data.lostReasons.map((r) => <div key={r.reason} className="text-[12.5px]"><div className="flex justify-between font-semibold text-slate-600"><span>{r.reason}</span><b className="text-[#13234f]">{r.count}</b></div><Meter value={(r.count / Math.max(1, data.total.lost)) * 100} color="#d63f5c" /></div>)}</div>
          </section>}
        </>
      )}
    </div>
  );
}
