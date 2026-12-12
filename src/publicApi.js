const BASE_URL = String(import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');
const TOKEN_KEY = 'tripnest_customer_token';
const safe = (fn, fallback) => { try { return fn(); } catch { return fallback; } };

export const getCustomerToken = () => safe(() => localStorage.getItem(TOKEN_KEY), null);
export const setCustomerToken = (token) => safe(() => localStorage.setItem(TOKEN_KEY, token));
export const clearCustomerToken = () => safe(() => localStorage.removeItem(TOKEN_KEY));

export async function publicApi(path, { method = 'GET', body, auth = false } = {}) {
  const headers = new Headers();
  if (body !== undefined) headers.set('Content-Type', 'application/json');
  const token = getCustomerToken();
  if (auth && token) headers.set('Authorization', `Bearer ${token}`);
  const response = await fetch(`${BASE_URL}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  const payload = (response.headers.get('content-type') || '').includes('application/json') ? await response.json() : null;
  if (!response.ok) {
    const error = new Error(payload?.message || 'Something went wrong. Please try again.');
    error.status = response.status;
    throw error;
  }
  return payload;
}

export const catalogApi = (type) => publicApi(`/catalog${type ? `?type=${encodeURIComponent(type)}` : ''}`);
export const websiteContent = () => publicApi('/site-content');
export const registerCustomer = (body) => publicApi('/public/auth/register', { method: 'POST', body });
export const loginCustomer = (body) => publicApi('/public/auth/login', { method: 'POST', body });
export const customerMe = () => publicApi('/public/me', { auth: true });
export const updateCustomerProfile = (body) => publicApi('/public/me', { method: 'PUT', body, auth: true });
export const customerBookings = () => publicApi('/public/bookings', { auth: true });
export const createCustomerBooking = (body) => publicApi('/public/bookings', { method: 'POST', body, auth: true });
