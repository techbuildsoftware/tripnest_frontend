import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Search, ChevronRight, Building2, Car, Users, Utensils, Globe,
  Settings as SettingsIcon, Hotel, MapPin, Ship, UserCheck,
  MessageSquare, Star, FileText, FileCheck, ThumbsUp, Banknote,
  Landmark, Receipt, Tag, Plane, UtensilsCrossed, Truck,
  LayoutGrid, List, Database, Layers,
} from 'lucide-react';
import { apiClient } from '../../lib/api';
import PageLoader from '../../components/ui/PageLoader';
import { getCachedMasterSummary, loadMasterSummary } from '../../lib/masterSummary';

const masterCategories = [
  {
    category: 'SALES',
    hex: '#0e8a85',
    color: '',
    bg: 'bg-blue-50',
    textColor: 'text-blue-700',
    borderColor: 'border-blue-200',
    dot: 'bg-blue-500',
    items: [
      { label: 'Agents',       path: '/app/masters/agents',       icon: Users,          count: 0, desc: 'Travel agents & B2B partners' },
      { label: 'B2C',          path: '/app/masters/b2c',          icon: UserCheck,      count: 0, desc: 'Direct customers' },
      { label: 'Lead Source',  path: '/app/masters/lead-sources', icon: Tag,            count: 0, desc: 'Marketing & referral channels' },
      { label: 'Market',       path: '/app/masters/markets',      icon: Globe,          count: 0, desc: 'Geographic markets' },
      { label: 'Query Type',   path: '/app/masters/query-types',  icon: MessageSquare,  count: 0, desc: 'Types of customer queries' },
      { label: 'Markup Categories', path: '/app/masters/markup-categories', icon: Tag, count: 0, desc: 'Agent markup percentage rules' },
    ]
  },
  {
    category: 'HOTELS',
    hex: '#8b5cf6',
    color: '',
    bg: 'bg-purple-50',
    textColor: 'text-purple-700',
    borderColor: 'border-purple-200',
    dot: 'bg-purple-500',
    items: [
      { label: 'Hotels',         path: '/app/masters/hotels',           icon: Building2, count: 0, desc: 'Hotel database & rates' },
      { label: 'Suppliers',      path: '/app/masters/suppliers',        icon: Truck,     count: 0, desc: 'Hotel and service suppliers' },
      { label: 'Hotel Category', path: '/app/masters/hotel-categories', icon: Hotel,     count: 0, desc: '3-star, 4-star, 5-star, etc.' },
      { label: 'Room Type',      path: '/app/masters/room-types',       icon: Hotel,     count: 0, desc: 'Room type configurations' },
      // { label: 'Room Category',  path: '/app/masters/room-categories',  icon: Hotel,     count: 0, desc: 'Room classifications for hotel rates' },
      { label: 'Meal Plan',      path: '/app/masters/meal-plans',       icon: Utensils,  count: 0, desc: 'Breakfast, HB, FB, etc.' },
      { label: 'Amenities',      path: '/app/masters/amenities',        icon: Star,      count: 0, desc: 'Hotel amenities & facilities' },
    ]
  },
  {
    category: 'OPERATIONS',
    hex: '#10b981',
    color: '',
    bg: 'bg-green-50',
    textColor: 'text-green-700',
    borderColor: 'border-green-200',
    dot: 'bg-green-500',
    items: [
      { label: 'Transfers',     path: '/app/masters/transfers',      icon: Car,       count: 0, desc: 'Transfer routes & pricing' },
      { label: 'Destination',   path: '/app/masters/destinations',   icon: MapPin,    count: 0, desc: 'Thai destinations' },
      { label: 'Location',      path: '/app/masters/locations',      icon: MapPin,    count: 0, desc: 'Specific locations & landmarks' },
      { label: 'Airports',      path: '/app/masters/airports',       icon: Plane,     count: 0, desc: 'Flight arrival & departure airports' },
      { label: 'Vehicles',      path: '/app/masters/vehicles',       icon: Car,       count: 0, desc: 'Vehicle types & capacity' },
      { label: 'Drivers',       path: '/app/masters/drivers',        icon: Users,     count: 0, desc: 'Driver database' },
      { label: 'Guides',        path: '/app/masters/guides',         icon: UserCheck, count: 0, desc: 'Tour guides' },
      { label: 'Ferry Classes', path: '/app/masters/ferry-classes',  icon: Ship,      count: 0, desc: 'Ferry class types' },
      { label: 'Yacht',         path: '/app/masters/yacht',          icon: Ship,      count: 0, desc: 'Manage yachts, boat charters, rates & availability' },
    ]
  },
  {
    category: 'ACTIVITIES',
    hex: '#f59e0b',
    color: '',
    bg: 'bg-orange-50',
    textColor: 'text-orange-700',
    borderColor: 'border-orange-200',
    dot: 'bg-orange-500',
    items: [
      // Legacy sightseeing list is retained in source but intentionally hidden.
      // { label: 'Sightseeing (Legacy)', path: '/app/masters/sightseeing-legacy', icon: Globe, count: 0, desc: 'Legacy tours & activities' },
      { label: 'Sightseeing',      path: '/app/masters/sightseeing',      icon: Globe,           count: 0, desc: 'Complete sightseeing setup, pricing & voucher flow' },
      { label: 'Restaurants',      path: '/app/masters/restaurants',      icon: Utensils,        count: 0, desc: 'Restaurant database' },
      { label: 'Restaurant Types', path: '/app/masters/restaurant-types', icon: UtensilsCrossed, count: 0, desc: 'Cuisine & dining categories' },
      { label: 'Visa',             path: '/app/masters/visa',             icon: FileCheck,       count: 0, desc: 'Visa service providers' },
      { label: 'Travel Insurance', path: '/app/masters/travel-insurance', icon: FileText,        count: 0, desc: 'Travel insurance plans' },
    ]
  },
  {
    category: 'FINANCE',
    hex: '#0ea5e9',
    color: '',
    bg: 'bg-cyan-50',
    textColor: 'text-cyan-700',
    borderColor: 'border-cyan-200',
    dot: 'bg-cyan-500',
    items: [
      { label: 'Currency',      path: '/app/masters/currencies',    icon: Banknote, count: 0, desc: 'THB, USD, INR, EUR...' },
      { label: 'Banks',         path: '/app/masters/banks',         icon: Landmark, count: 0, desc: 'Bank accounts' },
      { label: 'Expense Types', path: '/app/masters/expense-types', icon: Receipt,  count: 0, desc: 'Expense categories' },
    ]
  },
  {
    category: 'SYSTEM',
    hex: '#64748b',
    color: '',
    bg: 'bg-slate-50',
    textColor: 'text-slate-700',
    borderColor: 'border-slate-300',
    dot: 'bg-slate-500',
    items: [
      { label: 'Itinerary',         path: '/app/masters/itinerary',         icon: SettingsIcon, count: 0, desc: 'Reusable itinerary templates' },
      { label: 'Arrival/Departure', path: '/app/masters/arrival-departure', icon: Plane,        count: 0, desc: 'Arrival & departure templates' },
      { label: 'Documents',         path: '/app/masters/documents',         icon: FileText,     count: 0, desc: 'Document templates' },
      { label: 'Guest Documents',   path: '/app/masters/guest-documents',   icon: FileCheck,    count: 0, desc: 'Guest document types' },
      { label: 'Feedback Types',    path: '/app/masters/feedback-types',    icon: ThumbsUp,     count: 0, desc: 'Guest feedback categories' },
      { label: 'Terms & Conditions', path: '/app/masters/terms-conditions', icon: FileText, count: 0, desc: 'Reusable rich-text document terms' },
    ]
  },
];

export default function Masters() {
  const navigate  = useNavigate();
  const [search,  setSearch]  = useState('');
  const [group, setGroup] = useState('ALL');
  const [viewMode, setViewMode] = useState(() => localStorage.getItem('masters-view') || 'cards');
  const [counts, setCounts] = useState(() => getCachedMasterSummary() || {});
  const [countsLoading, setCountsLoading] = useState(() => !getCachedMasterSummary());

  useEffect(() => {
    let active = true;
    if (!getCachedMasterSummary()) setCountsLoading(true);
    loadMasterSummary()
      .then((nextCounts) => { if (active) setCounts(nextCounts); })
      .catch(() => { if (active) setCounts({}); })
      .finally(() => { if (active) setCountsLoading(false); });
    return () => { active = false; };
  }, []);

  const scrollContainer = () => document.getElementById('main-scroll');

  useEffect(() => {
    const saved = sessionStorage.getItem('masters-scroll');
    if (saved) {
      const el = scrollContainer();
      if (el) el.scrollTop = parseInt(saved, 10);
    }
  }, []);

  const handleNavigate = (path) => {
    const el = scrollContainer();
    if (el) sessionStorage.setItem('masters-scroll', el.scrollTop);
    navigate(path);
  };

  const switchView = (mode) => {
    setViewMode(mode);
    localStorage.setItem('masters-view', mode);
  };

  const categoriesWithCounts = masterCategories.map(cat => ({ ...cat, items: cat.items.map(item => ({ ...item, count: counts[item.path] ?? 0 })) }));
  const totalMasters = categoriesWithCounts.reduce((n, c) => n + c.items.length, 0);
  const totalRecords = categoriesWithCounts.reduce((n, c) => n + c.items.reduce((m, i) => m + Number(i.count || 0), 0), 0);
  const q = search.trim().toLowerCase();
  const filtered = categoriesWithCounts
    .filter(cat => group === 'ALL' || cat.category === group)
    .map(cat => ({ ...cat, items: q ? cat.items.filter(item => item.label.toLowerCase().includes(q) || item.desc.toLowerCase().includes(q)) : cat.items }))
    .filter(cat => cat.items.length > 0);
  const title = (c) => c.charAt(0) + c.slice(1).toLowerCase();

  return (
    <div className="space-y-4 p-3 sm:p-5 lg:p-6">
      <style>{`
        @keyframes mst-rise { from { opacity: 0; transform: translateY(12px) } to { opacity: 1; transform: none } }
        .mst-in { animation: mst-rise .45s cubic-bezier(.2,.7,.2,1) backwards }
        @media (prefers-reduced-motion: reduce) { .mst-in { animation: none } }
      `}</style>

      {/* Header */}
      <div className="mst-in flex flex-wrap items-center gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-3 sm:flex-none">
          <button onClick={() => navigate('/app/dashboard')} title="Back to dashboard" className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:border-[#173567] hover:bg-[#173567] hover:text-white">
            <ArrowLeft className="h-4 w-4" />
          </button>
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#0e8a85]/10 border border-[#0e8a85]/25 text-[#0e8a85]"><Database className="h-5 w-5" /></span>
          <div className="min-w-0">
            <h1 className="page-title">Masters</h1>
            <p className="text-xs text-slate-500 sm:text-[13px]">Manage all reference data and configuration</p>
          </div>
        </div>

        <div className="order-3 flex w-full min-w-[220px] flex-1 justify-center sm:order-none sm:w-auto">
          <div className="relative w-full max-w-md">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder='Search masters… (e.g. "hotel", "agent")'
              className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-[13px] shadow-sm outline-none transition focus:border-[#0e8a85] focus:ring-2 focus:ring-[#0e8a85]/15" />
          </div>
        </div>

        <div className="ml-auto flex items-center gap-2">
          <div className="hidden items-center gap-2 lg:flex">
            <span className="inline-flex items-center gap-2 rounded-xl border border-[#0e8a85]/25 bg-[#0e8a85]/10 px-3 py-1.5 text-xs font-bold text-[#0b6f6b]"><Layers size={13} /><b className="text-sm font-extrabold text-slate-800">{totalMasters}</b>masters</span>
            <span className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-600"><Database size={13} /><b className="text-sm font-extrabold text-slate-800">{totalRecords.toLocaleString()}</b>records</span>
          </div>
          <div className="flex gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1">
            {[['cards', LayoutGrid, 'Cards'], ['rows', List, 'Rows']].map(([mode, Ic, label]) => (
              <button key={mode} onClick={() => switchView(mode)} title={`${label} view`} className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-bold transition-all ${viewMode === mode ? 'bg-[#173567] text-white shadow-sm' : 'text-slate-500 hover:bg-white hover:text-[#13234f]'}`}>
                <Ic className="h-3.5 w-3.5" /><span className="hidden sm:inline">{label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Group tabs */}
      <div className="mst-in flex max-w-full gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" style={{ animationDelay: '60ms' }}>
        {[{ category: 'ALL', items: { length: totalMasters } }, ...categoriesWithCounts].map((cat) => {
          const active = group === cat.category;
          return (
            <button key={cat.category} onClick={() => setGroup(cat.category)}
              className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-bold transition-all ${active ? 'border-[#173567] bg-[#173567] text-white shadow-sm' : 'border-slate-200 bg-white text-slate-600 hover:border-[#0e8a85]/40 hover:text-[#13234f]'}`}>
              {cat.category === 'ALL' ? 'All masters' : title(cat.category)}
              <span className={`rounded-full px-1.5 py-px text-[10px] font-extrabold ${active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'}`}>{cat.items.length}</span>
            </button>
          );
        })}
      </div>

      {/* Sections */}
      {countsLoading ? <div className="card"><PageLoader label="Loading master data…" minHeight="min-h-[420px]" /></div> : <div className="space-y-5">
        {filtered.map((cat, ci) => {
          const records = cat.items.reduce((n, i) => n + Number(i.count || 0), 0);
          return (
            <section key={cat.category} className="mst-in" style={{ animationDelay: `${100 + ci * 60}ms` }}>
              <div className="mb-2 flex items-center gap-2.5">
                <h2 className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#13234f]">{cat.category}</h2>
                <span className="rounded-full bg-slate-100 px-2 py-px text-[10px] font-extrabold text-slate-500">{cat.items.length}</span>
                <span className="text-[11px] font-medium text-slate-400">{records.toLocaleString()} records</span>
                <span className="h-px flex-1 bg-slate-200" />
              </div>

              {viewMode === 'cards' && (
                <div className="grid grid-cols-1 gap-2.5 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 min-[1600px]:grid-cols-5">
                  {cat.items.map((item, i) => (
                    <button key={item.label} onClick={() => handleNavigate(item.path)}
                      className="mst-in group relative flex min-w-0 items-center gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-left shadow-[0_1px_2px_rgba(15,23,42,.04)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#0e8a85]/50 hover:shadow-md"
                      style={{ animationDelay: `${140 + ci * 60 + i * 20}ms` }}>
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-[#0e8a85]/10 text-[#0e8a85] transition-colors duration-200 group-hover:bg-[#0e8a85] group-hover:text-white"><item.icon className="h-[18px] w-[18px]" strokeWidth={2.1} /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13.5px] font-bold text-[#13234f]">{item.label}</span>
                        <span className="block truncate text-[11.5px] text-slate-400" title={item.desc}>{item.desc}</span>
                      </span>
                      <span className="flex shrink-0 flex-col items-end gap-0.5">
                        <span className="min-w-[26px] rounded-md bg-slate-100 px-1.5 py-0.5 text-center text-[11px] font-extrabold text-slate-700">{item.count}</span>
                        <ChevronRight className="h-3.5 w-3.5 text-slate-300 transition-all duration-200 group-hover:translate-x-0.5 group-hover:text-[#0e8a85]" />
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {viewMode === 'rows' && (
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_1px_3px_rgba(15,23,42,.05)]">
                  {cat.items.map((item, idx) => (
                    <button key={item.label} onClick={() => handleNavigate(item.path)}
                      className="mst-in group flex w-full items-center gap-3 border-b border-slate-100 px-4 py-2 text-left transition-colors last:border-b-0 hover:bg-[#0e8a85]/[0.04]" style={{ animationDelay: `${120 + idx * 25}ms` }}>
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#0e8a85]/10 text-[#0e8a85]"><item.icon className="h-4 w-4" strokeWidth={2.1} /></span>
                      <span className="flex-1 truncate text-[13px] font-bold text-slate-800">{item.label}</span>
                      <span className="hidden flex-1 truncate text-xs text-slate-400 md:block">{item.desc}</span>
                      <span className="min-w-[28px] shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-center text-[11px] font-extrabold text-slate-700">{item.count}</span>
                      <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-300 transition-all group-hover:translate-x-0.5 group-hover:text-[#0e8a85]" />
                    </button>
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>}

      {!countsLoading && filtered.length === 0 && (
        <div className="py-12 text-center text-sm text-slate-400">No masters found for &quot;{search}&quot;</div>
      )}
    </div>
  );
}
