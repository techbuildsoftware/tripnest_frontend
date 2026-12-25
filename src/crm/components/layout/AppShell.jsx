import React, { useState, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Navbar from './Navbar';
import { useApp } from '../../context/AppContext';
import { useTimeZone } from '../../context/TimezoneContext';
import GlobalSearch from '../ui/GlobalSearch';
import { PageCover, RefreshBar } from '../ui/PageLoader';

export default function AppShell() {
  const { sidebarCollapsed, searchOpen, setSearchOpen, dataLoading, dataRefreshing } = useApp();
  const { timeZone } = useTimeZone();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const main = document.getElementById('main-scroll');
    if (main) {
      main.scrollTop = 0;
    }
  }, [location.pathname]);

  return (
    <div className="flex h-screen bg-background overflow-hidden" data-display-timezone={timeZone}>

      <div className="no-print">
        <Sidebar mobileOpen={mobileOpen} onMobileClose={() => setMobileOpen(false)} />
      </div>

      <div className={`flex flex-col flex-1 min-w-0 transition-all duration-300 ${sidebarCollapsed ? 'lg:ml-14' : 'lg:ml-[196px]'}`}>
        <div className="no-print">
          <Navbar onMenuClick={() => setMobileOpen(true)} />
        </div>
        <main id="main-scroll" className="flex-1 overflow-y-auto overflow-x-hidden min-w-0 relative">
          {dataLoading ? <PageCover /> : dataRefreshing && <RefreshBar />}
          <div key={location.pathname} className="crm-page-enter"><Outlet /></div>
        </main>
      </div>

      {searchOpen && <GlobalSearch onClose={() => setSearchOpen(false)} />}
    </div>
  );
}
