import React from 'react';
import Logo from '../../assets/icon-dark.png';

/** TripNest mark inside a thin turning ring. The one loading symbol used across the CRM. */
export function LoaderMark({ size = 60 }) {
  return (
    <span className="relative grid place-items-center" style={{ width: size, height: size }}>
      <span className="crm-loader-ring absolute inset-0 rounded-full bg-white border-[3px] border-[#d9e6ea] border-t-[#0e8a85]" />
      <img src={Logo} alt="" className="relative object-contain" style={{ width: size * 0.62, height: size * 0.62 }} />
    </span>
  );
}

/**
 * Loader for a table, card or panel that is waiting for its first response.
 * It appears after a short pause, so a quick response never makes it flash.
 */
export default function PageLoader({ label = 'Loading records…', minHeight = 'min-h-[260px]' }) {
  return (
    <div className={`${minHeight} crm-loader-in flex flex-col items-center justify-center gap-3`} role="status" aria-live="polite">
      <LoaderMark />
      <span className="text-[12.5px] font-semibold text-slate-500">{label}</span>
    </div>
  );
}

/** Covers the page area on its first load only. Solid, so nothing half-loaded shows through. */
export function PageCover() {
  return (
    <div className="sticky top-0 z-30 h-0">
      <div className="absolute inset-x-0 top-0 h-[calc(100vh-56px)] bg-[#f4f8fb]"><PageLoader label="Loading…" minHeight="h-full" /></div>
    </div>
  );
}

/** Thin line under the top bar while already visible data is refreshed. The page stays usable. */
export function RefreshBar() {
  return <div className="crm-loader-in sticky top-0 z-30 h-0" role="status" aria-label="Refreshing"><div className="absolute inset-x-0 top-0 h-[2px] overflow-hidden"><div className="crm-refresh-bar h-full w-1/4 rounded-full bg-[#0e8a85]" /></div></div>;
}
