import React, { useEffect, useMemo, useState } from 'react';
import PageLoader from '../../components/ui/PageLoader';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import {
  ArrowDown, ArrowRight, ArrowUp, BarChart3, BedDouble, BookOpen, Briefcase, Building2, CalendarDays, CalendarRange, Camera, Car, CircleSlash, ClipboardList, CreditCard, FileSpreadsheet, FileText,
  HandCoins, Hourglass, Layers, LayoutGrid, MapPin, Megaphone, PlaneLanding, Receipt, Search, Target, TrendingUp, UserRound, UsersRound, Wallet, X, XCircle,
} from 'lucide-react';
import PageHero, { StatCard, heroButton } from '../../components/ui/PageHero';
import StatusBadge from '../../components/ui/StatusBadge';
import DateInput from '../../components/ui/DateInput';
import { apiClient } from '../../lib/api';
import { formatDate, todayIsoInTimeZone } from '../../lib/date';
import { downloadExcelSections, downloadPdfTables } from '../../lib/exportTable';
import { ALL_REPORTS, REPORT_GROUPS } from './reportCatalog';

const ICONS = {
  'sales-monthly': CalendarRange, 'sales-daily': CalendarDays, 'profit-booking': TrendingUp, destination: MapPin, 'service-type': Layers, 'sales-person': Briefcase, agent: UsersRound, 'client-type': UserRound, guests: ClipboardList,
  'lead-consultant': Target, 'lead-agent': UsersRound, 'lead-source': Megaphone, 'lead-lost': XCircle, quotations: FileText, bookings: BookOpen, arrivals: PlaneLanding, hotels: BedDouble, transfers: Car, sightseeing: Camera, cancelled: CircleSlash,
  collection: HandCoins, 'receivable-age': Hourglass, supplier: Building2, 'supplier-due': CalendarDays, payments: CreditCard, expense: Receipt, methods: Wallet,
};
const TONES = { navy: '#24468f', violet: '#6a47c9', teal: '#0b7773', sky: '#1d7fc0', amber: '#c2600a' };
const PALETTE = ['#0e8a85', '#f59e0b', '#6a47c9', '#1d7fc0', '#d63f5c', '#22a861', '#64748b', '#c2600a'];
const EMPTY = { from: '', to: '', agent: 'All', destination: 'All', salesPerson: 'All', status: 'All', currency: 'All' };
const PAGE = 25;
const MONEY_KINDS = ['money', 'int'];

const show = (value, kind, code) => {
  if (value === null || value === undefined || value === '') return '—';
  if (kind === 'money') return `${code === 'THB' ? '฿' : `${code} `}${Math.round(Number(value)).toLocaleString('en-US')}`;
  if (kind === 'int') return Number(value).toLocaleString('en-US');
  if (kind === 'pct') return `${value}%`;
  if (kind === 'days') return `${value} day${Number(value) === 1 ? '' : 's'}`;
  if (kind === 'date') return formatDate(value, '—');
  return String(value);
};
const compact = (value) => { const n = Math.abs(value); return n >= 1e6 ? `${(value / 1e6).toFixed(1)}M` : n >= 1e3 ? `${Math.round(value / 1e3)}K` : String(Math.round(value)); };
const shift = (iso, days) => new Date(Date.parse(`${iso}T00:00:00Z`) + days * 86400000).toISOString().slice(0, 10);
const quickRanges = (today) => {
  const [year, month] = today.split('-').map(Number);
  const edge = (y, m, d) => new Date(Date.UTC(y, m, d)).toISOString().slice(0, 10);
  return [['All dates', '', ''], ['This month', edge(year, month - 1, 1), edge(year, month, 0)], ['Last month', edge(year, month - 2, 1), edge(year, month - 1, 0)], ['Next 30 days', today, shift(today, 30)], ['This year', `${year}-01-01`, `${year}-12-31`]];
};

function ReportChart({ chart, code }) {
  const { kind, series, unit } = chart;
  const format = (value) => show(value, unit, code);
  const data = chart.data.filter((row) => series.some(([key]) => Number(row[key]) !== 0));
  if (!data.length) return <p className="grid h-full place-items-center text-xs text-slate-400">Nothing to draw for these filters.</p>;
  const tip = { borderRadius: 10, fontSize: 12, border: '1px solid #e2e8f0', boxShadow: '0 8px 24px rgba(15,23,42,.1)' };
  const short = (name) => (String(name).length > 22 ? `${String(name).slice(0, 21)}…` : name);
  if (kind === 'donut') {
    const key = series[0][0]; const total = data.reduce((sum, row) => sum + Number(row[key]), 0);
    return (
      <div className="flex h-full flex-wrap items-center justify-center gap-x-10 gap-y-2">
        <div className="h-[210px] w-[210px]"><ResponsiveContainer><PieChart><Pie data={data} dataKey={key} nameKey="name" innerRadius={62} outerRadius={98} paddingAngle={2} stroke="none" isAnimationActive={false}>{data.map((row, i) => <Cell key={row.name} fill={PALETTE[i % PALETTE.length]} />)}</Pie><Tooltip formatter={format} contentStyle={tip} /></PieChart></ResponsiveContainer></div>
        <ul className="min-w-[220px] space-y-2">{data.slice(0, 8).map((row, i) => <li key={row.name} className="flex items-center gap-2.5 text-[12.5px]"><i className="h-2.5 w-2.5 rounded-sm" style={{ background: PALETTE[i % PALETTE.length] }} /><span className="mr-auto font-semibold text-slate-600">{row.name}</span><b className="tabular-nums text-[#13234f]">{format(row[key])}</b><span className="w-10 text-right text-slate-400">{Math.round((Number(row[key]) / total) * 100)}%</span></li>)}</ul>
      </div>
    );
  }
  const legend = series.length > 1 && <div className="mb-1 flex gap-4 text-[11.5px] font-semibold text-slate-500">{series.map(([key, label], i) => <span key={key} className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm" style={{ background: PALETTE[i] }} />{label}</span>)}</div>;
  if (kind === 'line' && data.length > 1) return <div className="flex h-full flex-col">{legend}<div className="min-h-0 flex-1"><ResponsiveContainer><LineChart data={data.map((row) => ({ ...row, name: /^\d{4}-\d{2}-\d{2}$/.test(row.name) ? formatDate(row.name) : row.name }))} margin={{ left: 0, right: 16, top: 6 }}><CartesianGrid stroke="#eef2f7" vertical={false} /><XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} minTickGap={28} /><YAxis tickFormatter={compact} tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} width={44} /><Tooltip formatter={format} contentStyle={tip} />{series.map(([key, label], i) => <Line key={key} dataKey={key} name={label} stroke={PALETTE[i]} strokeWidth={2.5} dot={{ r: 3 }} type="monotone" isAnimationActive={false} />)}</LineChart></ResponsiveContainer></div></div>;
  const top = chart.keepOrder ? data.slice(-12) : data.slice(0, 8);
  return <div className="flex h-full flex-col">{legend}<div className="min-h-0 flex-1"><ResponsiveContainer><BarChart data={top.map((row) => ({ ...row, name: short(row.name) }))} layout="vertical" margin={{ left: 4, right: 24 }} barCategoryGap="24%"><CartesianGrid stroke="#eef2f7" horizontal={false} /><XAxis type="number" tickFormatter={compact} tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} /><YAxis type="category" dataKey="name" width={150} tick={{ fontSize: 11.5, fill: '#334155' }} axisLine={false} tickLine={false} interval={0} /><Tooltip formatter={format} contentStyle={tip} cursor={{ fill: 'rgba(14,138,133,.06)' }} />{series.map(([key, label], i) => <Bar key={key} dataKey={key} name={label} fill={PALETTE[i]} radius={[0, 5, 5, 0]} maxBarSize={18} isAnimationActive={false} />)}</BarChart></ResponsiveContainer></div></div>;
}

function ReportTable({ model, code, onOpen }) {
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState(null);
  const [page, setPage] = useState(1);
  const rows = useMemo(() => {
    const text = search.trim().toLowerCase();
    const found = text ? model.rows.filter((row) => model.columns.some(([, key]) => String(row[key] ?? '').toLowerCase().includes(text))) : model.rows;
    if (!sort) return found;
    const [key, direction] = sort;
    return [...found].sort((a, b) => { const x = a[key] ?? ''; const y = b[key] ?? ''; return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), undefined, { numeric: true })) * direction; });
  }, [model, search, sort]);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE)); const current = Math.min(page, pages);
  const right = (kind) => ['money', 'int', 'pct', 'plain'].includes(kind);
  const cell = (row, key, kind) => {
    const value = row[key];
    if (kind === 'status') return value ? <StatusBadge status={value} /> : '—';
    if (kind === 'booking' || kind === 'quotation') return value ? <button type="button" onClick={() => onOpen(kind, value)} className="whitespace-nowrap font-bold text-[#0e8a85] hover:underline">{value}</button> : '—';
    if (kind === 'strong') return <b className="font-bold text-[#13234f]">{/^\d{4}-\d{2}-\d{2}$/.test(value) ? formatDate(value) : show(value)}</b>;
    if (kind === 'pct') return <span className={Number(value) < 0 ? 'text-rose-600' : ''}>{show(value, kind)}</span>;
    return show(value, kind, code);
  };
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-[0_10px_28px_-20px_rgba(19,35,79,.4)]">
      <div className="flex flex-wrap items-center gap-2 px-4 py-2.5">
        <h3 className="mr-auto text-[13px] font-extrabold text-[#13234f]">Details <span className="ml-1 font-semibold text-slate-400">{rows.length} row{rows.length === 1 ? '' : 's'}</span></h3>
        <label className="relative w-full sm:w-64"><Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search in this report" className="form-input !pl-9" /></label>
      </div>
      <div className="overflow-x-auto">
        <table data-sortable="false" className="w-full min-w-[640px]">
          <thead className="border-y border-slate-200 bg-[#eef3f9]"><tr>{model.columns.map(([label, key, kind]) => <th key={key} className={right(kind) ? '!text-right' : 'text-left'}><button type="button" onClick={() => setSort(sort?.[0] === key ? [key, -sort[1]] : [key, right(kind) ? -1 : 1])} className="inline-flex items-center gap-1 uppercase tracking-wider hover:text-[#0e8a85]">{label}{sort?.[0] === key && (sort[1] > 0 ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />)}</button></th>)}</tr></thead>
          <tbody>
            {rows.slice((current - 1) * PAGE, current * PAGE).map((row, i) => <tr key={i}>{model.columns.map(([, key, kind]) => <td key={key} className={right(kind) ? 'whitespace-nowrap text-right tabular-nums' : kind === 'date' ? 'whitespace-nowrap' : ''}>{cell(row, key, kind)}</td>)}</tr>)}
            {!rows.length && <tr><td colSpan={model.columns.length} className="!py-10 text-center text-xs text-slate-400">No records match. Try a wider date range or reset the filters.</td></tr>}
          </tbody>
          {rows.length > 1 && model.columns.some(([, , kind]) => MONEY_KINDS.includes(kind)) && <tfoot><tr className="border-t-2 border-slate-200 bg-[#f5f8fc]">{model.columns.map(([, key, kind], i) => <td key={key} className={`px-3 py-2.5 text-[12.5px] font-extrabold text-[#13234f] ${right(kind) ? 'whitespace-nowrap text-right tabular-nums' : ''}`}>{i === 0 ? 'Total' : MONEY_KINDS.includes(kind) && key !== 'average' ? show(rows.reduce((sum, row) => sum + Number(row[key] || 0), 0), kind, code) : ''}</td>)}</tr></tfoot>}
        </table>
      </div>
      {pages > 1 && <div className="flex items-center justify-end gap-2 border-t border-slate-100 px-4 py-2 text-xs text-slate-500"><span>Page {current} of {pages}</span><button type="button" disabled={current === 1} onClick={() => setPage(current - 1)} className="rounded-lg border border-slate-200 px-3 py-1.5 font-bold disabled:opacity-40">Previous</button><button type="button" disabled={current === pages} onClick={() => setPage(current + 1)} className="rounded-lg border border-slate-200 px-3 py-1.5 font-bold disabled:opacity-40">Next</button></div>}
    </section>
  );
}

export default function Reports() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const key = params.get('report') || '';
  const report = ALL_REPORTS.find((item) => item.key === key);
  const today = todayIsoInTimeZone();
  const [filters, setFilters] = useState(() => ({ ...EMPTY, ...Object.fromEntries(Object.keys(EMPTY).filter((name) => params.get(name)).map((name) => [name, params.get(name)])) }));
  const [data, setData] = useState(null);
  const [leads, setLeads] = useState(null);
  const [allQuotations, setAllQuotations] = useState(null);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [find, setFind] = useState('');
  const fail = (name, error) => setErrors((current) => ({ ...current, [name]: error?.message || '' }));

  useEffect(() => {
    let active = true; setLoading(true);
    const query = new URLSearchParams(Object.entries(filters).filter(([, value]) => value && value !== 'All'));
    apiClient.get(`/reports/business?${query}`, { cache: 'no-store' }).then((response) => { if (active) { setData(response.data); fail('business'); } }).catch((error) => active && fail('business', error)).finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [filters]);
  useEffect(() => {
    let active = true;
    apiClient.get(`/queries/performance?${new URLSearchParams({ from: filters.from, to: filters.to })}`, { cache: 'no-store' }).then((response) => { if (active) { setLeads(response.data); fail('leads'); } }).catch((error) => active && fail('leads', error));
    return () => { active = false; };
  }, [filters.from, filters.to]);
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const all = [];
        for (let page = 1; page <= 100; page += 1) {
          const response = await apiClient.get(`/quotations?page=${page}&limit=100&summary=false`);
          all.push(...(response.data || []));
          if (!active || page >= (response.pagination?.totalPages || 1) || !response.data?.length) break;
        }
        if (active) { setAllQuotations(all); fail('quotations'); }
      } catch (error) { if (active) fail('quotations', error); }
    })();
    return () => { active = false; };
  }, []);

  const quotations = useMemo(() => allQuotations?.filter((q) => {
    const date = String(q.travelDate || '').slice(0, 10);
    return (!filters.from || date >= filters.from) && (!filters.to || date <= filters.to) && (filters.agent === 'All' || q.agentName === filters.agent) && (filters.destination === 'All' || q.destination === filters.destination);
  }), [allQuotations, filters]);

  // Staff without access to costs see only the reports their role can open.
  const groups = useMemo(() => REPORT_GROUPS.map((group) => ({ ...group, reports: group.reports.filter((item) => !errors[item.needs || 'business']) })).filter((group) => group.reports.length), [errors]);
  const available = groups.reduce((sum, group) => sum + group.reports.length, 0);
  const limited = Boolean(errors.business) && available > 0;
  const source = (item) => (item.needs === 'leads' ? leads : item.needs === 'quotations' ? quotations : data);
  const models = useMemo(() => Object.fromEntries(ALL_REPORTS.map((item) => {
    if (!source(item)) return [item.key, null];
    return [item.key, item.build({ rows: data?.rows || [], ledger: data?.ledger || {}, leads, quotations, today })];
  })), [data, leads, quotations, today]); // eslint-disable-line react-hooks/exhaustive-deps

  const code = filters.currency !== 'All' ? filters.currency : 'THB';
  const options = data?.filterOptions || {};
  const change = (update) => setFilters((current) => ({ ...current, ...update }));
  const open = (next) => { setParams(next ? { report: next } : {}); document.getElementById('main-scroll')?.scrollTo({ top: 0 }); };
  const openRecord = (kind, id) => navigate(kind === 'booking' ? `/app/bookings/${id}` : `/app/quotations/${id}`);
  const filtered = Object.entries(filters).some(([name, value]) => value !== EMPTY[name]);
  const period = filters.from || filters.to ? `${filters.from ? formatDate(filters.from) : 'Start'} to ${filters.to ? formatDate(filters.to) : 'today'}` : 'All dates';
  const scope = [period, ...['agent', 'destination', 'salesPerson', 'status'].filter((name) => filters[name] !== 'All').map((name) => filters[name])].join(' · ');
  const model = report && models[report.key];
  const plain = (row, name, kind) => (kind === 'date' || (kind === 'strong' && /^\d{4}-\d{2}-\d{2}$/.test(row[name])) ? formatDate(row[name], '') : row[name] ?? '');
  const sectionOf = (item) => { const m = models[item.key]; return { title: item.title, head: m.columns.map(([label, , kind]) => (kind === 'pct' ? `${label} %` : label)), rows: m.rows.map((row) => m.columns.map(([, name, kind]) => plain(row, name, kind))) }; };
  const exportAs = (type) => {
    const items = report ? [report] : ALL_REPORTS.filter((item) => models[item.key]?.rows.length);
    const payload = { filename: `${report ? report.key : 'all-reports'}-${today}`, title: report ? report.title : 'All reports', subtitle: scope, sections: items.map(sectionOf) };
    return type === 'excel' ? downloadExcelSections(payload) : downloadPdfTables(payload);
  };
  const matches = (item) => `${item.title} ${item.about}`.toLowerCase().includes(find.trim().toLowerCase());
  const overview = [
    ['Revenue', models['sales-monthly']?.kpis[0], TrendingUp, 'sales-monthly', 'navy'], ['Profit', models['sales-monthly']?.kpis[1], BarChart3, 'profit-booking', 'green'], ['Bookings', models['sales-monthly']?.kpis[3], BookOpen, 'bookings', 'sky'],
    ['Client money due', models.collection?.kpis[2], HandCoins, 'collection', 'rose'], ['Payable to suppliers', models.supplier?.kpis[3], Building2, 'supplier', 'amber'], ['Enquiry conversion', models['lead-consultant']?.kpis[2], Target, 'lead-consultant', 'teal'],
  ];
  const select = (name, label, values) => <label className="min-w-0"><select aria-label={label} value={filters[name]} onChange={(event) => change({ [name]: event.target.value })} className="form-select w-full"><option value="All">{label}: all</option>{(values || []).map((value) => <option key={value}>{value}</option>)}</select></label>;
  const problem = report ? errors[report.needs || 'business'] : limited ? '' : errors.business;

  return (
    <div className="min-h-full space-y-2.5 bg-gradient-to-b from-[#eaf3f8] to-[#f6f8fc] p-3 sm:px-4">
      <PageHero icon={BarChart3} title={report ? report.title : 'Reports'} subtitle={report ? `${report.about} · ${scope}` : <><b>{available}</b> live reports · {scope}</>}>
        {report && <button type="button" onClick={() => open('')} className={heroButton}><LayoutGrid className="h-3.5 w-3.5" /> All reports</button>}
        {report?.detail && <button type="button" onClick={() => navigate(report.detail)} className={heroButton}>More analysis <ArrowRight className="h-3.5 w-3.5" /></button>}
        <button type="button" disabled={report ? !model : loading} onClick={() => exportAs('excel')} className={heroButton}><FileSpreadsheet className="h-3.5 w-3.5" /> {report ? 'Excel' : 'All in Excel'}</button>
        <button type="button" disabled={report ? !model : loading} onClick={() => exportAs('pdf')} className={heroButton}><FileText className="h-3.5 w-3.5" /> {report ? 'PDF' : 'All in PDF'}</button>
      </PageHero>

      <section className="rounded-xl border border-slate-200/70 bg-white p-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[11.5px] font-bold text-slate-500">{report?.needs === 'leads' ? 'Enquiry date' : 'Travel date'}</span>
          {quickRanges(today).map(([label, from, to]) => { const on = filters.from === from && filters.to === to; return <button key={label} type="button" aria-pressed={on} onClick={() => change({ from, to })} className={`h-8 rounded-lg px-3 text-xs font-bold ${on ? 'bg-[#13234f] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>{label}</button>; })}
          <div className="w-[150px]"><DateInput value={filters.from} max={filters.to || undefined} onChange={(from) => change({ from })} ariaLabel="From date" /></div><span className="text-xs text-slate-400">to</span><div className="w-[150px]"><DateInput value={filters.to} min={filters.from || undefined} onChange={(to) => change({ to })} ariaLabel="To date" /></div>
          {filtered && <button type="button" onClick={() => setFilters(EMPTY)} className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-bold text-rose-600 hover:bg-rose-50"><X className="h-3.5 w-3.5" /> Reset</button>}
        </div>
        {report?.needs !== 'leads' && !limited && <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {select('agent', 'Agent', options.agents)}{select('destination', 'Destination', options.destinations)}{!report?.needs && select('salesPerson', 'Sales person', options.salesPeople)}{!report?.needs && select('status', 'Booking status', options.statuses)}
          {(options.currencies || []).length > 1 && select('currency', 'Currency', options.currencies)}
        </div>}
      </section>

      {problem && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">{problem}</p>}

      <div className="grid items-start gap-2.5 lg:grid-cols-[236px_minmax(0,1fr)]">
        <nav aria-label="Reports" className="rounded-2xl border border-slate-200/70 bg-white p-2 lg:sticky lg:top-2 lg:max-h-[calc(100vh-90px)] lg:overflow-y-auto">
          <select aria-label="Choose a report" value={key} onChange={(event) => open(event.target.value)} className="form-select w-full lg:hidden"><option value="">All reports</option>{groups.map((group) => <optgroup key={group.name} label={group.name}>{group.reports.map((item) => <option key={item.key} value={item.key}>{item.title}</option>)}</optgroup>)}</select>
          <div className="hidden lg:block">
            <label className="relative block"><Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" /><input value={find} onChange={(event) => setFind(event.target.value)} placeholder="Find a report" className="form-input !pl-9" /></label>
            <button type="button" onClick={() => open('')} className={`mt-2 flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[12.5px] font-bold ${report ? 'text-slate-600 hover:bg-slate-100' : 'bg-[#13234f] text-white'}`}><LayoutGrid className="h-4 w-4" /> All reports</button>
            {groups.map((group) => { const items = group.reports.filter(matches); return items.length > 0 && <div key={group.name} className="mt-3"><p className="px-2.5 pb-1 text-[11px] font-extrabold" style={{ color: TONES[group.tone] }}>{group.name}</p>{items.map((item) => { const Icon = ICONS[item.key]; const on = item.key === key; return <button key={item.key} type="button" aria-current={on ? 'page' : undefined} onClick={() => open(item.key)} className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-[7px] text-left text-[12.5px] font-semibold ${on ? 'text-white' : 'text-slate-600 hover:bg-slate-100'}`} style={on ? { background: TONES[group.tone] } : undefined}><Icon className="h-[15px] w-[15px] shrink-0" style={{ color: on ? '#fff' : TONES[group.tone] }} />{item.title}</button>; })}</div>; })}
          </div>
        </nav>

        {report ? (
          <div className="min-w-0 space-y-2.5" key={report.key}>
            {!model && !problem && <div className="rounded-2xl border border-slate-200/70 bg-white"><PageLoader label="Loading report…" minHeight="min-h-[420px]" /></div>}
            {model && <>
              <div className="grid grid-cols-2 gap-2 xl:grid-cols-4">{model.kpis.map(([label, value, kind, tone]) => <StatCard key={label} label={label} value={show(value, kind, code)} tone={tone} icon={ICONS[report.key]} />)}</div>
              <section className="rounded-2xl border border-slate-200/70 bg-white p-4 shadow-[0_10px_28px_-20px_rgba(19,35,79,.4)]"><div className="h-[270px]"><ReportChart chart={model.chart} code={code} /></div></section>
              <ReportTable model={model} code={code} onOpen={openRecord} />
            </>}
          </div>
        ) : (
          <div className="min-w-0 space-y-3">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">{overview.filter(([, kpi]) => kpi || !limited).map(([label, kpi, Icon, target, tone]) => <StatCard key={label} label={label} value={kpi ? show(kpi[1], kpi[2], code) : '…'} icon={Icon} tone={tone} onClick={() => open(target)} />)}</div>
            {!limited && <section className="rounded-2xl border border-slate-200/70 bg-white p-4 shadow-[0_10px_28px_-20px_rgba(19,35,79,.4)]"><h2 className="text-[14px] font-extrabold text-[#13234f]">Sales and profit by month</h2><div className="mt-2 h-[220px]">{models['sales-monthly'] ? <ReportChart chart={models['sales-monthly'].chart} code={code} /> : <PageLoader label="Loading sales…" minHeight="h-full" />}</div></section>}
            {groups.map((group) => { const items = group.reports.filter(matches); return items.length > 0 && <section key={group.name}>
              <h2 className="mb-1.5 text-[14px] font-extrabold" style={{ color: TONES[group.tone] }}>{group.name}</h2>
              <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{items.map((item) => { const Icon = ICONS[item.key]; const head = models[item.key]?.kpis.slice(0, 2); return (
                <button key={item.key} type="button" onClick={() => open(item.key)} className="group flex gap-3 rounded-2xl border border-slate-200/70 bg-white p-3.5 text-left shadow-[0_8px_20px_-16px_rgba(19,35,79,.4)] transition hover:border-[#0e8a85]">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-white" style={{ background: TONES[group.tone] }}><Icon className="h-[18px] w-[18px]" /></span>
                  <span className="min-w-0 flex-1"><span className="flex items-center justify-between gap-2 text-[13.5px] font-extrabold text-[#13234f]">{item.title}<ArrowRight className="h-4 w-4 text-slate-300 group-hover:text-[#0e8a85]" /></span><span className="block text-[11.5px] text-slate-500">{item.about}</span>
                    <span className="mt-2 flex gap-5">{(head || []).map(([label, value, kind]) => <span key={label}><b className="block text-[15px] font-extrabold leading-tight tabular-nums text-[#13234f]">{show(value, kind, code)}</b><span className="text-[11px] text-slate-400">{label}</span></span>)}</span></span>
                </button>); })}</div>
            </section>; })}
          </div>
        )}
      </div>
    </div>
  );
}
