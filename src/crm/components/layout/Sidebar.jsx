import React, { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, MessageSquare, FileText, BookOpen, Settings2, BarChart3, Database, FolderOpen,
  Wallet, Plane, BedDouble, Receipt, ClipboardList, X, LogOut, Plus, Clock3,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import LogoTransparent from '../../assets/icon-dark.png';

/* ───────────────────────── navigation model ───────────────────────── */
const DASHBOARD = { to: '/app/dashboard', icon: LayoutDashboard, label: 'Dashboard' };

const SECTIONS = [
  {
    key: 'sales', label: 'Sales', color: '#22c3a6',
    items: [
      { to: '/app/queries', icon: MessageSquare, label: 'Queries' },
      { to: '/app/quotations', icon: FileText, label: 'Quotations' },
      { to: '/app/bookings', icon: BookOpen, label: 'Bookings' },
    ],
  },
  {
    key: 'ops', label: 'Operations', color: '#38bdf8',
    items: [
      { to: '/app/operations/tour-master-sheet', icon: ClipboardList, label: 'Tour Master Sheet' },
      { to: '/app/operations/hotel-reservation', icon: BedDouble, label: 'Hotel Reservation' },
    ],
  },
  {
    key: 'finance', label: 'Finance', color: '#fbbf24',
    items: [
      { to: '/app/accounts', icon: Wallet, label: 'Accounts', end: true },
      { to: '/app/accounts/invoices-payments', icon: Receipt, label: 'Invoices & Payments' },
      { to: '/app/reports', icon: BarChart3, label: 'Reports' },
    ],
  },
  {
    key: 'manage', label: 'Manage', color: '#a78bfa',
    items: [
      { to: '/app/documents', icon: FolderOpen, label: 'Documents' },
      { to: '/app/masters', icon: Database, label: 'Masters' },
      { to: '/app/settings', icon: Settings2, label: 'Settings' },
    ],
  },
];

/* ───────────────────────── nav item ───────────────────────── */
function NavItem({ to, icon: Icon, label, color = '#22c3a6', end = false, collapsed, onClick }) {
  return (
    <NavLink
      to={to}
      end={end}
      onClick={onClick}
      title={collapsed ? label : undefined}
      className={({ isActive }) => `
        group relative mx-2 flex items-center gap-2.5 rounded-xl transition-all duration-200
        ${collapsed ? 'justify-center px-0 py-1.5' : 'px-2 py-[5px]'}
        ${isActive ? 'bg-white/[.09] text-white' : 'text-[#c3d0ea] hover:bg-white/[.06] hover:text-white'}
      `}
    >
      {({ isActive }) => (
        <>
          {isActive && <span className="absolute -left-2 top-1.5 bottom-1.5 w-[3px] rounded-r-full" style={{ background: color, boxShadow: `0 0 10px ${color}` }} />}
          <span
            className="grid h-[26px] w-[26px] flex-shrink-0 place-items-center rounded-lg transition-all duration-200 group-hover:scale-105"
            style={isActive
              ? { background: 'rgba(255,255,255,0.14)', color: '#ffffff' }
              : { background: `${color}1f`, color }}
          >
            <Icon className="h-[14px] w-[14px]" strokeWidth={2.4} />
          </span>
          {!collapsed && <span className={`truncate text-[13px] leading-none antialiased ${isActive ? 'font-bold' : 'font-semibold'}`}>{label}</span>}
          {collapsed && (
            <span className="pointer-events-none absolute left-[calc(100%+10px)] z-[100] hidden items-center whitespace-nowrap group-hover:flex">
              <span className="relative z-10 -mr-1.5 h-2.5 w-2.5 rotate-45 rounded-[1.5px] bg-[#0e8a85]" />
              <span className="relative z-0 rounded-md border border-white/5 bg-[#0b1633] py-1 pl-3 pr-2.5 text-[11.5px] font-semibold tracking-wide text-white shadow-xl">{label}</span>
            </span>
          )}
        </>
      )}
    </NavLink>
  );
}

const SectionLabel = ({ children, collapsed }) => (
  collapsed
    ? <div className="mx-4 my-2 h-px bg-white/10" />
    : (
      <div className="mt-3.5 mb-1 flex items-center gap-2 px-4">
        <span className="text-[9.5px] font-extrabold uppercase tracking-[0.18em] text-sky-200/45">{children}</span>
        <span className="h-px flex-1 bg-gradient-to-r from-white/10 to-transparent" />
      </div>
    )
);

/* ───────────────────────── Bangkok clock + quick create ───────────────────────── */
function ThaiClock({ onNavigate }) {
  const navigate = useNavigate();
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 20000);
    return () => clearInterval(t);
  }, []);
  const time = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Asia/Bangkok' }).formatToParts(now);
  const hhmm = time.filter((p) => p.type === 'hour' || p.type === 'minute' || p.type === 'literal').map((p) => p.value).join('');
  const ampm = time.find((p) => p.type === 'dayPeriod')?.value || '';
  const date = new Intl.DateTimeFormat('en-US', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Asia/Bangkok' }).format(now);
  const go = (to) => { navigate(to); onNavigate?.(); };

  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/10 p-3" style={{ background: 'linear-gradient(135deg, #0e8a85 0%, #0f5f7a 55%, #1b2f6b 100%)' }}>
      <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 200 100" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 70 C 40 50, 70 90, 110 68 S 170 48, 200 62 L200 100 L0 100 Z" fill="rgba(255,255,255,.07)" />
        <path d="M0 82 C 50 66, 80 96, 120 80 S 175 66, 200 76 L200 100 L0 100 Z" fill="rgba(255,255,255,.06)" />
      </svg>
      <div className="relative flex items-start justify-between">
        <div>
          <div className="flex items-center gap-1 text-[9px] font-extrabold uppercase tracking-[0.18em] text-white/65"><Clock3 className="h-2.5 w-2.5" /> Bangkok time</div>
          <div className="mt-1 flex items-baseline gap-1 tabular-nums text-white">
            <span className="text-[22px] font-extrabold leading-none tracking-tight">{hhmm}</span>
            <span className="text-[10px] font-bold text-white/70">{ampm}</span>
          </div>
          <div className="mt-1 text-[10.5px] font-medium text-white/70">{date}</div>
        </div>
        <span className="grid h-8 w-8 place-items-center rounded-xl bg-white/15 text-white backdrop-blur"><Plane className="h-4 w-4 rotate-45" /></span>
      </div>
      <div className="relative mt-2.5 grid grid-cols-2 gap-1.5">
        <button type="button" onClick={() => go('/app/queries/new')} className="inline-flex h-7 items-center justify-center gap-1 rounded-lg bg-white text-[10.5px] font-extrabold text-[#13234f] shadow-md transition hover:-translate-y-0.5"><Plus className="h-3 w-3" strokeWidth={3} /> Query</button>
        <button type="button" onClick={() => go('/app/quotations/new')} className="inline-flex h-7 items-center justify-center gap-1 rounded-lg border border-white/25 bg-white/10 text-[10.5px] font-extrabold text-white transition hover:bg-white/20"><Plus className="h-3 w-3" strokeWidth={3} /> Quote</button>
      </div>
    </div>
  );
}

/* ───────────────────────── Sidebar ───────────────────────── */
export default function Sidebar({ mobileOpen, onMobileClose }) {
  const { sidebarCollapsed } = useApp();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const collapsed = sidebarCollapsed;

  const handleLogout = () => {
    logout();
    window.location.assign('/login');
  };

  return (
    <>
      {mobileOpen && <div className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm lg:hidden" onClick={onMobileClose} />}

      <aside
        className={`
          fixed left-0 top-0 z-50 flex h-full flex-col transition-all duration-300 ease-in-out
          ${collapsed ? 'w-14' : 'w-52'}
          ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}
        style={{ background: 'linear-gradient(180deg, #13234f 0%, #0f1c42 100%)', boxShadow: '4px 0 24px rgba(0,0,0,0.35)' }}
      >
        {/* Brand */}
        <div className={`flex h-14 flex-shrink-0 items-center ${collapsed ? 'justify-center' : 'justify-between px-3.5'}`} style={{ borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
          <div
            role="link"
            tabIndex={0}
            title="Dashboard"
            onClick={() => navigate('/app/dashboard')}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && navigate('/app/dashboard')}
            className="flex cursor-pointer select-none items-center gap-2.5 transition-opacity hover:opacity-90"
          >
            <img src={LogoTransparent} alt="TripNest" className="h-9 w-9 rounded-xl bg-white object-contain p-0.5 shadow-md" />
            {!collapsed && (
              <div className="flex flex-col justify-center">
                <span className="text-[15px] font-extrabold leading-none tracking-tight text-white">TripNest</span>
                <span className="mt-1 text-[9.5px] font-bold leading-none tracking-[0.2em] text-[#22c3a6]">CRM · THAILAND</span>
              </div>
            )}
          </div>
          {mobileOpen && <button onClick={onMobileClose} className="text-sky-200/60 hover:text-white lg:hidden"><X className="h-5 w-5" /></button>}
        </div>

        {/* Navigation */}
        <nav className={`hide-scrollbar relative flex-1 py-2 ${collapsed ? 'overflow-visible' : 'overflow-y-auto'}`} style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
          <NavItem {...DASHBOARD} color="#22c3a6" collapsed={collapsed} onClick={onMobileClose} />

          {SECTIONS.map((section) => (
            <div key={section.key}>
              <SectionLabel collapsed={collapsed}>{section.label}</SectionLabel>
              <div className="space-y-0.5">
                {section.items.map((item) => (
                  <NavItem key={item.to} {...item} color={section.color} collapsed={collapsed} onClick={onMobileClose} />
                ))}
              </div>
            </div>
          ))}
        </nav>

        {/* Bottom: clock + profile */}
        <div className="flex-shrink-0">
          {!collapsed && (
            <div className="hidden px-2.5 pb-2.5 [@media(min-height:800px)]:block">
              <ThaiClock onNavigate={onMobileClose} />
            </div>
          )}

          <div className={`relative flex items-center ${collapsed ? 'justify-center p-2' : 'justify-between gap-2 px-3 py-2.5'}`} style={{ borderTop: '1px solid rgba(255,255,255,0.07)', background: 'rgba(0,0,0,0.16)' }}>
            {!collapsed ? (
              <>
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="grid h-9 w-9 flex-shrink-0 place-items-center rounded-full text-[15px] font-extrabold text-white ring-2 ring-white/15" style={{ background: 'linear-gradient(135deg,#22c3a6,#0e8a85)', boxShadow: '0 4px 12px rgba(14,138,133,.45)' }}>
                    {user?.name?.charAt(0).toUpperCase() || 'A'}
                  </div>
                  <div className="flex min-w-0 flex-col leading-tight">
                    <span className="truncate text-[12.5px] font-bold text-white">{user?.name || 'Admin'}</span>
                    <span className="truncate text-[10.5px] font-medium capitalize text-sky-100/60">{user?.role || 'Administrator'}</span>
                  </div>
                </div>
                <button onClick={handleLogout} className="grid h-8 w-8 flex-shrink-0 place-items-center rounded-xl border border-white/15 text-sky-100/80 transition-all hover:border-rose-300/40 hover:bg-rose-400/10 hover:text-rose-200" title="Logout">
                  <LogOut className="h-4 w-4" />
                </button>
              </>
            ) : (
              <button onClick={handleLogout} className="grid h-8 w-8 place-items-center rounded-lg text-sky-100/70 transition-all hover:bg-white/10 hover:text-rose-300" title="Logout">
                <LogOut className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}
