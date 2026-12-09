import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Plane, Users, Hotel as HotelIcon, ListChecks, CalendarDays, Image as ImageIcon, Building2, Wallet, Eye,
  Save, Download, RotateCcw, Plus, Trash2, Upload, ChevronUp, ChevronDown, GripVertical, AlertTriangle, Package,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { apiClient } from '../../lib/api';
import { downloadPdfFromElement } from '../../lib/directPdfDownload';
import aKoh from '../../assets/thailand_kohsamui.jpg';
import aPhuket from '../../assets/thailand_phuket.jpg';
import aPhiphi from '../../assets/thailand_phiphi.jpg';
import aKrabi from '../../assets/thailand_krabi.jpg';
import aBangkok from '../../assets/thailand_bangkok.jpg';
import aHotel from '../../assets/tour_hotel.jpg';
import aTransfer from '../../assets/tour_transfers.jpg';
import aBbExt from '../../assets/balihai-bay-exterior.jpg';
import aBbRoom from '../../assets/balihai-bay-room.jpg';
import aLogo from '../../assets/tripnest-voucher-logo.png';

// Bundled photos used as defaults. Saved vouchers keep a short "asset:<name>" token instead of the build-specific file URL.
const ASSETS = { koh: aKoh, phuket: aPhuket, phiphi: aPhiphi, krabi: aKrabi, bangkok: aBangkok, hotel: aHotel, transfer: aTransfer, logo: aLogo, bbext: aBbExt, bbroom: aBbRoom };
const resolveSrc = (v) => (typeof v === 'string' && v.startsWith('asset:') ? ASSETS[v.slice(6)] || '' : v);

const NAVY = '#13234f';
const NAVY2 = '#173567';
const TEAL = '#0e8a85';
const GOLD = '#c9a24b';
const SETTINGS_KEY = 'tourItineraryVoucher';

const uid = () => Math.random().toString(36).slice(2, 9);
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const parseISO = (iso) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])) : null; };
const toISO = (dt) => dt.toISOString().slice(0, 10);
const addDays = (iso, n) => { const d = parseISO(iso); if (!d) return ''; d.setUTCDate(d.getUTCDate() + n); return toISO(d); };
const diffDays = (a, b) => { const x = parseISO(a); const y = parseISO(b); return x && y ? Math.round((y - x) / 864e5) : 0; };
const fmtDate = (iso) => { const d = parseISO(iso); return d ? `${String(d.getUTCDate()).padStart(2, '0')} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}` : ''; };
const num = (v) => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
const money = (n, cur = 'THB') => `${Math.round(num(n)).toLocaleString('en-IN')} ${cur}`;

const WM = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/';
// Real photos from Wikimedia Commons (freely licensed). They are copied into the voucher as data URLs on first load so the PDF can render them.
const PHOTO = {
  cover: `${WM}0/0c/Playa_Maya%2C_Ko_Phi_Phi%2C_Tailandia%2C_2013-08-19%2C_DD_18.JPG/1920px-Playa_Maya%2C_Ko_Phi_Phi%2C_Tailandia%2C_2013-08-19%2C_DD_18.JPG`,
  pool: `${WM}b/be/DZ6_3557_Sun-drenched_poolside_palms_overlooking_the_calm_blue_sea_at_Klaeng_Kachet_Rayong_-_a_perfect_tropical_escape.jpg/960px-DZ6_3557_Sun-drenched_poolside_palms_overlooking_the_calm_blue_sea_at_Klaeng_Kachet_Rayong_-_a_perfect_tropical_escape.jpg`,
  yacht: `${WM}a/ad/Sunset_at_sea_with_catamaran._Thailand.jpg/960px-Sunset_at_sea_with_catamaran._Thailand.jpg`,
  beach: `${WM}d/dc/Ile_de_Koh_Larn_%28Ile_de_corail%29.jpg/960px-Ile_de_Koh_Larn_%28Ile_de_corail%29.jpg`,
  sight: `${WM}e/ea/Sanctuary_of_Truth_001.JPG/960px-Sanctuary_of_Truth_001.JPG`,
  buddha: `${WM}3/3e/Big_Buddha_in_Pattaya.jpg/960px-Big_Buddha_in_Pattaya.jpg`,
  leisure: `${WM}2/25/Pattaya_Beach%2C_Trees%2C_Thailand.jpg/960px-Pattaya_Beach%2C_Trees%2C_Thailand.jpg`,
  khao: `${WM}3/3f/Colline_de_Khao_Phra_Tamnak%2C_Pattaya_%282016%29.jpg/960px-Colline_de_Khao_Phra_Tamnak%2C_Pattaya_%282016%29.jpg`,
  skyline: `${WM}2/20/Skyline_of_Pattaya_from_the_Pier_on_a_morning.jpg/960px-Skyline_of_Pattaya_from_the_Pier_on_a_morning.jpg`,
};
const COVER_URL = PHOTO.cover;
const DAY_IMG = ['asset:transfer', PHOTO.pool, PHOTO.yacht, PHOTO.beach, PHOTO.sight, 'asset:hotel', PHOTO.leisure, PHOTO.skyline];
const STAY = 'Overnight Stay';

const DEFAULTS = () => ({
  version: 6,
  pkg: {
    destination: 'Pattaya, Thailand', name: 'Pattaya Tour Package', nights: 7, days: 8,
    start: '2026-12-06', end: '2026-12-13', hotelName: 'Citrus Grande Hotel', hotelStay: '7 Nights', room: 'Deluxe Room with Balcony',
    meal: 'Breakfast Included', sharing: 'Single Sharing', pricePP: 19000, currency: 'THB',
    timingNote: 'Activity timings are proposed, not confirmed bookings.',
  },
  guests: [
    { id: uid(), name: 'Rahul Singhai', contact: '', email: '', passport: '', adults: 1, children: 0, primary: true },
    { id: uid(), name: 'Abhinet Jain', contact: '', email: '', passport: '', adults: 1, children: 0, primary: false },
    { id: uid(), name: 'Inder Dev', contact: '', email: '', passport: '', adults: 1, children: 0, primary: false },
  ],
  hotels: [
    {
      id: uid(), enabled: true, name: 'Citrus Grande Hotel Pattaya by Compass Hospitality', rating: '3.9',
      address: '579, Khao, Phra Tamnak, Pattaya City, Thailand',
      checkIn: '2026-12-06', checkOut: '2026-12-11', rooms: 3, adults: 3, roomType: 'Deluxe Room with Balcony', meal: 'Breakfast',
      bookingId: '', primaryGuest: 'Rahul Singhai', confirmation: '', image: PHOTO.khao, image2: 'asset:hotel',
    },
    {
      id: uid(), enabled: true, name: 'Balihai Bay', rating: '', address: '311/15 M.10, Nongprue, Banglamung, Pattaya 20150, Thailand',
      checkIn: '2026-12-11', checkOut: '2026-12-13', rooms: 3, adults: 6, roomType: 'Deluxe Room, Mountain View', meal: 'Breakfast',
      bookingId: 'NH70227536735568', primaryGuest: 'Rahul Singhai', confirmation: 'Pending – 24 hours before check-in',
      image: 'asset:bbext', image2: 'asset:bbroom',
    },
  ],
  inclusions: [
    { id: uid(), text: 'Airport Transfer', note: 'Included' }, { id: uid(), text: 'Private Pool Party', note: '07 Dec' }, { id: uid(), text: 'Yacht Party – Sharing', note: '08 Dec' },
    { id: uid(), text: 'Sina Beach Club', note: '09 Dec' }, { id: uid(), text: 'Sightseeing', note: '10 Dec' },
  ],
  days: [
    ['Arrival in Pattaya', [['', 'Airport Transfer'], ['', 'Hotel Check-in'], ['', 'Hotel: Citrus Grande Hotel'], ['', 'Room: Deluxe Room with Balcony'], ['', 'Breakfast Included'], ['', 'Overnight Stay in Pattaya']]],
    ['Private Pool Party', [['', 'Breakfast at Hotel'], ['12:00 PM', 'Private Pool Party (suggested time)'], ['', 'Leisure Time'], ['', STAY]]],
    ['Yacht Party', [['', 'Breakfast at Hotel'], ['03:00 PM – 04:00 PM', 'Yacht Party – Sharing (suggested time)'], ['', 'Leisure Time'], ['', STAY]]],
    ['Sina Beach Club', [['', 'Breakfast at Hotel'], ['12:00 PM', 'Visit Sina Beach Club (suggested time)'], ['', 'Beach Club Experience'], ['', STAY]]],
    ['Pattaya Sightseeing', [['', 'Breakfast at Hotel'], ['', 'Pattaya Sightseeing'], ['', 'Shopping & Leisure Time'], ['', STAY]]],
    ['Hotel Check-in / Check-out', [['', 'Breakfast at Hotel'], ['', 'Check-out from Citrus Grande (if second hotel booking is selected)'], ['', 'Transfer to Balihai Bay'], ['', 'Check-in at Balihai Bay'], ['', STAY]]],
    ['Leisure Day', [['', 'Breakfast at Hotel'], ['', 'Shopping & Personal Activities'], ['', 'Leisure Time'], ['', STAY]]],
    ['Check-out', [['', 'Breakfast at Hotel'], ['', 'Hotel Check-out'], ['', 'End of Tour Services']]],
  ].map(([title, items], i) => ({ id: uid(), date: addDays('2026-12-06', i), title, image: DAY_IMG[i], items: items.map(([time, text]) => ({ id: uid(), time, text })) })),
  images: { cover: COVER_URL, poolParty: PHOTO.pool, yachtParty: PHOTO.yacht, sinaBeach: PHOTO.beach, sightseeing: PHOTO.sight },
  agency: {
    name: 'TripNest Travel Tech Company Limited', address: '239/2 Moo 6, Nong Prue, Pattaya, Chonburi', phone: '+66 61 376 7464', email: 'tripnesttraveltech@gmail.com', website: 'www.tripnest.com', logo: 'asset:logo',
    terms: [
      'Activity timings are proposed and are confirmed only after the operator reconfirms them.',
      'Hotel confirmation numbers are shared 24 hours before check-in where not already issued.',
      'Check-in and check-out follow each hotel\'s own policy.',
      'A valid passport is required for every traveller.',
    ].join('\n'),
  },
  pricing: { guests: 3, additional: 0, discount: 0, advance: 0, guestsAuto: true },
});

const IMG_SLOTS = [
  ['poolParty', 'Private Pool Party'], ['yachtParty', 'Yacht Party'], ['sinaBeach', 'Sina Beach Club'], ['sightseeing', 'Sightseeing'],
];
const INCL_IMG = (text, images) => {
  const t = (text || '').toLowerCase();
  if (t.includes('airport') || t.includes('transfer')) return ASSETS.transfer;
  if (t.includes('pool')) return images.poolParty;
  if (t.includes('yacht')) return images.yachtParty;
  if (t.includes('sina') || t.includes('beach')) return images.sinaBeach;
  if (t.includes('sight')) return images.sightseeing;
  return '';
};

const calc = (d) => {
  const guestsN = d.pricing.guestsAuto ? d.guests.reduce((s, g) => s + num(g.adults) + num(g.children), 0) : num(d.pricing.guests);
  const base = num(d.pkg.pricePP) * guestsN;
  const total = base + num(d.pricing.additional) - num(d.pricing.discount);
  return { guestsN, base, total, balance: total - num(d.pricing.advance) };
};

const warnings = (d) => {
  const out = [];
  const en = d.hotels.filter((h) => h.enabled);
  const totalAdults = d.guests.reduce((s, g) => s + num(g.adults), 0);
  const kids = d.guests.reduce((s, g) => s + num(g.children), 0);
  en.forEach((h) => {
    const n = diffDays(h.checkIn, h.checkOut);
    if (n <= 0) out.push(`${h.name}: check-out must be after check-in.`);
    if (h.checkIn < d.pkg.start || h.checkOut > d.pkg.end) out.push(`${h.name}: stay dates fall outside the package dates.`);
    if (num(h.adults) !== totalAdults) out.push(`${h.name}: ${h.adults} adult(s) booked but ${totalAdults} adult guest(s) listed${kids ? ` (+${kids} child)` : ''}.`);
    if (d.pkg.hotelName && h.name.toLowerCase().includes(d.pkg.hotelName.toLowerCase().split(' ')[0]) && n !== num(d.pkg.nights)) {
      out.push(`Package says ${d.pkg.nights} night(s) at ${d.pkg.hotelName}, but this hotel is booked for ${n} night(s). Please confirm before sending.`);
    }
  });
  const sorted = [...en].sort((a, b) => a.checkIn.localeCompare(b.checkIn));
  sorted.slice(1).forEach((h, i) => {
    const p = sorted[i];
    if (p.checkOut > h.checkIn) out.push(`${p.name} and ${h.name} have overlapping dates.`);
    else if (p.checkOut < h.checkIn) out.push(`Gap between ${p.name} check-out and ${h.name} check-in.`);
  });
  const stayN = en.reduce((s, h) => s + Math.max(0, diffDays(h.checkIn, h.checkOut)), 0);
  if (en.length && stayN !== num(d.pkg.nights)) out.push(`Hotels cover ${stayN} night(s) but the package is ${d.pkg.nights} night(s).`);
  return out;
};

/* ───────────────────────── small form atoms ───────────────────────── */
const inp = 'h-8 w-full rounded-md border border-slate-200 bg-white px-2 text-[12px] text-slate-800 outline-none focus:border-[#0e8a85] focus:ring-1 focus:ring-[#0e8a85]/30';
const Field = ({ label, children, className = '' }) => (
  <label className={`block ${className}`}>
    <span className="mb-0.5 block text-[10px] font-semibold uppercase tracking-wide text-slate-500">{label}</span>
    {children}
  </label>
);
const TextIn = ({ value, onChange, type = 'text', ...rest }) => <input {...rest} type={type} value={value ?? ''} onChange={(e) => onChange(e.target.value)} className={inp} />;
const Btn = ({ children, onClick, tone = 'ghost', className = '', ...rest }) => {
  const tones = {
    ghost: 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50',
    teal: 'bg-[#0e8a85] text-white hover:bg-[#0e6f6b]',
    white: 'bg-white/10 text-white hover:bg-white/20 border border-white/20',
    gold: 'bg-[#c9a24b] text-[#13234f] hover:bg-[#d6b25f]',
    danger: 'border border-rose-200 bg-white text-rose-600 hover:bg-rose-50',
  };
  return <button type="button" onClick={onClick} {...rest} className={`inline-flex h-8 items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-3 text-[12px] font-semibold transition disabled:opacity-50 ${tones[tone]} ${className}`}>{children}</button>;
};
const Card = ({ title, action, children, className = '' }) => (
  <section className={`rounded-lg border border-slate-200 bg-white ${className}`}>
    {(title || action) && (
      <header className="flex items-center justify-between border-b border-slate-100 px-3 py-2">
        <h3 className="text-[12px] font-bold uppercase tracking-wide text-[#173567]">{title}</h3>{action}
      </header>
    )}
    <div className="p-3">{children}</div>
  </section>
);

const ImageSlot = ({ label, value: rawValue, onChange, hint }) => {
  const value = resolveSrc(rawValue);
  const isDefault = typeof rawValue === 'string' && rawValue.startsWith('asset:');
  const ref = useRef(null);
  const [busy, setBusy] = useState(false);
  const [broken, setBroken] = useState(false);
  useEffect(() => setBroken(false), [value]);
  const pick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!/^image\/(jpe?g|png|webp)$/i.test(file.type)) { toast.error('Only JPG, JPEG, PNG or WEBP images are allowed'); return; }
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('files', file);
      const res = await apiClient.upload('/uploads?folder=tour-voucher', fd);
      const url = res?.data?.[0]?.url;
      if (!url) throw new Error('Upload failed');
      onChange(url);
      toast.success(`${label} image saved`);
    } catch (err) { toast.error(err.message || 'Upload failed'); } finally { setBusy(false); }
  };
  return (
    <div className="flex items-center gap-2.5 rounded-md border border-slate-200 bg-white p-1.5">
      <div className="grid h-[46px] w-[68px] shrink-0 place-items-center overflow-hidden rounded bg-slate-100 text-slate-400">
        {value && !broken ? <img src={value} alt={label} onError={() => setBroken(true)} className="h-full w-full object-cover" /> : <ImageIcon className="h-4 w-4" />}
      </div>
      <div className="min-w-0 flex-1">
        <div className="truncate text-[12px] font-semibold text-slate-800">{label}</div>
        <div className="truncate text-[10.5px] text-slate-500">{broken ? 'Image could not load – upload a replacement' : value ? (isDefault ? 'Default photo – replace with your own' : 'Image added') : (hint || 'No image yet')}</div>
      </div>
      <input ref={ref} type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" className="hidden" onChange={pick} />
      <Btn tone="ghost" className="!h-7 !px-2" onClick={() => ref.current?.click()} disabled={busy}><Upload className="h-3 w-3" />{busy ? '…' : value ? 'Replace' : 'Upload'}</Btn>
      {value ? <Btn tone="danger" className="!h-7 !px-2" onClick={() => onChange('')}><Trash2 className="h-3 w-3" /></Btn> : null}
    </div>
  );
};

/* ───────────────────────── Voucher document (preview + PDF) ───────────────────────── */
// 630 x 891 is exactly 3 x 210mm by 3 x 297mm, so every page maps onto an A4 sheet with no rounding (no blank trailing page).
const PW = 630; const PH = 891;

const useImgOk = (src) => {
  const [ok, setOk] = useState(false);
  useEffect(() => {
    setOk(false);
    if (!src) return undefined;
    let live = true;
    const im = new window.Image();
    im.onload = () => live && setOk(true);
    im.onerror = () => live && setOk(false);
    im.src = src;
    return () => { live = false; };
  }, [src]);
  return ok;
};
const Fill = ({ src, style }) => <img src={src} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', display: 'block', ...style }} />;

function Page({ n, total, agency, children, dark = false }) {
  return (
    <div className="tiv-page" style={{ width: PW, height: PH, position: 'relative', overflow: 'hidden', background: '#fff', fontFamily: 'Inter, Segoe UI, Arial, sans-serif', color: '#1e293b', flex: 'none' }}>
      {!dark && (
        <>
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 30, background: NAVY, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              {agency.logo ? <span style={{ background: '#fff', borderRadius: 4, padding: '2px 5px', display: 'flex' }}><img src={agency.logo} alt="" style={{ height: 15, maxWidth: 50, objectFit: 'contain' }} /></span> : <span style={{ color: '#fff', fontSize: 9.5, fontWeight: 700, letterSpacing: 0.4 }}>{agency.name}</span>}
            </div>
            <span style={{ color: GOLD, fontSize: 7.5, fontWeight: 700, letterSpacing: 1.5, textTransform: 'uppercase' }}>Tour Itinerary Voucher</span>
          </div>
          <div style={{ position: 'absolute', top: 30, left: 0, right: 0, height: 2.5, background: `linear-gradient(90deg, ${TEAL}, ${GOLD})` }} />
        </>
      )}
      <div style={{ position: 'absolute', top: dark ? 0 : 42, bottom: dark ? 0 : 32, left: dark ? 0 : 24, right: dark ? 0 : 24, display: 'flex', flexDirection: 'column' }}>{children}</div>
      {!dark && (
        <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 24, background: '#f4f7fb', borderTop: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 24px', fontSize: 7.5, color: '#64748b' }}>
          <span>{[agency.phone, agency.email].filter(Boolean).join('   ·   ')}</span>
          <span style={{ fontWeight: 700, color: NAVY2 }}>Page {n} of {total}</span>
        </div>
      )}
    </div>
  );
}

const H = ({ children, style }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 6, margin: '0 0 5px', flex: 'none', ...style }}>
    <span style={{ width: 3, height: 11, background: TEAL, borderRadius: 2 }} />
    <span style={{ fontSize: 9.5, fontWeight: 800, color: NAVY, letterSpacing: 0.7, textTransform: 'uppercase' }}>{children}</span>
    <span style={{ flex: 1, height: 1, background: '#dbe3ee' }} />
  </div>
);
const KV = ({ k, v, span }) => (v ? (
  <div style={{ display: 'flex', fontSize: 8.5, lineHeight: 1.35, padding: '2px 0', borderBottom: '1px solid #eef2f7', gridColumn: span ? 'span 2' : 'auto' }}>
    <span style={{ width: span ? 50 : 52, color: '#64748b', fontWeight: 600, flex: 'none' }}>{k}</span><span style={{ color: '#0f172a', fontWeight: 500 }}>{v}</span>
  </div>
) : null);
const th = { textAlign: 'left', padding: '3px 6px', fontWeight: 700, fontSize: 7.5, textTransform: 'uppercase', letterSpacing: 0.5 };
const td = { padding: '3px 6px' };

function ThankYou({ img, agency, pkg, primary, big }) {
  const ok = useImgOk(img);
  const lbl = { fontSize: 7, letterSpacing: 1.4, color: GOLD, fontWeight: 800, textTransform: 'uppercase', width: 34, flex: 'none' };
  const row = (k, v) => (v ? <div key={k} style={{ display: 'flex', alignItems: 'center', fontSize: 9, color: '#fff', fontWeight: 600, lineHeight: '15px' }}><span style={lbl}>{k}</span>{v}</div> : null);
  return (
    <div className="tvx-card" style={{ flex: '1 1 0', minHeight: 110, position: 'relative', borderRadius: 10, overflow: 'hidden', background: `linear-gradient(135deg, ${NAVY}, ${NAVY2})`, display: 'flex', flexDirection: 'column' }}>
      {ok ? <Fill src={img} style={{ objectPosition: '45% 55%' }} /> : null}
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(10,22,52,.35) 0%, rgba(10,22,52,.15) 35%, rgba(10,22,52,.88) 100%)' }} />
      <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 4, background: `linear-gradient(180deg, ${GOLD}, ${TEAL})` }} />
      <div style={{ position: 'relative', flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14, padding: big ? '20px 22px' : '10px 18px 8px 22px' }}>
        <div>
          <div style={{ color: GOLD, fontSize: 8, letterSpacing: 2.6, fontWeight: 800, textTransform: 'uppercase' }}>Thank you{primary?.name ? `, ${primary.name.split(' ')[0]}` : ''}</div>
          <div style={{ color: '#fff', fontSize: big ? 26 : 17, fontWeight: 800, lineHeight: 1.12, margin: '4px 0 7px', textShadow: '0 2px 12px rgba(0,0,0,.5)' }}>Have a wonderful holiday in {String(pkg.destination || '').split(',')[0] || 'your destination'}</div>
          <div style={{ width: 44, height: 3, background: GOLD }} />
        </div>
        <span style={{ background: 'rgba(255,255,255,.96)', borderRadius: 7, padding: '5px 10px', display: agency.logo ? 'flex' : 'none', boxShadow: '0 3px 12px rgba(0,0,0,.35)', flex: 'none' }}><img src={agency.logo || ''} alt="" style={{ height: 30, maxWidth: 70, objectFit: 'contain' }} /></span>
      </div>
      <div style={{ position: 'relative', display: 'flex', gap: 16, padding: '9px 18px 10px 22px', background: 'rgba(10,22,52,.88)', borderTop: `1px solid ${GOLD}77`, alignItems: 'center', flex: 'none' }}>
        <div style={{ flex: 1.3, minWidth: 0 }}>
          <div style={{ fontSize: 10, fontWeight: 800, color: '#fff' }}>{agency.name}</div>
          <div style={{ fontSize: 8.3, color: '#cfe0f5', lineHeight: 1.4, marginTop: 2 }}>{agency.address}</div>
        </div>
        <div style={{ flex: 1, minWidth: 0, borderLeft: '1px solid rgba(255,255,255,.22)', paddingLeft: 14 }}>
          {row('Call', agency.phone)}{row('Mail', agency.email)}{row('Web', agency.website)}
        </div>
      </div>
    </div>
  );
}

function InclusionCard({ text, note, src }) {
  const ok = useImgOk(src);
  return (
    <div className="tvx-card" style={{ position: 'relative', border: '1px solid #dbe3ee', borderRadius: 6, overflow: 'hidden', background: '#f8fbfd', display: 'flex', flexDirection: 'column' }}>
      {ok ? <div style={{ position: 'relative', height: 64 }}><Fill src={src} /></div> : null}
      <div style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '5px 7px', fontSize: 8.5, fontWeight: 700, color: NAVY, flex: 1 }}>
        <span style={{ width: 11, height: 11, borderRadius: 6, background: TEAL, color: '#fff', fontSize: 7.5, lineHeight: '11px', textAlign: 'center', flex: 'none' }}>✓</span>
        <span style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.25 }}>{text}{note ? <span style={{ fontSize: 7.5, fontWeight: 600, color: '#0e6f6b' }}>{note}</span> : null}</span>
      </div>
    </div>
  );
}

const InfoField = ({ k, v }) => (v ? (
  <div style={{ minWidth: 0 }}>
    <div style={{ fontSize: 6.5, letterSpacing: 1.1, color: '#7b8aa0', fontWeight: 700, textTransform: 'uppercase' }}>{k}</div>
    <div style={{ fontSize: 8.8, color: NAVY, fontWeight: 700, marginTop: 1, lineHeight: 1.25 }}>{v}</div>
  </div>
) : null);

function HotelCard({ h }) {
  const a = useImgOk(h.image); const b = useImgOk(h.image2);
  const nights = diffDays(h.checkIn, h.checkOut);
  const dateBox = (label, iso, tone) => (
    <div style={{ flex: 1, background: tone, borderRadius: 6, padding: '5px 9px', borderLeft: `3px solid ${TEAL}` }}>
      <div style={{ fontSize: 6.5, letterSpacing: 1.3, color: '#64748b', fontWeight: 800, textTransform: 'uppercase' }}>{label}</div>
      <div style={{ fontSize: 11, fontWeight: 800, color: NAVY, marginTop: 1 }}>{fmtDate(iso)}</div>
    </div>
  );
  return (
    <div className="tvx-card" style={{ flex: '1 1 0', minHeight: 0, border: '1px solid #c9d6e6', borderRadius: 9, overflow: 'hidden', marginBottom: 8, display: 'flex', flexDirection: 'column', boxShadow: '0 1px 3px rgba(19,35,79,.08)' }}>
      <div style={{ background: `linear-gradient(90deg, ${NAVY}, ${NAVY2})`, color: '#fff', padding: '6px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flex: 'none', borderBottom: `2px solid ${GOLD}` }}>
        <span style={{ fontSize: 10.5, fontWeight: 800, letterSpacing: 0.2 }}>{h.name}</span>
        <span style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
          {h.rating ? <span style={{ fontSize: 8, color: GOLD, fontWeight: 800 }}>★ {h.rating}</span> : null}
          <span style={{ fontSize: 7.5, color: NAVY, background: GOLD, borderRadius: 8, padding: '1px 8px', fontWeight: 800 }}>{nights} NIGHT{nights === 1 ? '' : 'S'}</span>
        </span>
      </div>
      <div style={{ display: 'flex', flex: 1, minHeight: 0 }}>
        {(a || b) ? (
          <div style={{ width: 150, flex: 'none', display: 'flex', flexDirection: 'column' }}>
            {a ? <div style={{ position: 'relative', flex: 1 }}><Fill src={h.image} /></div> : null}
            {a && b ? <div style={{ height: 2, background: '#fff' }} /> : null}
            {b ? <div style={{ position: 'relative', flex: 1 }}><Fill src={h.image2} /></div> : null}
          </div>) : null}
        <div style={{ flex: 1, minWidth: 0, padding: '8px 12px', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 6, background: '#fbfcfe' }}>
          <div style={{ display: 'flex', gap: 6, alignItems: 'stretch' }}>
            {dateBox('Check-in', h.checkIn, '#eef6f6')}
            <div style={{ alignSelf: 'center', color: GOLD, fontSize: 11, fontWeight: 800 }}>→</div>
            {dateBox('Check-out', h.checkOut, '#f3f0e6')}
          </div>
          {h.address ? <div style={{ fontSize: 8.3, color: '#475569', lineHeight: 1.35 }}><b style={{ color: TEAL }}>●</b>&nbsp; {h.address}</div> : null}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '5px 10px', paddingTop: 5, borderTop: '1px dashed #d5dfeb' }}>
            <InfoField k="Room Type" v={h.roomType} />
            <InfoField k="Meal Plan" v={h.meal} />
            <InfoField k="Rooms" v={`${h.rooms} Room${num(h.rooms) === 1 ? '' : 's'}`} />
            <InfoField k="Guests" v={`${h.adults} Adult${num(h.adults) === 1 ? '' : 's'}`} />
            <InfoField k="Primary Guest" v={h.primaryGuest} />
            <InfoField k="Booking ID" v={h.bookingId} />
          </div>
          {h.confirmation ? <div style={{ fontSize: 8, color: '#7a5d12', background: '#fbf5e4', border: `1px solid ${GOLD}66`, borderRadius: 4, padding: '3px 8px' }}><b>Confirmation:</b> {h.confirmation}</div> : null}
        </div>
      </div>
    </div>
  );
}

function DayCard({ day, idx }) {
  const ok = useImgOk(day.image);
  const meal = day.items.find((it) => /breakfast/i.test(it.text));
  const stay = day.items.find((it) => /overnight/i.test(it.text));
  const rest = day.items.filter((it) => it !== meal && it !== stay);
  const clean = (t) => t.replace(/\s*\(suggested time\)/i, '');
  return (
    <div className="tvx-card" style={{ display: 'flex', border: '1px solid #c9d6e6', borderRadius: 8, overflow: 'hidden', minHeight: 80, background: '#fff', boxShadow: '0 1px 3px rgba(19,35,79,.08)' }}>
      <div style={{ position: 'relative', width: 70, flex: 'none', background: `linear-gradient(180deg, ${NAVY}, ${NAVY2})` }}>
        {ok ? <Fill src={day.image} /> : null}
        <div style={{ position: 'absolute', inset: 0, background: ok ? 'linear-gradient(180deg, rgba(19,35,79,.05) 20%, rgba(19,35,79,.88))' : 'transparent', color: '#fff', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', padding: '6px 7px' }}>
          <div style={{ fontSize: 6.5, letterSpacing: 1.6, color: GOLD, fontWeight: 800 }}>DAY</div>
          <div style={{ fontSize: 22, fontWeight: 800, lineHeight: 1 }}>{String(idx).padStart(2, '0')}</div>
          <div style={{ fontSize: 7.2, marginTop: 2, color: '#e2ecf8', fontWeight: 600 }}>{fmtDate(day.date).slice(0, 6)}</div>
        </div>
      </div>
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <div style={{ padding: '5px 9px 4px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, borderBottom: '1px solid #e8eef6', background: '#f6f9fc' }}>
          <span style={{ fontSize: 9.6, fontWeight: 800, color: NAVY, lineHeight: 1.2 }}>{day.title}</span>
          {meal ? <span style={{ flex: 'none', fontSize: 6.8, fontWeight: 800, letterSpacing: 0.6, color: '#0e6f6b', background: '#dff1ef', borderRadius: 7, padding: '1.5px 6px', textTransform: 'uppercase' }}>Breakfast</span> : null}
        </div>
        <div style={{ flex: 1, padding: '4px 9px', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 1.5 }}>
          {rest.map((it) => (
            <div key={it.id} style={{ display: 'flex', alignItems: 'flex-start', gap: 5, fontSize: 8.2, lineHeight: '11.5px', color: '#334155' }}>
              <span style={{ width: 4, height: 4, borderRadius: 2, background: TEAL, marginTop: 4, flex: 'none' }} />
              <span style={{ flex: 1 }}>{clean(it.text)}</span>
              {it.time ? <span style={{ flex: 'none', fontSize: 7, fontWeight: 800, color: '#7a5d12', background: '#fbf1d2', border: `1px solid ${GOLD}88`, borderRadius: 6, padding: '0 5px', lineHeight: '11px' }}>{it.time}*</span> : null}
            </div>))}
        </div>
        {stay ? <div style={{ padding: '2.5px 9px', fontSize: 7.2, fontWeight: 700, color: '#475569', background: '#f1f5f9', borderTop: '1px solid #e8eef6', letterSpacing: 0.3 }}>☾&nbsp; {stay.text}</div> : null}
      </div>
    </div>
  );
}

const resolveDoc = (d) => ({
  ...d,
  images: Object.fromEntries(Object.entries(d.images).map(([k, v]) => [k, resolveSrc(v)])),
  hotels: d.hotels.map((h) => ({ ...h, image: resolveSrc(h.image), image2: resolveSrc(h.image2) })),
  days: d.days.map((x) => ({ ...x, image: resolveSrc(x.image) })),
  agency: { ...d.agency, logo: resolveSrc(d.agency.logo) },
});

function VoucherDoc({ d: raw }) {
  const d = resolveDoc(raw);
  const { pkg, guests, hotels, inclusions, days, images, agency, pricing } = d;
  const c = calc(d);
  const primary = guests.find((g) => g.primary) || guests[0];
  const activeHotels = hotels.filter((h) => h.enabled);
  const terms = agency.terms.split('\n').map((t) => t.trim()).filter(Boolean);
  const cur = pkg.currency || 'THB';
  const coverOk = useImgOk(images.cover);

  const firstHotels = activeHotels.slice(0, 2);
  const moreHotels = []; for (let i = 2; i < activeHotels.length; i += 4) moreHotels.push(activeHotels.slice(i, i + 4));
  const dayChunks = []; for (let i = 0; i < days.length; i += 8) dayChunks.push(days.slice(i, i + 8));
  if (!dayChunks.length) dayChunks.push([]);
  const total = 2 + moreHotels.length + dayChunks.length;
  let pn = 1;
  const tile = (k, v) => (
    <div key={k} style={{ flex: 1, background: '#eef3f9', borderTop: `2.5px solid ${TEAL}`, borderRadius: 4, padding: '5px 7px', minWidth: 0 }}>
      <div style={{ fontSize: 6.5, letterSpacing: 1, color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>{k}</div>
      <div style={{ fontSize: 9, fontWeight: 800, color: NAVY, marginTop: 2, lineHeight: 1.2 }}>{v}</div>
    </div>
  );
  const priceRows = [['Price per person', money(pkg.pricePP, cur)], ['Guests', String(c.guestsN)], ['Package amount', money(c.base, cur)],
    num(pricing.additional) ? ['Additional charges', money(pricing.additional, cur)] : null,
    num(pricing.discount) ? ['Discount', `− ${money(pricing.discount, cur)}`] : null].filter(Boolean);

  return (
    <div className="tiv-doc" style={{ width: PW }}>
      {/* 1 · Cover – photo fills the whole page */}
      <Page n={pn++} total={total} agency={agency} dark>
        <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(160deg, ${NAVY} 0%, ${NAVY2} 60%, ${TEAL} 140%)` }} />
        {coverOk ? <Fill src={images.cover} style={{ objectPosition: '42% 50%' }} /> : null}
        <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(180deg, rgba(10,22,52,.55) 0%, rgba(10,22,52,.12) 24%, rgba(10,22,52,.05) 42%, rgba(10,22,52,.78) 68%, ${NAVY} 100%)` }} />
        <div style={{ position: 'absolute', inset: 14, border: `1px solid ${GOLD}aa`, borderRadius: 3, pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', left: 38, right: 38, top: 34, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
          {agency.logo ? <span style={{ background: '#fff', borderRadius: 18, padding: '10px 22px', display: 'flex', boxShadow: '0 8px 26px rgba(0,0,0,.4)', border: '2px solid ' + GOLD }}><img src={agency.logo} alt="" style={{ height: 62, maxWidth: 170, objectFit: 'contain' }} /></span> : null}
          {(() => {
            const parts = String(agency.name || '').trim().split(/\s+/);
            const brand = parts[0] || '';
            const rest = parts.slice(1).join(' ').toUpperCase();
            return (
              <>
                <div style={{ color: '#fff', fontFamily: "'Playfair Display', Georgia, 'Times New Roman', serif", fontSize: 34, fontWeight: 800, letterSpacing: 1.5, marginTop: 14, lineHeight: 1.1, textShadow: '0 3px 14px rgba(0,0,0,.7)' }}>{brand}</div>
                {rest ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 8 }}>
                    <span style={{ width: 34, height: 1.5, background: GOLD }} />
                    <span style={{ color: '#fff', fontSize: 11.5, fontWeight: 700, letterSpacing: 3.2, textShadow: '0 2px 8px rgba(0,0,0,.7)' }}>{rest}</span>
                    <span style={{ width: 34, height: 1.5, background: GOLD }} />
                  </div>
                ) : null}
              </>
            );
          })()}
        </div>
        <div style={{ position: 'absolute', left: 38, right: 38, bottom: 150 }}>
          <div style={{ display: 'inline-block', color: NAVY, background: GOLD, fontSize: 8.5, fontWeight: 800, letterSpacing: 2.4, textTransform: 'uppercase', padding: '4px 10px', borderRadius: 2 }}>Tour Itinerary Voucher</div>
          <div style={{ color: '#fff', fontSize: 50, fontWeight: 800, lineHeight: 1.02, margin: '12px 0 6px', textShadow: '0 2px 14px rgba(0,0,0,.5)' }}>{pkg.destination}</div>
          <div style={{ color: '#e6f4f3', fontSize: 16, fontWeight: 500 }}>{pkg.name}</div>
          <div style={{ width: 64, height: 3, background: GOLD, margin: '14px 0 12px' }} />
          <div style={{ color: '#fff', fontSize: 13, fontWeight: 700 }}>{pkg.nights} Nights / {pkg.days} Days</div>
          <div style={{ color: '#d6efee', fontSize: 12.5, marginTop: 3 }}>{fmtDate(pkg.start)} – {fmtDate(pkg.end)}</div>
        </div>
        <div style={{ position: 'absolute', left: 38, right: 38, bottom: 62, background: 'rgba(10,22,52,.62)', border: '1px solid rgba(255,255,255,.28)', borderRadius: 7, padding: '10px 18px', display: 'flex', gap: 26 }}>
          {[['PRIMARY GUEST', primary?.name || '—'], ['TRAVELLERS', String(c.guestsN)], ['HOTEL', pkg.hotelName], ['ROOM', pkg.sharing]].map(([k, v]) => (
            <div key={k} style={{ minWidth: 0 }}><div style={{ color: GOLD, fontSize: 7, letterSpacing: 1.6, fontWeight: 700 }}>{k}</div><div style={{ color: '#fff', fontSize: 11, fontWeight: 700, marginTop: 3 }}>{v}</div></div>))}
        </div>
        <div style={{ position: 'absolute', left: 38, right: 38, bottom: 30, color: '#d6efee', fontSize: 8.5, display: 'flex', justifyContent: 'space-between' }}>
          <span>{agency.address}</span><span>{[agency.phone, agency.email].filter(Boolean).join('   ·   ')}</span>
        </div>
      </Page>

      {/* 2 · Overview, guests, inclusions, hotels */}
      <Page n={pn++} total={total} agency={agency}>
        <div style={{ display: 'flex', gap: 5, marginBottom: 9, flex: 'none' }}>
          {tile('Travel Dates', `${fmtDate(pkg.start).slice(0, 6)} – ${fmtDate(pkg.end)}`)}{tile('Duration', `${pkg.nights}N / ${pkg.days}D`)}{tile('Travellers', c.guestsN)}{tile('Hotel Stay', pkg.hotelStay || `${pkg.nights} Nights`)}{tile('Sharing', pkg.sharing)}{tile('Meal Plan', pkg.meal)}
        </div>
        <H>Guest Details</H>
        {(() => {
          const cols = '1.45fr .95fr 1.5fr .95fr .7fr .8fr';
          const cell = { padding: '4px 8px', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' };
          return (
            <div style={{ marginBottom: 9, flex: 'none', border: '1px solid #dbe3ee', borderRadius: 7, overflow: 'hidden', fontSize: 8.5 }}>
              <div style={{ display: 'grid', gridTemplateColumns: cols, background: `linear-gradient(90deg, ${NAVY}, ${NAVY2})`, color: '#fff', borderBottom: `2px solid ${GOLD}` }}>
                {['Guest', 'Contact', 'Email', 'Passport', 'Adults', 'Children'].map((t, i) => (
                  <div key={t} style={{ ...cell, padding: '5px 8px', fontSize: 7.5, fontWeight: 800, letterSpacing: 0.9, textTransform: 'uppercase', textAlign: i > 3 ? 'center' : 'left' }}>{t}</div>
                ))}
              </div>
              {guests.map((g, i) => (
                <div key={g.id} style={{ display: 'grid', gridTemplateColumns: cols, alignItems: 'center', background: i % 2 ? '#f6f9fc' : '#fff', borderTop: i ? '1px solid #e8edf3' : 'none', color: '#0f172a' }}>
                  <div style={{ ...cell, fontWeight: 700 }}>{g.name}{g.primary ? <span style={{ marginLeft: 5, fontSize: 6.5, color: '#fff', background: TEAL, borderRadius: 3, padding: '1px 4px', fontWeight: 800, letterSpacing: 0.4 }}>PRIMARY</span> : null}</div>
                  <div style={cell}>{g.contact || '—'}</div>
                  <div style={cell}>{g.email || '—'}</div>
                  <div style={cell}>{g.passport || '—'}</div>
                  <div style={{ ...cell, textAlign: 'center' }}>{g.adults}</div>
                  <div style={{ ...cell, textAlign: 'center' }}>{g.children}</div>
                </div>
              ))}
            </div>
          );
        })()}
        <H>Tour Inclusions</H>
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.min(5, Math.max(1, inclusions.length))}, 1fr)`, gap: 6, marginBottom: 9, flex: 'none' }}>
          {inclusions.map((inc) => <InclusionCard key={inc.id} text={inc.text} note={inc.note} src={INCL_IMG(inc.text, images)} />)}
        </div>
        <H>Hotel Details</H>
        {firstHotels.map((h) => <HotelCard key={h.id} h={h} />)}
      </Page>

      {moreHotels.map((hs, pi) => (
        <Page key={`h${pi}`} n={pn++} total={total} agency={agency}>
          <H>Hotel Details (continued)</H>
          {hs.map((h) => <HotelCard key={h.id} h={h} />)}
        </Page>
      ))}

      {/* 3 · Itinerary + pricing + terms */}
      {dayChunks.map((ds, pi) => {
        const last = pi === dayChunks.length - 1;
        return (
          <Page key={`d${pi}`} n={pn++} total={total} agency={agency}>
            <H>{pi === 0 ? 'Day-wise Itinerary' : 'Day-wise Itinerary (continued)'}</H>
            {pkg.timingNote ? <div style={{ fontSize: 7.8, color: '#7a5d12', background: '#fbf5e4', border: `1px solid ${GOLD}66`, borderRadius: 4, padding: '3px 8px', marginBottom: 6, flex: 'none' }}>* {pkg.timingNote}</div> : null}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gridAutoRows: last ? 'auto' : '1fr', gap: 6, flex: last ? 'none' : 1, minHeight: 0, marginBottom: last ? 9 : 0 }}>
              {ds.map((day) => <DayCard key={day.id} day={day} idx={days.indexOf(day) + 1} />)}
            </div>
            {last ? (
              <>
                <div style={{ display: 'flex', gap: 8, flex: 'none', marginBottom: 10 }}>
                  {[['Total Amount', money(c.total, cur), `linear-gradient(135deg, ${NAVY}, ${NAVY2})`, '#fff', GOLD], ['Advance Paid', money(pricing.advance, cur), '#eef3f9', NAVY, '#64748b'], ['Balance Due', money(c.balance, cur), '#e7f4f3', '#0e6f6b', '#0e6f6b']].map(([k, v, bg, fg, lc]) => (
                    <div key={k} style={{ flex: 1, background: bg, color: fg, borderRadius: 8, padding: '10px 14px', border: bg.startsWith('linear') ? 'none' : '1px solid #d5e0ec', borderBottom: `3px solid ${bg.startsWith('linear') ? GOLD : TEAL}` }}>
                      <div style={{ fontSize: 7, letterSpacing: 1.6, fontWeight: 800, textTransform: 'uppercase', color: lc }}>{k}</div>
                      <div style={{ fontSize: 17, fontWeight: 800, marginTop: 3 }}>{v}</div>
                    </div>))}
                </div>
                <div style={{ display: 'flex', gap: 10, flex: 'none', marginBottom: 10 }}>
                  <div style={{ width: 252, flex: 'none', display: 'flex', flexDirection: 'column' }}>
                    <H>Pricing Details</H>
                    <div style={{ display: 'flex', flexDirection: 'column', border: '1px solid #dbe3ee', borderRadius: 7, overflow: 'hidden' }}>
                      {[...priceRows, ['Total', money(c.total, cur), 'total'], ...(num(pricing.advance) ? [['Advance paid', money(pricing.advance, cur)]] : []), ['Balance due', money(c.balance, cur), 'bal']].map(([k, v, t], i) => (
                        <div key={k} style={{ height: 24, flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 12px', fontSize: 9, background: t === 'total' ? NAVY2 : t === 'bal' ? '#e7f4f3' : i % 2 ? '#f6f9fc' : '#fff', color: t === 'total' ? '#fff' : t === 'bal' ? '#0e6f6b' : '#475569', fontWeight: t ? 800 : 500, borderBottom: '1px solid #e8edf3' }}>
                          <span>{k}</span><span style={{ fontWeight: 800, color: t ? undefined : NAVY }}>{v}</span>
                        </div>))}
                    </div>
                  </div>
                  <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
                    <H>Terms &amp; Conditions</H>
                    <div style={{ flex: 1, background: '#f8fafc', border: '1px solid #dbe3ee', borderRadius: 7, padding: '8px 12px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 4 }}>
                      {terms.map((t, k) => (
                        <div key={k} style={{ display: 'flex', gap: 8, alignItems: 'flex-start', fontSize: 8.8, lineHeight: 1.45, color: '#334155' }}>
                          <span style={{ width: 14, height: 14, borderRadius: 7, background: NAVY2, color: '#fff', fontSize: 8, fontWeight: 800, lineHeight: '14px', textAlign: 'center', flex: 'none' }}>{k + 1}</span><span>{t}</span>
                        </div>))}
                    </div>
                  </div>
                </div>
                <ThankYou img={images.cover} agency={agency} pkg={pkg} primary={primary} />
              </>
            ) : null}
          </Page>
        );
      })}
    </div>
  );
}

/* ───────────────────────── Editor tabs ───────────────────────── */
const TABS = [
  ['pkg', 'Package', Package], ['guests', 'Guests', Users], ['hotels', 'Hotels', HotelIcon], ['incl', 'Inclusions', ListChecks],
  ['days', 'Itinerary', CalendarDays], ['images', 'Images', ImageIcon], ['agency', 'Agency', Building2], ['pricing', 'Pricing', Wallet], ['preview', 'Preview', Eye],
];

export default function TourItineraryVoucher() {
  const [d, setD] = useState(DEFAULTS);
  const [saved, setSaved] = useState(null);
  const [tab, setTab] = useState('pkg');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [dragId, setDragId] = useState(null);
  const exportRef = useRef(null);

  const set = (fn) => { setD((p) => { const n = structuredClone(p); fn(n); return n; }); setDirty(true); };

  useEffect(() => {
    let live = true;
    apiClient.get(`/settings/${SETTINGS_KEY}`).then((res) => {
      const v = res?.data ?? res;
      if (live && v && v.pkg && v.hotels && v.version === 6) { setD(v); setSaved(v); }
    }).catch(() => {}).finally(() => live && setLoading(false));
    return () => { live = false; };
  }, []);

  // Remote hotel photos are copied into the voucher as data URLs when the host allows it, so the PDF can render them.
  useEffect(() => {
    let live = true;
    const inline = async (url) => {
      if (!/^https?:\/\//i.test(url || '')) return url;
      try {
        const r = await fetch(url, { mode: 'cors' });
        if (!r.ok) return url;
        const b = await r.blob();
        return await new Promise((ok) => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.onerror = () => ok(url); fr.readAsDataURL(b); });
      } catch { return url; }
    };
    (async () => {
      if (loading) return;
      const urls = new Set();
      const eachImg = (n, fn) => {
        Object.keys(n.images).forEach((k) => { n.images[k] = fn(n.images[k]); });
        n.hotels.forEach((h) => { h.image = fn(h.image); h.image2 = fn(h.image2); });
        n.days.forEach((x) => { x.image = fn(x.image); });
      };
      eachImg(structuredClone(d), (u) => { if (/^https?:\/\//i.test(u || '')) urls.add(u); return u; });
      const map = new Map(await Promise.all([...urls].map(async (u) => [u, await inline(u)])));
      if (!live || !urls.size) return;
      setD((p) => {
        const n = structuredClone(p);
        let changed = false;
        eachImg(n, (u) => { const r = map.get(u); if (r && r !== u) { changed = true; return r; } return u; });
        return changed ? n : p;
      });
    })();
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading]);

  const c = useMemo(() => calc(d), [d]);
  const warns = useMemo(() => warnings(d), [d]);
  const primary = d.guests.find((g) => g.primary) || d.guests[0];
  const monthYear = (() => { const t = parseISO(d.pkg.start); return t ? `${MONTHS[t.getUTCMonth()]}_${t.getUTCFullYear()}` : 'Dec_2026'; })();
  const filename = `${(d.pkg.destination.split(/[ ,]/)[0] || 'Tour').replace(/[^\w]/g, '')}_Tour_Voucher_${(primary?.name || 'Guest').trim().replace(/\s+/g, '_').replace(/[^\w]/g, '')}_${monthYear}`;

  const save = async () => {
    setBusy(true);
    try { await apiClient.put(`/settings/${SETTINGS_KEY}`, { value: d }); setSaved(structuredClone(d)); setDirty(false); toast.success('Voucher saved'); }
    catch (e) { toast.error(e.message || 'Could not save voucher'); } finally { setBusy(false); }
  };
  const reset = () => {
    if (!window.confirm('Discard unsaved changes and go back to the last saved voucher?')) return;
    setD(saved ? structuredClone(saved) : DEFAULTS()); setDirty(false); toast.success('Changes reset');
  };
  const download = async () => {
    setBusy(true);
    try {
      await downloadPdfFromElement(exportRef.current, filename, undefined, { margin: 0, topMargin: 0, keepSectionsTogether: false, footerGapPercent: 0, pageFillPercent: 100, contentScalePercent: 100 });
      toast.success('PDF downloaded');
    } catch (e) { toast.error(e.message || 'PDF could not be created'); } finally { setBusy(false); }
  };

  const setPkg = (k, v) => set((n) => {
    n.pkg[k] = v;
    if (k === 'start' || k === 'end') { const nights = Math.max(0, diffDays(n.pkg.start, n.pkg.end)); n.pkg.nights = nights; n.pkg.days = nights + 1; }
  });
  const move = (arr, i, dir) => { const j = i + dir; if (j < 0 || j >= arr.length) return; [arr[i], arr[j]] = [arr[j], arr[i]]; };

  /* tab bodies */
  const body = {
    pkg: (
      <Card title="Package details">
        <div className="grid grid-cols-2 gap-2.5">
          <Field label="Destination"><TextIn value={d.pkg.destination} onChange={(v) => setPkg('destination', v)} /></Field>
          <Field label="Package name"><TextIn value={d.pkg.name} onChange={(v) => setPkg('name', v)} /></Field>
          <Field label="Travel start"><TextIn type="date" value={d.pkg.start} onChange={(v) => setPkg('start', v)} /></Field>
          <Field label="Travel end"><TextIn type="date" value={d.pkg.end} onChange={(v) => setPkg('end', v)} /></Field>
          <Field label="Nights"><TextIn type="number" value={d.pkg.nights} onChange={(v) => setPkg('nights', num(v))} /></Field>
          <Field label="Days"><TextIn type="number" value={d.pkg.days} onChange={(v) => setPkg('days', num(v))} /></Field>
          <Field label="Hotel stay"><TextIn value={d.pkg.hotelStay} onChange={(v) => setPkg('hotelStay', v)} /></Field>
          <Field label="Hotel (headline)"><TextIn value={d.pkg.hotelName} onChange={(v) => setPkg('hotelName', v)} /></Field>
          <Field label="Room type"><TextIn value={d.pkg.room} onChange={(v) => setPkg('room', v)} /></Field>
          <Field label="Meal plan"><TextIn value={d.pkg.meal} onChange={(v) => setPkg('meal', v)} /></Field>
          <Field label="Sharing"><TextIn value={d.pkg.sharing} onChange={(v) => setPkg('sharing', v)} /></Field>
          <Field label="Timings note" className="col-span-2"><TextIn value={d.pkg.timingNote} onChange={(v) => setPkg('timingNote', v)} /></Field>
        </div>
      </Card>
    ),
    guests: (
      <Card title="Guest details" action={<Btn tone="teal" onClick={() => set((n) => n.guests.push({ id: uid(), name: '', contact: '', email: '', passport: '', adults: 1, children: 0, primary: false }))}><Plus className="h-3 w-3" />Add guest</Btn>}>
        <div className="space-y-2">
          {d.guests.map((g, i) => (
            <div key={g.id} className="rounded-md border border-slate-200 p-2">
              <div className="grid grid-cols-6 gap-2">
                <Field label="Name" className="col-span-2"><TextIn value={g.name} onChange={(v) => set((n) => { n.guests[i].name = v; })} /></Field>
                <Field label="Contact" className="col-span-2"><TextIn value={g.contact} onChange={(v) => set((n) => { n.guests[i].contact = v; })} /></Field>
                <Field label="Passport" className="col-span-2"><TextIn value={g.passport} onChange={(v) => set((n) => { n.guests[i].passport = v; })} /></Field>
                <Field label="Email" className="col-span-3"><TextIn value={g.email} onChange={(v) => set((n) => { n.guests[i].email = v; })} /></Field>
                <Field label="Adults"><TextIn type="number" min="0" value={g.adults} onChange={(v) => set((n) => { n.guests[i].adults = num(v); })} /></Field>
                <Field label="Children"><TextIn type="number" min="0" value={g.children} onChange={(v) => set((n) => { n.guests[i].children = num(v); })} /></Field>
              </div>
              <div className="mt-1.5 flex items-center justify-between">
                <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600"><input type="radio" checked={!!g.primary} onChange={() => set((n) => n.guests.forEach((x, j) => { x.primary = j === i; }))} />Primary guest</label>
                <Btn tone="danger" className="!h-6 !px-2" disabled={d.guests.length < 2} onClick={() => set((n) => { n.guests.splice(i, 1); if (!n.guests.some((x) => x.primary)) n.guests[0].primary = true; })}><Trash2 className="h-3 w-3" />Remove</Btn>
              </div>
            </div>))}
        </div>
      </Card>
    ),
    hotels: (
      <div className="space-y-3">
        {warns.length ? (
          <div className="rounded-lg border border-amber-300 bg-amber-50 p-2.5">
            <div className="mb-1 flex items-center gap-1.5 text-[11px] font-bold uppercase text-amber-800"><AlertTriangle className="h-3.5 w-3.5" />Admin check – not shown in the PDF</div>
            <ul className="list-disc space-y-0.5 pl-4 text-[11.5px] text-amber-900">{warns.map((w, i) => <li key={i}>{w}</li>)}</ul>
          </div>) : null}
        {d.hotels.map((h, i) => (
          <Card key={h.id} title={`Hotel ${i + 1}`} action={
            <div className="flex items-center gap-2">
              <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600"><input type="checkbox" checked={h.enabled} onChange={(e) => set((n) => { n.hotels[i].enabled = e.target.checked; })} />Include</label>
              <Btn tone="danger" className="!h-6 !px-2" onClick={() => set((n) => n.hotels.splice(i, 1))}><Trash2 className="h-3 w-3" /></Btn>
            </div>}>
            <div className={`grid grid-cols-6 gap-2 ${h.enabled ? '' : 'opacity-50'}`}>
              <Field label="Hotel name" className="col-span-5"><TextIn value={h.name} onChange={(v) => set((n) => { n.hotels[i].name = v; })} /></Field>
              <Field label="Rating"><TextIn value={h.rating} onChange={(v) => set((n) => { n.hotels[i].rating = v; })} /></Field>
              <Field label="Address" className="col-span-6"><TextIn value={h.address} onChange={(v) => set((n) => { n.hotels[i].address = v; })} /></Field>
              <Field label="Check-in" className="col-span-2"><TextIn type="date" value={h.checkIn} onChange={(v) => set((n) => { n.hotels[i].checkIn = v; })} /></Field>
              <Field label="Check-out" className="col-span-2"><TextIn type="date" value={h.checkOut} onChange={(v) => set((n) => { n.hotels[i].checkOut = v; })} /></Field>
              <Field label="Rooms"><TextIn type="number" value={h.rooms} onChange={(v) => set((n) => { n.hotels[i].rooms = num(v); })} /></Field>
              <Field label="Adults"><TextIn type="number" value={h.adults} onChange={(v) => set((n) => { n.hotels[i].adults = num(v); })} /></Field>
              <Field label="Room type" className="col-span-3"><TextIn value={h.roomType} onChange={(v) => set((n) => { n.hotels[i].roomType = v; })} /></Field>
              <Field label="Meal plan" className="col-span-3"><TextIn value={h.meal} onChange={(v) => set((n) => { n.hotels[i].meal = v; })} /></Field>
              <Field label="Booking ID" className="col-span-3"><TextIn value={h.bookingId} onChange={(v) => set((n) => { n.hotels[i].bookingId = v; })} /></Field>
              <Field label="Primary guest" className="col-span-3"><TextIn value={h.primaryGuest} onChange={(v) => set((n) => { n.hotels[i].primaryGuest = v; })} /></Field>
              <Field label="Hotel confirmation number" className="col-span-6"><TextIn value={h.confirmation} onChange={(v) => set((n) => { n.hotels[i].confirmation = v; })} /></Field>
            </div>
          </Card>))}
        <Btn tone="teal" onClick={() => set((n) => n.hotels.push({ id: uid(), enabled: true, name: '', address: '', rating: '', checkIn: n.pkg.start, checkOut: n.pkg.end, rooms: 1, adults: 1, roomType: '', meal: 'Breakfast Included', bookingId: '', primaryGuest: primary?.name || '', confirmation: '', image: '', image2: '' }))}><Plus className="h-3 w-3" />Add hotel</Btn>
      </div>
    ),
    incl: (
      <Card title="Tour inclusions" action={<Btn tone="teal" onClick={() => set((n) => n.inclusions.push({ id: uid(), text: '', note: '' }))}><Plus className="h-3 w-3" />Add</Btn>}>
        <div className="space-y-1.5">
          {d.inclusions.map((x, i) => (
            <div key={x.id} className="flex items-center gap-1.5">
              <TextIn value={x.text} onChange={(v) => set((n) => { n.inclusions[i].text = v; })} />
              <input value={x.note || ''} placeholder="Date / note" onChange={(e) => set((n) => { n.inclusions[i].note = e.target.value; })} className={`${inp} !w-[110px]`} />
              <Btn tone="danger" className="!h-8 !px-2" onClick={() => set((n) => n.inclusions.splice(i, 1))}><Trash2 className="h-3 w-3" /></Btn>
            </div>))}
        </div>
        <p className="mt-2 text-[10.5px] text-slate-500">Photos for Pool Party, Yacht, Sina Beach Club and Sightseeing are added in the Images tab and appear beside the matching inclusion.</p>
      </Card>
    ),
    days: (
      <div className="space-y-2.5">
        <div className="flex items-center justify-between"><span className="text-[11px] text-slate-500">Drag the handle or use arrows to reorder days.</span>
          <Btn tone="teal" onClick={() => set((n) => n.days.push({ id: uid(), date: addDays(n.days.at(-1)?.date || n.pkg.start, n.days.length ? 1 : 0), title: 'New day', image: '', items: [{ id: uid(), time: '', text: '' }] }))}><Plus className="h-3 w-3" />Add day</Btn></div>
        {d.days.map((day, i) => (
          <div key={day.id} draggable onDragStart={() => setDragId(day.id)} onDragOver={(e) => e.preventDefault()}
            onDrop={() => { if (!dragId || dragId === day.id) return; set((n) => { const a = n.days.findIndex((x) => x.id === dragId); const [m] = n.days.splice(a, 1); n.days.splice(n.days.findIndex((x) => x.id === day.id) + (a < i ? 1 : 0), 0, m); }); setDragId(null); }}
            className={`rounded-lg border bg-white ${dragId === day.id ? 'border-[#0e8a85] opacity-60' : 'border-slate-200'}`}>
            <div className="flex items-center gap-2 border-b border-slate-100 bg-slate-50 px-2 py-1.5">
              <GripVertical className="h-4 w-4 cursor-grab text-slate-400" />
              <span className="w-12 text-[11px] font-bold text-[#173567]">Day {i + 1}</span>
              <input type="date" value={day.date} onChange={(e) => set((n) => { n.days[i].date = e.target.value; })} className={`${inp} !w-[130px]`} />
              <TextIn value={day.title} onChange={(v) => set((n) => { n.days[i].title = v; })} />
              <Btn className="!h-7 !px-1.5" onClick={() => set((n) => move(n.days, i, -1))}><ChevronUp className="h-3.5 w-3.5" /></Btn>
              <Btn className="!h-7 !px-1.5" onClick={() => set((n) => move(n.days, i, 1))}><ChevronDown className="h-3.5 w-3.5" /></Btn>
              <Btn tone="danger" className="!h-7 !px-1.5" onClick={() => set((n) => n.days.splice(i, 1))}><Trash2 className="h-3.5 w-3.5" /></Btn>
            </div>
            <div className="space-y-1 p-2">
              {day.items.map((it, j) => (
                <div key={it.id} className="flex items-center gap-1.5">
                  <input value={it.time} placeholder="Time (proposed)" onChange={(e) => set((n) => { n.days[i].items[j].time = e.target.value; })} className={`${inp} !w-[150px]`} />
                  <TextIn value={it.text} placeholder="Activity" onChange={(v) => set((n) => { n.days[i].items[j].text = v; })} />
                  <Btn tone="danger" className="!h-8 !px-2" onClick={() => set((n) => n.days[i].items.splice(j, 1))}><Trash2 className="h-3 w-3" /></Btn>
                </div>))}
              <Btn className="!h-7" onClick={() => set((n) => n.days[i].items.push({ id: uid(), time: '', text: '' }))}><Plus className="h-3 w-3" />Add activity</Btn>
              <div className="pt-1"><ImageSlot label={`Day ${i + 1} image`} value={day.image} onChange={(v) => set((n) => { n.days[i].image = v; })} /></div>
            </div>
          </div>))}
      </div>
    ),
    images: (
      <div className="space-y-3">
        <Card title="Cover & activities">
          <div className="grid gap-1.5">
            <ImageSlot label="Cover image" value={d.images.cover} onChange={(v) => set((n) => { n.images.cover = v; })} />
            {IMG_SLOTS.map(([k, l]) => <ImageSlot key={k} label={l} value={d.images[k]} onChange={(v) => set((n) => { n.images[k] = v; })} />)}
          </div>
        </Card>
        <Card title="Hotel photos" >
          <div className="grid gap-1.5">
            {d.hotels.map((h, i) => (
              <React.Fragment key={h.id}>
                <ImageSlot label={`${h.name || `Hotel ${i + 1}`} – exterior`} hint="Upload a real photo of this hotel" value={h.image} onChange={(v) => set((n) => { n.hotels[i].image = v; })} />
                <ImageSlot label={`${h.name || `Hotel ${i + 1}`} – room`} hint="Upload the room photo" value={h.image2} onChange={(v) => set((n) => { n.hotels[i].image2 = v; })} />
              </React.Fragment>))}
          </div>
        </Card>
        <Card title="Day images">
          <div className="grid gap-1.5">{d.days.map((day, i) => <ImageSlot key={day.id} label={`Day ${i + 1} – ${day.title}`} value={day.image} onChange={(v) => set((n) => { n.days[i].image = v; })} />)}</div>
        </Card>
        <p className="text-[10.5px] text-slate-500">Accepted: JPG, JPEG, PNG, WEBP. Hotel photos can be replaced or deleted any time.</p>
      </div>
    ),
    agency: (
      <Card title="Agency information">
        <div className="grid grid-cols-2 gap-2.5">
          <Field label="Agency name" className="col-span-2"><TextIn value={d.agency.name} onChange={(v) => set((n) => { n.agency.name = v; })} /></Field>
          <Field label="Address" className="col-span-2"><TextIn value={d.agency.address} onChange={(v) => set((n) => { n.agency.address = v; })} /></Field>
          <Field label="Phone"><TextIn value={d.agency.phone} onChange={(v) => set((n) => { n.agency.phone = v; })} /></Field>
          <Field label="Email"><TextIn value={d.agency.email} onChange={(v) => set((n) => { n.agency.email = v; })} /></Field>
          <Field label="Website" className="col-span-2"><TextIn value={d.agency.website} onChange={(v) => set((n) => { n.agency.website = v; })} /></Field>
          <div className="col-span-2"><ImageSlot label="Agency logo" value={d.agency.logo} onChange={(v) => set((n) => { n.agency.logo = v; })} /></div>
          <Field label="Terms & conditions (one per line)" className="col-span-2">
            <textarea rows={6} value={d.agency.terms} onChange={(e) => set((n) => { n.agency.terms = e.target.value; })} className="w-full rounded-md border border-slate-200 p-2 text-[12px] outline-none focus:border-[#0e8a85]" />
          </Field>
        </div>
      </Card>
    ),
    pricing: (
      <Card title="Pricing">
        <div className="grid grid-cols-2 gap-2.5">
          <Field label="Price per person"><TextIn type="number" value={d.pkg.pricePP} onChange={(v) => set((n) => { n.pkg.pricePP = num(v); })} /></Field>
          <Field label="Currency"><TextIn value={d.pkg.currency} onChange={(v) => set((n) => { n.pkg.currency = v; })} /></Field>
          <Field label={`Guests ${d.pricing.guestsAuto ? '(auto from guest list)' : ''}`}>
            <TextIn type="number" value={d.pricing.guestsAuto ? c.guestsN : d.pricing.guests} disabled={d.pricing.guestsAuto} onChange={(v) => set((n) => { n.pricing.guests = num(v); })} />
          </Field>
          <label className="flex items-end gap-1.5 pb-1.5 text-[11px] font-semibold text-slate-600"><input type="checkbox" checked={d.pricing.guestsAuto} onChange={(e) => set((n) => { n.pricing.guestsAuto = e.target.checked; n.pricing.guests = c.guestsN; })} />Count guests automatically</label>
          <Field label="Additional charges"><TextIn type="number" value={d.pricing.additional} onChange={(v) => set((n) => { n.pricing.additional = num(v); })} /></Field>
          <Field label="Discount"><TextIn type="number" value={d.pricing.discount} onChange={(v) => set((n) => { n.pricing.discount = num(v); })} /></Field>
          <Field label="Advance paid"><TextIn type="number" value={d.pricing.advance} onChange={(v) => set((n) => { n.pricing.advance = num(v); })} /></Field>
        </div>
        <table className="mt-3 w-full text-[12px]"><tbody>
          <tr className="border-t border-slate-100"><td className="py-1.5 text-slate-500">Package amount</td><td className="text-right font-semibold">{money(c.base, d.pkg.currency)}</td></tr>
          <tr className="border-t border-slate-100"><td className="py-1.5 font-bold text-[#173567]">Total</td><td className="text-right font-bold text-[#173567]">{money(c.total, d.pkg.currency)}</td></tr>
          <tr className="border-t border-slate-100"><td className="py-1.5 font-bold text-[#0e6f6b]">Balance</td><td className="text-right font-bold text-[#0e6f6b]">{money(c.balance, d.pkg.currency)}</td></tr>
        </tbody></table>
      </Card>
    ),
  };

  const isPreview = tab === 'preview';
  return (
    <div className="absolute inset-0 flex flex-col bg-slate-100">
      {/* top bar */}
      <div className="flex flex-wrap items-center gap-2 px-4 py-2.5 text-white" style={{ background: `linear-gradient(90deg, ${NAVY}, ${NAVY2})` }}>
        <Plane className="h-4 w-4 text-[#c9a24b]" />
        <div className="mr-auto"><div className="text-[14px] font-bold leading-tight">Tour Itinerary Voucher</div>
          <div className="text-[10.5px] text-slate-300">{d.pkg.destination} · {fmtDate(d.pkg.start)} – {fmtDate(d.pkg.end)}{dirty ? ' · unsaved changes' : ''}</div></div>
        <Btn tone="white" onClick={reset}><RotateCcw className="h-3.5 w-3.5" />Reset Changes</Btn>
        <Btn tone="white" onClick={() => setTab('preview')}><Eye className="h-3.5 w-3.5" />Preview Voucher</Btn>
        <Btn tone="gold" onClick={save} disabled={busy}><Save className="h-3.5 w-3.5" />Save Voucher</Btn>
        <Btn tone="teal" onClick={download} disabled={busy}><Download className="h-3.5 w-3.5" />{busy ? 'Working…' : 'Download PDF'}</Btn>
      </div>
      {/* tabs */}
      <div className="flex gap-0.5 overflow-x-auto border-b border-slate-200 bg-white px-3">
        {TABS.map(([k, l, Icon]) => (
          <button key={k} type="button" onClick={() => setTab(k)} className={`flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2 text-[12px] font-semibold transition ${tab === k ? 'border-[#0e8a85] text-[#0e6f6b]' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>
            <Icon className="h-3.5 w-3.5" />{l}
          </button>))}
      </div>
      {/* body */}
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {!isPreview && <div className="min-h-0 flex-1 overflow-y-auto p-3 lg:max-w-[600px] lg:flex-none lg:basis-[560px]">{loading ? <div className="p-6 text-center text-[12px] text-slate-500">Loading…</div> : body[tab]}</div>}
        <div className={`min-h-0 flex-1 overflow-auto ${isPreview ? 'p-4' : 'hidden border-l border-slate-200 bg-slate-200/60 p-3 lg:block'}`}>
          <div className="mx-auto flex flex-col items-center gap-3" style={{ width: isPreview ? PW * 1.1 : PW * 0.74 }}>
            <div style={{ zoom: isPreview ? 1.1 : 0.74 }} className="[&_.tiv-doc]:flex [&_.tiv-doc]:flex-col [&_.tiv-doc]:gap-3 [&_.tiv-page]:shadow-lg [&_.tiv-page]:ring-1 [&_.tiv-page]:ring-slate-300">
              <PageStack d={d} />
            </div>
          </div>
        </div>
      </div>
      {/* off-screen, unscaled copy used for the PDF so CRM chrome and zoom never leak in */}
      <div aria-hidden="true" style={{ position: 'fixed', left: -20000, top: 0, width: PW, pointerEvents: 'none' }}>
        <div ref={exportRef} style={{ width: PW, background: '#fff' }}><VoucherDoc d={d} /></div>
      </div>
    </div>
  );
}

// Pages are stacked with a gap in the on-screen preview; the export copy has none.
function PageStack({ d }) {
  return <VoucherDoc d={d} />;
}

export { VoucherDoc, DEFAULTS };
