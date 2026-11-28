import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BarChart, Bar, AreaChart, Area, LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, PieChart, Pie, Cell
} from 'recharts';
import {
  BarChart2, TrendingUp, Users, MapPin, Building2, BookOpen, CreditCard, Receipt, Layers, Activity,
  ArrowRight, Sparkles, DollarSign, Target, Search, RefreshCw, SlidersHorizontal } from 'lucide-react';
import { money, TravelDateRange, useBusinessReport } from './businessReportData';
import StatTile from '../../components/ui/StatTile';

const fmt = (n) => `฿${(Number(n) / 1000).toFixed(0)}K`;
const fmtFull = (n) => `฿${Number(n).toLocaleString()}`;

const reportCards = [
  { title: 'Sales Report', description: 'Revenue and bookings breakdown across channels', category: 'business', icon: BarChart2, iconBg: 'bg-blue-600 text-white shadow-md shadow-blue-500/25', iconColor: 'text-blue-600', badge: 'Revenue', badgeColor: 'bg-blue-50 text-blue-700 border-blue-200/80', glowBg: 'from-blue-500/10', hoverBorder: 'hover:border-blue-400', path: '/reports/sales' },
  { title: 'Profit & Loss Report', description: 'Margin, net profit and loss, and financial health analysis', category: 'business', icon: TrendingUp, iconBg: 'bg-emerald-600 text-white shadow-md shadow-emerald-500/25', iconColor: 'text-emerald-600', badge: 'Margins', badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200/80', glowBg: 'from-emerald-500/10', hoverBorder: 'hover:border-emerald-400', path: '/reports/profit' },
  { title: 'Agent Performance', description: 'Partner-wise sales volume, conversion and revenue', category: 'business', icon: Users, iconBg: 'bg-purple-600 text-white shadow-md shadow-purple-500/25', iconColor: 'text-purple-600', badge: 'Partners', badgeColor: 'bg-purple-50 text-purple-700 border-purple-200/80', glowBg: 'from-purple-500/10', hoverBorder: 'hover:border-purple-400', path: '/reports/agent-performance' },
  { title: 'Destination Report', description: 'Regional demand, popular travel locations and yield', category: 'business', icon: MapPin, iconBg: 'bg-orange-600 text-white shadow-md shadow-orange-500/25', iconColor: 'text-orange-600', badge: 'Regional', badgeColor: 'bg-orange-50 text-orange-700 border-orange-200/80', glowBg: 'from-orange-500/10', hoverBorder: 'hover:border-orange-400', path: '/reports/destination' },
  { title: 'Guest Report', description: 'Passenger demographics, group sizes and traveler flow', category: 'business', icon: Users, iconBg: 'bg-indigo-600 text-white shadow-md shadow-indigo-500/25', iconColor: 'text-indigo-600', badge: 'Travellers', badgeColor: 'bg-indigo-50 text-indigo-700 border-indigo-200/80', glowBg: 'from-indigo-500/10', hoverBorder: 'hover:border-indigo-400', path: '/reports/guests' },
  { title: 'Supplier Report', description: 'Supplier payables, settlement status and balances', category: 'operational', icon: Building2, iconBg: 'bg-amber-600 text-white shadow-md shadow-amber-500/25', iconColor: 'text-amber-600', badge: 'Payables', badgeColor: 'bg-amber-50 text-amber-700 border-amber-200/80', glowBg: 'from-amber-500/10', hoverBorder: 'hover:border-amber-400', path: '/reports/supplier' },
  { title: 'Booking Report', description: 'Operational booking pipeline, pax count and statuses', category: 'operational', icon: BookOpen, iconBg: 'bg-cyan-600 text-white shadow-md shadow-cyan-500/25', iconColor: 'text-cyan-600', badge: 'Pipeline', badgeColor: 'bg-cyan-50 text-cyan-700 border-cyan-200/80', glowBg: 'from-cyan-500/10', hoverBorder: 'hover:border-cyan-400', path: '/reports/booking' },
  { title: 'Collection', description: 'Client invoicing, payments received and outstanding', category: 'operational', icon: CreditCard, iconBg: 'bg-teal-600 text-white shadow-md shadow-teal-500/25', iconColor: 'text-teal-600', badge: 'Receivables', badgeColor: 'bg-teal-50 text-teal-700 border-teal-200/80', glowBg: 'from-teal-500/10', hoverBorder: 'hover:border-teal-400', path: '/reports/collection' },
  { title: 'Payment Report', description: 'Cash inflows & outflows recorded across all methods', category: 'operational', icon: CreditCard, iconBg: 'bg-rose-600 text-white shadow-md shadow-rose-500/25', iconColor: 'text-rose-600', badge: 'Cashflow', badgeColor: 'bg-rose-50 text-rose-700 border-rose-200/80', glowBg: 'from-rose-500/10', hoverBorder: 'hover:border-rose-400', path: '/reports/payment' },
  { title: 'Expense Report', description: 'Operational supplier expenses and settled disbursements', category: 'operational', icon: Receipt, iconBg: 'bg-red-600 text-white shadow-md shadow-red-500/25', iconColor: 'text-red-600', badge: 'Expenses', badgeColor: 'bg-red-50 text-red-700 border-red-200/80', glowBg: 'from-red-500/10', hoverBorder: 'hover:border-red-400', path: '/reports/expense' },
];

const HEX = { blue: '#0ea5e9', emerald: '#10b981', purple: '#8b5cf6', orange: '#f97316', indigo: '#6366f1', amber: '#f59e0b', cyan: '#06b6d4', teal: '#0e8a85', rose: '#f43f5e', red: '#ef4444' };
const hexOf = (card) => HEX[(card.iconColor.match(/text-(\w+)-/) || [])[1]] || '#0e8a85';
const SERVICE_COLORS = ['#0EA5E9', '#8B5CF6', '#EC4899', '#F59E0B', '#10B981', '#6366F1'];
const TIP = { borderRadius: '10px', fontSize: '11px', border: '1px solid #e2e8f0', boxShadow: '0 8px 24px rgba(15,23,42,.10)' };

function ChartCard({ icon: Icon, title, hint, tone = '#0e8a85', children }) {
  return (
    <section className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white p-3.5 shadow-[0_1px_3px_rgba(15,23,42,.05)]">
      <header className="mb-2 flex items-center gap-2.5">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg" style={{ background: `${tone}1c`, color: tone }}><Icon size={15} strokeWidth={2.2} /></span>
        <div className="min-w-0 leading-tight">
          <h3 className="truncate text-[13px] font-extrabold text-[#13234f]">{title}</h3>
          <p className="truncate text-[10.5px] font-medium text-slate-400">{hint}</p>
        </div>
      </header>
      {children}
    </section>
  );
}

function DonutWithLegend({ data, valueKey = 'value', centerLabel, centerSub, formatTip, rows }) {
  return (
    <div>
      <div className="relative">
        <ResponsiveContainer width="100%" height={150}>
          <PieChart>
            <Pie data={data} cx="50%" cy="50%" innerRadius={46} outerRadius={68} dataKey={valueKey} paddingAngle={3} stroke="none" cornerRadius={4}>
              {data.map((entry, i) => <Cell key={i} fill={entry.color} />)}
            </Pie>
            <Tooltip formatter={formatTip} contentStyle={TIP} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
          <div className="leading-tight">
            <div className="text-[15px] font-extrabold text-[#13234f]">{centerLabel}</div>
            <div className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400">{centerSub}</div>
          </div>
        </div>
      </div>
      <ul className="mt-1.5 space-y-1">
        {rows.map((r) => (
          <li key={r.name} className="flex items-center justify-between gap-2 text-[11.5px]">
            <span className="flex min-w-0 items-center gap-2"><i className="h-2 w-2 shrink-0 rounded-full" style={{ background: r.color }} /><span className="truncate text-slate-600">{r.name}</span></span>
            <span className="shrink-0 font-bold text-slate-800">{r.pct}%{r.sub ? <em className="ml-1.5 not-italic font-medium text-slate-400">{r.sub}</em> : null}</span>
          </li>
        ))}
        {!rows.length && <li className="py-3 text-center text-[11px] text-slate-400">No data for this range</li>}
      </ul>
    </div>
  );
}

export default function Reports() {
  const navigate = useNavigate();
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const { filters, updateFilter, generate, reset, loading, error, rows, summary } = useBusinessReport();

  const filteredCards = selectedCategory === 'all'
    ? reportCards
    : reportCards.filter(c => c.category === selectedCategory);
  const monthlyRevenue = Object.values(rows.reduce((months, row) => {
    const key = row.date ? row.date.slice(0, 7) : 'Unknown';
    months[key] ||= { key, month: row.date ? new Intl.DateTimeFormat('en-US', { month: 'short', year: '2-digit' }).format(new Date(`${row.date}T00:00:00`)) : 'Unknown', revenue: 0, profit: 0, bookings: 0 };
    months[key].revenue += Number(row.revenue || 0); months[key].profit += Number(row.profit || 0); months[key].bookings += 1;
    return months;
  }, {})).sort((left, right) => left.key.localeCompare(right.key));
  const agentPerformance = summary.agents;
  const maxAgentRevenue = Math.max(1, ...agentPerformance.map((a) => Number(a.revenue) || 0));
  const destinationColors = ['#0e8a85', '#16A34A', '#7C3AED', '#F59E0B', '#64748B', '#EC4899'];
  const destData = summary.destinations.map((destination, index) => ({
    ...destination,
    value: summary.totals.revenue ? Math.round((destination.revenue / summary.totals.revenue) * 100) : 0,
    color: destinationColors[index % destinationColors.length],
  }));
  const serviceData = (summary.serviceRows || []).slice(0, 6).map((srv, idx) => ({
    name: srv.name,
    revenue: srv.revenue,
    pct: summary.totals.revenue ? Math.round((srv.revenue / summary.totals.revenue) * 100) : 0,
    color: SERVICE_COLORS[idx % 6],
  }));
  const periodLabel = filters.from || filters.to ? `${filters.from || 'Start'} – ${filters.to || 'Today'}` : 'All dates';
  const tabs = [['all', `All (${reportCards.length})`], ['business', `Performance (${reportCards.filter(c => c.category === 'business').length})`], ['operational', `Operations & Finance (${reportCards.filter(c => c.category === 'operational').length})`]];

  return (
    <div className="space-y-3.5 p-3 sm:p-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex w-full items-start justify-between gap-2 sm:w-auto">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#0e8a85]/10 border border-[#0e8a85]/25 text-[#0e8a85]"><BarChart2 size={21} /></span>
            <div className="min-w-0">
              <h1 className="page-title">Reports & Analytics</h1>
              <p className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500 sm:text-[13px]">
                Business intelligence and performance insights
                <span className="rounded-full border border-[#0e8a85]/25 bg-[#0e8a85]/10 px-2 py-px text-[10px] font-bold text-[#0b6f6b]">{periodLabel}</span>
              </p>
            </div>
          </div>
          <button type="button" title="Filters" aria-expanded={filtersOpen} onClick={() => setFiltersOpen((open) => !open)} className={`relative grid h-9 w-9 shrink-0 place-items-center rounded-lg border sm:hidden ${filtersOpen ? 'border-teal-300 bg-teal-50 text-teal-700' : 'border-slate-200 bg-white text-slate-600'}`}><SlidersHorizontal size={16} />{(filters.from || filters.to) && <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-[#0e8a85] ring-2 ring-white" />}</button>
        </div>
        <div className={`${filtersOpen ? 'flex' : 'hidden'} w-full items-center gap-2 sm:flex sm:w-auto`}>
          <div className="min-w-0 flex-1 sm:w-[260px] sm:flex-none"><TravelDateRange from={filters.from} to={filters.to} onChange={updateFilter} /></div>
          <button onClick={generate} disabled={loading} className="btn-primary inline-flex h-9 items-center gap-1.5 whitespace-nowrap px-4 text-xs disabled:opacity-60">
            <Search size={13} /><span>{loading ? 'Loading…' : 'Generate'}</span>
          </button>
          {(filters.from || filters.to) && (
            <button onClick={reset} title="Reset date range" className="btn-secondary grid h-9 w-9 place-items-center p-0"><RefreshCw size={13} /></button>
          )}
        </div>
      </div>

      {/* KPI tiles */}
      <div className="-mx-3 flex snap-x gap-2.5 overflow-x-auto px-3 pb-1 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {[
          ['Total Revenue', money(summary.totals.revenue), periodLabel, DollarSign, 'from-blue-500'],
          ['Total Profit', money(summary.totals.profit), `${summary.totals.margin}% margin`, TrendingUp, 'from-emerald-400'],
          ['Total Bookings', summary.totals.bookings, 'Matching live bookings', BookOpen, 'from-rose-400'],
          ['Avg. Booking Value', money(summary.totals.averageBooking), 'Per live booking', Target, 'from-amber-400'],
        ].map(([label, value, sub, Icon, grad]) => (
          <StatTile key={label} label={label} value={value} sub={sub} icon={Icon} tone={grad} className="min-w-[200px] shrink-0 snap-start sm:min-w-0" />
        ))}
      </div>

      {/* Four charts, one row */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <ChartCard icon={BarChart2} title="Monthly Revenue & Profit" hint="Financial performance" tone="#0e8a85">
          <div className="mb-1 flex gap-3 text-[10.5px] font-semibold text-slate-500">
            <span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-sm bg-[#0e8a85]" />Revenue</span>
            <span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-sm bg-[#16A34A]" />Profit</span>
          </div>
          <ResponsiveContainer width="100%" height={236}>
            <BarChart data={monthlyRevenue} margin={{ left: -14, right: 4, top: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#eef2f7" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <YAxis tickFormatter={fmt} tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} width={46} />
              <Tooltip formatter={(v) => fmtFull(v)} contentStyle={TIP} cursor={{ fill: 'rgba(14,138,133,.06)' }} />
              <Bar dataKey="revenue" fill="#0e8a85" name="Revenue" radius={[5, 5, 0, 0]} barSize={14} />
              <Bar dataKey="profit" fill="#16A34A" name="Profit" radius={[5, 5, 0, 0]} barSize={14} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard icon={MapPin} title="Destination Distribution" hint="Market share" tone="#7c3aed">
          <DonutWithLegend
            data={destData}
            centerLabel={destData.length}
            centerSub="Regions"
            formatTip={(v) => `${v}%`}
            rows={destData.slice(0, 5).map((d) => ({ name: d.name, pct: d.value, color: d.color }))}
          />
        </ChartCard>

        <ChartCard icon={Activity} title="Sales & Revenue Velocity" hint="Daily trend" tone="#0ea5e9">
          <div className="mb-1 flex gap-3 text-[10.5px] font-semibold text-slate-500">
            <span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-sm bg-[#0e8a85]" />Sales</span>
            <span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-sm bg-[#10B981]" />Profit</span>
          </div>
          <ResponsiveContainer width="100%" height={236}>
            <AreaChart data={summary.trends} margin={{ left: -14, right: 6, top: 4 }}>
              <defs>
                <linearGradient id="reportsSalesGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#0e8a85" stopOpacity={0.28} /><stop offset="95%" stopColor="#0e8a85" stopOpacity={0} /></linearGradient>
                <linearGradient id="reportsProfitGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#10B981" stopOpacity={0.25} /><stop offset="95%" stopColor="#10B981" stopOpacity={0} /></linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#eef2f7" vertical={false} />
              <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} interval="preserveStartEnd" minTickGap={24} />
              <YAxis tickFormatter={fmt} tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} width={46} />
              <Tooltip formatter={(v) => fmtFull(v)} contentStyle={TIP} />
              <Area type="monotone" dataKey="sales" stroke="#0e8a85" strokeWidth={2} fill="url(#reportsSalesGrad)" name="Sales Revenue" />
              <Area type="monotone" dataKey="profit" stroke="#10B981" strokeWidth={2} fill="url(#reportsProfitGrad)" name="Net Profit" />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard icon={Layers} title="Service Type Mix" hint="By product line" tone="#ec4899">
          <DonutWithLegend
            data={serviceData}
            valueKey="revenue"
            centerLabel={fmt(summary.totals.revenue)}
            centerSub="Revenue"
            formatTip={(v) => fmtFull(v)}
            rows={serviceData.slice(0, 5).map((d) => ({ name: d.name, pct: d.pct, color: d.color, sub: fmt(d.revenue) }))}
          />
        </ChartCard>
      </div>

      {/* Report modules */}
      <section className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-[0_1px_3px_rgba(15,23,42,.05)]">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="text-[14px] font-extrabold text-[#13234f]">Available Reports</h2>
            <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-semibold text-slate-500">{filteredCards.length} modules</span>
          </div>
          <div className="flex w-full items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1 text-xs sm:w-auto">
            {tabs.map(([key, label]) => (
              <button key={key} onClick={() => setSelectedCategory(key)} className={`flex-1 whitespace-nowrap rounded-lg px-3 py-1.5 text-[11px] font-bold transition-all sm:flex-none ${selectedCategory === key ? 'bg-[#173567] text-white shadow-sm' : 'text-slate-500 hover:bg-white hover:text-[#13234f]'}`}>{label}</button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-1 gap-2.5 min-[520px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {filteredCards.map((card) => {
            const Icon = card.icon; const c = hexOf(card);
            return (
              <button type="button" key={card.title} onClick={() => card.path && navigate(card.path)}
                style={{ background: `${c}0d`, borderColor: `${c}30` }}
                className="group flex flex-col rounded-xl border p-3 text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
                <div className="flex items-start gap-2.5">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg transition-transform duration-300 group-hover:scale-105" style={{ background: `${c}24`, color: c }}><Icon size={17} strokeWidth={2.2} /></span>
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-[13px] font-extrabold text-slate-800">{card.title}</h3>
                    <span className="mt-0.5 inline-block rounded-md px-1.5 py-px text-[9px] font-bold uppercase tracking-wide" style={{ background: `${c}1c`, color: c }}>{card.badge}</span>
                  </div>
                </div>
                <p className="mt-2 line-clamp-2 min-h-[30px] text-[11px] leading-snug text-slate-500">{card.description}</p>
                <div className="mt-2 flex items-center justify-between border-t pt-2" style={{ borderColor: `${c}22` }}>
                  <span className="text-[11px] font-bold" style={{ color: c }}>Generate report</span>
                  <ArrowRight size={13} style={{ color: c }} className="transition-transform duration-300 group-hover:translate-x-1" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Agent performance */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_1px_3px_rgba(15,23,42,.05)]">
        <header className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#0e8a85]/10 text-[#0e8a85]"><Users size={15} strokeWidth={2.2} /></span>
            <h3 className="text-[13px] font-extrabold text-[#13234f]">Agent Performance Breakdown</h3>
          </div>
          <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-semibold text-slate-500">{agentPerformance.length} active partners</span>
        </header>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-[#173567] text-white">
              <tr>
                {['#', 'Agent', 'Bookings', 'Revenue', 'Profit', 'Margin %'].map(h => (
                  <th key={h} className={`whitespace-nowrap px-4 py-3 text-[11px] font-bold uppercase tracking-wider ${h === 'Bookings' ? 'text-center' : ['Revenue', 'Profit', 'Margin %'].includes(h) ? 'text-right' : 'text-left'} ${h === '#' ? 'w-12' : ''}`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {agentPerformance.map((agent, i) => (
                <tr key={agent.name} className="table-row transition-colors hover:bg-[#0e8a85]/[0.04]">
                  <td className="table-cell text-[11px] font-bold text-slate-400">{String(i + 1).padStart(2, '0')}</td>
                  <td className="table-cell font-semibold text-slate-800">{agent.name}</td>
                  <td className="table-cell text-center text-slate-600">{agent.bookings}</td>
                  <td className="table-cell text-right">
                    <div className="ml-auto flex w-44 flex-col items-end gap-1">
                      <span className="font-semibold text-slate-700">{fmtFull(agent.revenue)}</span>
                      <span className="h-1 w-full overflow-hidden rounded-full bg-slate-100"><span className="block h-full rounded-full bg-gradient-to-r from-[#0e8a85] to-[#22c3a6]" style={{ width: `${Math.round(((Number(agent.revenue) || 0) / maxAgentRevenue) * 100)}%` }} /></span>
                    </div>
                  </td>
                  <td className="table-cell text-right font-semibold text-emerald-600">{fmtFull(agent.profit)}</td>
                  <td className="table-cell text-right"><span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-700">{agent.margin}%</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!loading && !agentPerformance.length && <div className="p-8 text-center text-sm text-slate-400">No live bookings match the selected date range.</div>}
      </section>
      {error && <div className="text-xs text-red-600">{error}</div>}
    </div>
  );
}
