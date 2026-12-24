import { useSyncExternalStore } from 'react';

// One display currency shared by the top bar and the dashboard.
const KEY = 'tripnest_crm_currency';
let current = (() => { try { return localStorage.getItem(KEY) || 'THB'; } catch { return 'THB'; } })();
const listeners = new Set();

export function setDisplayCurrency(code) {
  current = code;
  try { localStorage.setItem(KEY, code); } catch { /* private mode */ }
  listeners.forEach((listener) => listener());
}

export function useDisplayCurrency() {
  const code = useSyncExternalStore((listener) => { listeners.add(listener); return () => listeners.delete(listener); }, () => current);
  return [code, setDisplayCurrency];
}
