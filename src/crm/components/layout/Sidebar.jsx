import React, { useEffect, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, MessageSquare, FileText, BookOpen, Settings2, BarChart3, Database, FolderOpen,
  Wallet, Plane, BedDouble, Receipt, ClipboardList, X, LogOut, Plus, Clock3, Globe2, UsersRound, ChevronDown,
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
      { to: '/app/tour-itinerary-voucher', icon: Plane, label: 'Tour Itinerary Voucher' },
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
      { to: '/app/website-content', icon: Globe2, label: 'Website Content' },
      { to: '/app/customer-master', icon: UsersRound, label: 'Customer Master' },
      { to: '/app/settings', icon: Settings2, label: 'Settings' },
    ],
  },
];

/* ───────────────────────── nav item ───────────────────────── */
function NavItem({ to, icon: Icon, label, end = false, collapsed, onClick, color = '#22c3a6' }) {
  return (
    <NavLink
      to={to}
      end={end}
      onClick={onClick}
      title={collapsed ? label : undefined}
      className={({ isActive }) => `
        group relative mx-2 flex items-center gap-2 rounded-lg transition-all duration-150
        ${collapsed ? 'justify-center px-0 py-1' : 'px-1.5 py-[3px]'}
        ${isActive ? 'bg-gradient-to-r from-[#0e8a85] to-[#0e8a85]/25 text-white shadow-[0_4px_14px_-6px_rgba(34,195,166,.8)]' : 'text-white hover:bg-white/[.09]'}
      `}
    >
      {({ isActive }) => (
        <>
          {isActive && !collapsed && <span className="absolute -left-2 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-[#22c3a6]" />}
          <span className="grid h-[22px] w-[22px] flex-shrink-0 place-items-center rounded-md" style={{ background: isActive ? 'rgba(255,255,255,.2)' : `${color}26`, color: isActive ? '#fff' : color }}><Icon className="h-[13.5px] w-[13.5px]" strokeWidth={2.2} /></span>
          {!collapsed && <span className={`truncate text-[12px] leading-tight antialiased ${isActive ? 'font-bold' : 'font-semibold'}`}>{label}</span>}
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

const STORE_KEY = 'tripnest.sidebar.sections';
const sectionHasRoute = (section, pathname) => section.items.some((item) => pathname === item.to || pathname.startsWith(`${item.to}/`));

/** Collapsible section: header toggles the item list (animated); in icon-only mode it becomes a thin divider. */
function Section({ section, open, active, collapsed, onToggle, children }) {
  if (collapsed) return <><div className="mx-4 my-2 h-px bg-white/10" /><div className="space-y-0.5">{children}</div></>;
  return (
    <div className="mt-1">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="group mx-2 flex w-[calc(100%-1rem)] items-center gap-2 rounded-md px-2 py-1 text-left"
      >
        <span className="text-[9.5px] font-extrabold uppercase tracking-[0.14em] group-hover:brightness-125" style={{ color: section.color }}>{section.label}</span>
        {!open && active && <span className="h-1.5 w-1.5 rounded-full bg-[#22c3a6]" title="Current page is in this section" />}
        <span className="h-px flex-1 bg-white/[.07]" />
        <ChevronDown className={`h-3.5 w-3.5 shrink-0 text-white/60 transition-transform duration-200 group-hover:text-white ${open ? '' : '-rotate-90'}`} />
      </button>
      <div className={`grid transition-[grid-template-rows] duration-200 ease-out ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
        <div className="overflow-hidden"><div className="space-y-px">{children}</div></div>
      </div>
    </div>
  );
}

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
    <div className="rounded-xl border border-white/10 bg-white/[.06] p-2">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-[0.16em] text-white/80"><Clock3 className="h-2.5 w-2.5" /> Bangkok</div>
          <div className="mt-0.5 flex items-baseline gap-1 tabular-nums text-white"><span className="text-[20px] font-extrabold leading-none">{hhmm}</span><span className="text-[10px] font-bold text-white/80">{ampm}</span></div>
          <div className="mt-0.5 text-[10.5px] text-white/80">{date}</div>
        </div>
        <div className="flex flex-col gap-1.5">
          <button type="button" onClick={() => go('/app/queries/new')} className="inline-flex h-6 items-center justify-center gap-1 rounded-md bg-[#0e8a85] px-2.5 text-[10.5px] font-bold text-white transition hover:bg-[#12a29c]"><Plus className="h-3 w-3" strokeWidth={3} /> Query</button>
          <button type="button" onClick={() => go('/app/quotations/new')} className="inline-flex h-6 items-center justify-center gap-1 rounded-md border border-white/15 px-2.5 text-[10.5px] font-bold text-white/80 transition hover:bg-white/10"><Plus className="h-3 w-3" strokeWidth={3} /> Quote</button>
        </div>
      </div>
    </div>
  );
}

/* ───────────────────────── Sidebar ───────────────────────── */
export default function Sidebar({ mobileOpen, onMobileClose }) {
  const { sidebarCollapsed } = useApp();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const collapsed = sidebarCollapsed;

  // Which sections are expanded. Remembered between visits; the section that
  // contains the current page is always opened so you never lose your place.
  const [openMap, setOpenMap] = useState(() => {
    try { const saved = JSON.parse(localStorage.getItem(STORE_KEY)); if (saved && typeof saved === 'object') return saved; } catch { /* ignore */ }
    return Object.fromEntries(SECTIONS.map((section) => [section.key, true]));
  });
  useEffect(() => {
    const current = SECTIONS.find((section) => sectionHasRoute(section, pathname));
    if (current && openMap[current.key] === false) setOpenMap((map) => ({ ...map, [current.key]: true }));
  }, [pathname]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { try { localStorage.setItem(STORE_KEY, JSON.stringify(openMap)); } catch { /* ignore */ } }, [openMap]);
  const toggle = (key) => setOpenMap((map) => ({ ...map, [key]: map[key] === false }));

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
          ${collapsed ? 'w-14' : 'w-[196px]'}
          ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}
        style={{ background: 'linear-gradient(180deg, #16295c 0%, #0f1c42 55%, #0b2b45 100%)', boxShadow: '4px 0 24px rgba(0,0,0,0.35)' }}
      >
        {/* Brand */}
        <div className={`flex h-12 flex-shrink-0 items-center ${collapsed ? 'justify-center' : 'justify-between px-3'}`} style={{ borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
          <div
            role="link"
            tabIndex={0}
            title="Dashboard"
            onClick={() => navigate('/app/dashboard')}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && navigate('/app/dashboard')}
            className="flex cursor-pointer select-none items-center gap-2.5 transition-opacity hover:opacity-90"
          >
            <img src={LogoTransparent} alt="TripNest" className="h-8 w-8 rounded-lg bg-white object-contain p-0.5 shadow-md" />
            {!collapsed && (
              <div className="flex flex-col justify-center">
                <span className="text-[14px] font-extrabold leading-none tracking-tight text-white">TripNest</span>
                <span className="mt-1 text-[9px] font-bold leading-none tracking-[0.16em] text-[#22c3a6]">CRM · THAILAND</span>
              </div>
            )}
          </div>
          {mobileOpen && <button onClick={onMobileClose} className="text-sky-200/60 hover:text-white lg:hidden"><X className="h-5 w-5" /></button>}
        </div>

        {/* Navigation */}
        <nav className={`hide-scrollbar relative flex-1 py-1.5 ${collapsed ? 'overflow-visible' : 'overflow-y-auto'}`} style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
          <div className="pt-1"><NavItem {...DASHBOARD} collapsed={collapsed} onClick={onMobileClose} /></div>

          {SECTIONS.map((section) => (
            <Section key={section.key} section={section} collapsed={collapsed} open={openMap[section.key] !== false} active={sectionHasRoute(section, pathname)} onToggle={() => toggle(section.key)}>
              {section.items.map((item) => (
                <NavItem key={item.to} {...item} color={section.color} collapsed={collapsed} onClick={onMobileClose} />
              ))}
            </Section>
          ))}
        </nav>

        {/* Bottom: clock + profile */}
        <div className="flex-shrink-0">
          {!collapsed && (
            <div className="hidden px-2 pb-2 [@media(min-height:820px)]:block">
              <ThaiClock onNavigate={onMobileClose} />
            </div>
          )}

          <div className={`relative flex items-center ${collapsed ? 'justify-center p-2' : 'justify-between gap-1.5 px-2.5 py-1.5'}`} style={{ borderTop: '1px solid rgba(255,255,255,0.07)', background: 'rgba(0,0,0,0.16)' }}>
            {!collapsed ? (
              <>
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="grid h-7 w-7 flex-shrink-0 place-items-center rounded-full text-[12px] font-extrabold text-white ring-2 ring-white/15" style={{ background: 'linear-gradient(135deg,#22c3a6,#0e8a85)', boxShadow: '0 4px 12px rgba(14,138,133,.45)' }}>
                    {user?.name?.charAt(0).toUpperCase() || 'A'}
                  </div>
                  <div className="flex min-w-0 flex-col leading-tight">
                    <span className="truncate text-[12.5px] font-bold text-white">{user?.name || 'Admin'}</span>
                    <span className="truncate text-[10.5px] font-medium capitalize text-white/80">{user?.role || 'Administrator'}</span>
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
