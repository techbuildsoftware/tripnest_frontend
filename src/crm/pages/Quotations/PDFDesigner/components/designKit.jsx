import React from 'react';
import { BedDouble, CalendarCheck, Camera, Car, Check, Clock, DoorOpen, Moon, Plane, Ship, Ticket, UserRound, UsersRound, Utensils } from 'lucide-react';
import phuketImg from '../../../../assets/thailand_phuket.jpg';
import krabiImg from '../../../../assets/thailand_krabi.jpg';
import bangkokImg from '../../../../assets/thailand_bangkok.jpg';
import chiangmaiImg from '../../../../assets/thailand_chiangmai.jpg';
import samuiImg from '../../../../assets/thailand_kohsamui.jpg';
import phiphiImg from '../../../../assets/thailand_phiphi.jpg';
import roomImg from '../../../../assets/tour_hotel.jpg';
import { DEFAULT_PDF_CONFIG, resolveCoverImage } from '../data/pdfConfig';
import { quotationPassengerPrices, quotationTotals } from '../data/quotationPdf';
import { RichText, ServiceDescription } from './PDFPrimitives';

/* Shared by the four flowing quotation designs. Rules that keep the PDF clean:
   - nothing has a fixed text height, nowrap or ellipsis, so text is never cut;
   - `data-pdf-atom` marks a block that must stay on one page;
   - `data-pdf-keep-next` keeps a heading with the block after it;
   - `data-pdf-gap` marks where spare page space may be shared out;
   - `data-pdf-fill` is the closing panel, which grows to finish the last page. */

const CITY_IMAGES = [
  [/phi\s*phi|maya/i, phiphiImg], [/phuket/i, phuketImg], [/krabi|ao\s*nang|island/i, krabiImg], [/samui|phangan|tao/i, samuiImg],
  [/chiang/i, chiangmaiImg], [/bangkok|ayutthaya|pattaya|hua\s*hin/i, bangkokImg],
];
export const cityImage = (name) => CITY_IMAGES.find(([pattern]) => pattern.test(String(name || '')))?.[1] || phuketImg;

export const splitPlaces = (value) => [...new Set(String(value || '').split(/\s*(?:,|\+|→|&|\/|\band\b)\s*/i).map((item) => item.trim()).filter(Boolean))];

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const niceDate = (value, withYear = true) => {
  const match = String(value || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return String(value || '');
  return `${Number(match[3])} ${MONTHS[Number(match[2]) - 1]}${withYear ? ` ${match[1]}` : ''}`;
};
export const pad = (value) => String(value).padStart(2, '0');
const list = (value) => (Array.isArray(value) ? value : value ? [value] : []).map((item) => String(item || '').trim()).filter(Boolean);

const FONTS = { inter: 'Inter, sans-serif', georgia: 'Georgia, serif', roboto: 'Roboto, sans-serif', manrope: 'Manrope, sans-serif', poppins: 'Poppins, sans-serif' };

export function designData(quotation = {}, config = {}, ownAccent) {
  const places = splitPlaces(quotation.destination);
  const currency = quotation.currency || 'THB';
  const money = (n) => `${currency === 'THB' ? '฿' : `${currency} `}${Math.round(Number(n || 0)).toLocaleString()}`;
  const prices = quotationPassengerPrices(quotation);
  const customCover = config.coverImageUrl || (config.coverImage && config.coverImage !== DEFAULT_PDF_CONFIG.coverImage);
  // Count nights from the travel dates, so the figure always agrees with the duration shown beside it.
  const span = (Date.parse(String(quotation.travelEndDate || '').slice(0, 10)) - Date.parse(String(quotation.travelStartDate || '').slice(0, 10))) / 86400000;
  const nights = span > 0 ? Math.round(span) : (quotation.hotels || []).reduce((sum, hotel) => sum + Number(hotel.nights || 0), 0);
  const adults = Number(quotation.adults || 0); const children = Number(quotation.children || 0); const rooms = Number(quotation.rooms || 0);
  return {
    q: quotation, places, money, nights,
    accent: config.accentColor && config.accentColor.toUpperCase() !== DEFAULT_PDF_CONFIG.accentColor.toUpperCase() ? config.accentColor : ownAccent,
    font: FONTS[config.fontStyle] || FONTS.inter,
    brand: quotation.companyDetails?.name || quotation.agent?.name || 'TripNest',
    contact: [quotation.companyDetails?.phone, quotation.companyDetails?.email, quotation.companyDetails?.website, quotation.companyDetails?.address].filter(Boolean),
    logo: config.logo === 'none' ? '' : quotation.logo,
    cover: customCover ? resolveCoverImage(config) : cityImage(places[0]),
    showPrice: config.showClientPrice !== false,
    total: money(quotationTotals(quotation).totalSelling || quotation.totalPrice),
    perPerson: prices.hasDifferentChildPrice ? `${money(prices.adult)} per adult · ${money(prices.child)} per child` : `${money(prices.adult)} per person`,
    party: [`${adults} adult${adults === 1 ? '' : 's'}`, children ? `${children} child${children === 1 ? '' : 'ren'}` : ''].filter(Boolean).join(', '),
    rooms: rooms ? `${rooms} room${rooms === 1 ? '' : 's'}` : '',
    dates: [niceDate(quotation.travelStartDate), niceDate(quotation.travelEndDate)].filter(Boolean).join(' – '),
    days: quotation.itinerary || [], hotels: quotation.hotels || [],
    inclusions: list(quotation.inclusions), exclusions: list(quotation.exclusions),
    payment: list(quotation.paymentTerms), cancellation: list(quotation.cancellationPolicy),
    notes: quotation.termsHtml ? [] : list(quotation.importantNotes), termsHtml: quotation.termsHtml || '',
    serviceImages: (service) => {
      const type = String(service?.type || '').toLowerCase();
      if (type === 'hotel') return config.showHotelImages !== false;
      if (type === 'transfer') return Boolean(config.showTransferImages);
      return config.showActivityImages !== false;
    },
    showHotelImages: config.showHotelImages !== false,
    showServicePrice: !config.clientPreview,
  };
}

/** The itinerary photo: the day's own picture, or a photo of that destination. */
export const dayImage = (day) => {
  const activity = (day.services || []).find((service) => /sightseeing|activity|yacht/i.test(service.type || '') && service.image && !/photo-1510915361894|assets\/tour_/.test(service.image));
  return activity?.image || cityImage(`${day.title || ''} ${day.destination || ''}`);
};

/**
 * A photo box. It uses a real <img>, not a CSS background: the PDF builder draws
 * backgrounds at screen size, which made photos soft in print. If a picture
 * cannot be loaded, a bundled photo of the place (or a room) takes over.
 */
export function Photo({ src, place, room, tint = '#1b4b6b', style, children, ...rest }) {
  const fallback = room ? roomImg : cityImage(place);
  const { borderRadius } = style || {};
  return (
    <div {...rest} style={{ position: 'relative', zIndex: 0, overflow: 'hidden', backgroundColor: tint, ...style }}>
      <img src={src || fallback} alt="" onError={(event) => { if (event.currentTarget.dataset.swapped) return; event.currentTarget.dataset.swapped = '1'; event.currentTarget.src = fallback; }}
        style={{ position: 'absolute', zIndex: -1, left: 0, top: 0, width: '100%', height: '100%', maxWidth: 'none', objectFit: 'cover', objectPosition: 'center', borderRadius, display: 'block' }} />
      {children}
    </div>
  );
}

const ICONS = { hotel: BedDouble, transfer: Car, flight: Plane, sightseeing: Camera, activity: Camera, meal: Utensils, restaurant: Utensils, yacht: Ship, ferry: Ship, guide: UserRound };
export function ServiceIcon({ type, size = 13, color = '#fff' }) {
  const Icon = ICONS[String(type || '').toLowerCase()] || Ticket;
  return <Icon size={size} color={color} strokeWidth={2} />;
}

export const serviceTitle = (service) => service.label || service.name || service.type || 'Service';

const MEALS = { RO: 'Room only', RB: 'Breakfast included', BB: 'Breakfast included', CP: 'Breakfast included', HB: 'Breakfast & dinner', MAP: 'Breakfast & dinner', FB: 'All meals', AP: 'All meals', AI: 'All inclusive' };
export const mealText = (value) => MEALS[String(value || '').trim().toUpperCase()] || String(value || '');
const ROOMS = [['sgl', 'single'], ['dbl', 'double'], ['adultExtraBed', 'extra bed'], ['cwb', 'child with bed'], ['cnb', 'child without bed'], ['inf', 'infant']];
const roomsText = (allocation, fallback) => {
  if (allocation && typeof allocation === 'object') {
    const parts = ROOMS.filter(([key]) => Number(allocation[key] || 0) > 0).map(([key, label]) => `${allocation[key]} ${label}`);
    if (parts.length) return parts.join(' + ');
  }
  const words = { SGL: 'single', DBL: 'double', CWB: 'child with bed', CNB: 'child without bed' };
  const text = typeof allocation === 'string' ? allocation : fallback || '';
  return /on request/i.test(text) ? '' : String(text).replace(/\b(SGL|DBL|CWB|CNB)\b/g, (code) => words[code]);
};
const basisText = (value) => {
  const text = String(value || '').trim();
  if (/^sic$/i.test(text)) return 'Shared transfer';
  if (/^(pvt|private)$/i.test(text)) return 'Private transfer';
  return text;
};
const clean = (value) => String(value || '').trim();

// One ink colour for every highlight, so the document reads as one calm, professional page.
export const INK = '#14284b';
export const serviceTone = () => INK;

/** What a client looks for first in each service. The first fact is the one that stands out most. */
export function serviceFacts(service = {}) {
  const type = clean(service.type).toLowerCase();
  const vehicle = clean(service.vehicleName || service.vehicleLabel);
  const basis = basisText(service.basisLabel || service.basis);
  if (type === 'hotel') return [
    service.nights && [Moon, `${service.nights} night${Number(service.nights) === 1 ? '' : 's'}`],
    clean(service.roomType || service.roomCat) && [BedDouble, clean(service.roomType || service.roomCat)],
    mealText(service.mealPlan || service.meal) && [Utensils, mealText(service.mealPlan || service.meal)],
    roomsText(service.roomAllocation) && [DoorOpen, roomsText(service.roomAllocation)],
  ].filter(Boolean);
  if (type === 'flight') return [
    (service.departure || service.arrival) && [Clock, [service.departure, service.arrival].filter(Boolean).join(' → ')],
    (service.fromSector || service.toSector) && [Plane, [service.fromSector, service.toSector].filter(Boolean).join(' → ')],
    clean(service.airlineFlight || service.flightNo) && [Ticket, clean(service.airlineFlight || service.flightNo)],
  ].filter(Boolean);
  if (type === 'transfer') return [
    basis && [UsersRound, basis], vehicle && [Car, vehicle], clean(service.time) && [Clock, `Pick-up ${clean(service.time)}`],
  ].filter(Boolean);
  return [
    clean(service.time) && [Clock, clean(service.time)], clean(service.duration) && [Clock, clean(service.duration)],
    basis && [UsersRound, basis], vehicle && basis !== 'Ticket Only' && [Car, vehicle], clean(service.variantName) && !clean(service.label || service.name).includes(clean(service.variantName)) && [Ticket, clean(service.variantName)],
  ].filter(Boolean);
}
export const hotelFacts = (hotel = {}) => [
  hotel.nights && [Moon, `${hotel.nights} night${Number(hotel.nights) === 1 ? '' : 's'}`],
  hotel.roomType && [BedDouble, hotel.roomType],
  hotel.mealPlan && [Utensils, mealText(hotel.mealPlan)],
  hotel.checkIn && [CalendarCheck, `Check-in ${niceDate(hotel.checkIn)}`],
  roomsText(hotel.roomAllocation) && [DoorOpen, roomsText(hotel.roomAllocation)],
].filter(Boolean);

/** Highlighted facts: the first is a solid badge, the rest are outlined. */
export function Facts({ facts, tone, size = 8.6 }) {
  if (!facts.length) return null;
  return <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 4 }}>{facts.map(([Icon, text], index) => (
    <span key={text} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, borderRadius: 5, padding: '2px 7px', fontSize: size, fontWeight: 700, lineHeight: 1.3, background: index ? '#fff' : tone, border: `1px solid ${index ? `${tone}40` : tone}`, color: index ? tone : '#fff' }}><Icon size={size + 1.5} color={index ? tone : '#fff'} strokeWidth={2.4} style={{ flexShrink: 0 }} />{text}</span>
  ))}</div>;
}

/** What is included in one service, as ticks. */
export function Includes({ items, size = 8.6, color = INK }) {
  const list = (Array.isArray(items) ? items : []).filter(Boolean);
  if (!list.length) return null;
  return <div style={{ display: 'flex', flexWrap: 'wrap', gap: '2px 10px', marginTop: 4 }}>{list.map((item) => <span key={item} style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: size, fontWeight: 700, color }}><Check size={size + 1.5} color={color} strokeWidth={3.2} style={{ flexShrink: 0 }} />{item}</span>)}</div>;
}

/** Highlighted facts, inclusions and description for one service. Used by every design. */
export function ServiceHighlights({ service, color = '#5b6b80', size = 8.6, showPrice = false, tone }) {
  const facts = serviceFacts(service);
  const title = clean(service.label || service.name).toLowerCase().replace(/\s+/g, ' ');
  // The route is worth a line only when the title does not already say it.
  const route = clean(service.type).toLowerCase() === 'transfer' ? [service.origin || service.pickupFrom, service.destination || service.dropTo].filter(Boolean) : [];
  const routeLine = route.length === 2 && !(title.includes(String(route[0]).toLowerCase()) && title.includes(String(route[1]).toLowerCase())) ? route.join(' → ') : '';
  const plain = !facts.length && service.detail ? service.detail : routeLine;
  return <>
    <Facts facts={facts} tone={tone || serviceTone(service.type)} size={size} />
    {plain && <div style={{ fontSize: size, color, lineHeight: 1.45, marginTop: 3 }}>{plain}</div>}
    <Includes items={service.inclusions} size={size} color={tone || INK} />
    <ServiceDescription service={{ ...service, inclusions: [] }} color={color} fontSize={size} marginTop={3} showPrice={showPrice} />
  </>;
}

export function ServiceText({ service, d, color, size = 8.6, tone }) {
  const price = Number(service.sellingPrice || service.selling || service.totalSellingPrice || 0);
  return <>
    <ServiceHighlights service={service} color={color} size={size} showPrice={d.showServicePrice} tone={tone} />
    {d.showServicePrice && price > 0 && <div style={{ fontSize: size, fontWeight: 700, color, marginTop: 2 }}>Selling: {d.money(price)}</div>}
  </>;
}

/** Counts that show at once how much the package holds. */
export function tripCounts(d) {
  const services = d.days.flatMap((day) => day.services || []);
  const count = (pattern) => services.filter((service) => pattern.test(service.type || '')).length;
  const plural = (n, one, many = `${one}s`) => (n === 1 ? one : many);
  const hotels = new Set(d.hotels.map((hotel) => hotel.name)).size;
  const tours = count(/sightseeing|activity|yacht/i); const transfers = count(/transfer|ferry/i); const meals = count(/meal|restaurant/i); const flights = count(/flight/i);
  return [
    [Moon, d.nights, plural(d.nights, 'night'), INK], [BedDouble, hotels, plural(hotels, 'hotel'), INK],
    [Camera, tours, plural(tours, 'tour'), INK], [Car, transfers, plural(transfers, 'transfer'), INK],
    [Plane, flights, plural(flights, 'flight'), INK], [Utensils, meals, plural(meals, 'special meal'), INK],
  ].filter(([, n]) => n > 0);
}
export function TripCounts({ d, background = '#fff', border = '#e2e8f0', color = '#14213d', numberFont, radius = 11, tone }) {
  const counts = tripCounts(d);
  if (!counts.length) return null;
  return <div data-pdf-atom data-pdf-gap style={{ display: 'flex', background, border: `1px solid ${border}`, borderRadius: radius, padding: '10px 4px', marginTop: 12 }}>{counts.map(([Icon, n, label], index) => (
    <div key={label} style={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, borderLeft: index ? `1px solid ${border}` : 'none', padding: '0 4px' }}><Icon size={17} color={tone || color} strokeWidth={2.1} style={{ flexShrink: 0 }} /><span style={{ lineHeight: 1.1 }}><b style={{ display: 'block', fontSize: 16, fontWeight: 900, color, fontFamily: numberFont }}>{n}</b><span style={{ fontSize: 8, color, opacity: .75 }}>{label}</span></span></div>
  ))}</div>;
}

/** Inclusions, exclusions, payment, cancellation and terms. Empty groups are left out completely. */
export function closingGroups(d) {
  return [
    ['Included', d.inclusions, 'yes'], ['Not included', d.exclusions, 'no'],
    ['Payment terms', d.payment, 'dot'], ['Cancellation policy', d.cancellation, 'dot'],
  ].filter(([, items]) => items.length);
}

export function Terms({ d, color, size = 8.5 }) {
  if (d.termsHtml) return <RichText html={d.termsHtml} style={{ fontSize: size, lineHeight: 1.55, color }} />;
  return d.notes.map((note) => <p key={note} style={{ margin: '0 0 3px', fontSize: size, lineHeight: 1.55, color }}>{note}</p>);
}
export const hasTerms = (d) => Boolean(d.termsHtml || d.notes.length);

/** Pairs items into full-width rows, so an odd last item fills its row instead of leaving a gap. */
export const pairs = (items) => items.reduce((rows, item, index) => { if (index % 2) rows[rows.length - 1].push(item); else rows.push([item]); return rows; }, []);

export function Flow({ d, background, footerColor, color = '#1b2a41', children }) {
  return (
    <div className="a4-page" data-pdf-flow="true" data-pdf-page-color={background} data-pdf-footer-color={footerColor} data-pdf-footer={`${d.brand}  ·  ${d.q.quotationNo || 'Quotation'}`}
      style={{ width: '100%', background, color, fontFamily: d.font, fontSize: 9, lineHeight: 1.45, boxSizing: 'border-box', overflowWrap: 'break-word' }}>
      {children}
    </div>
  );
}

/** Inclusions, exclusions and terms for the older designs, which used to leave them out. */
export function ClosingDetails({ quotation, config, skipIncluded, ink, accent, muted, border }) {
  const d = designData(quotation, config);
  const groups = closingGroups(d).filter(([, , kind]) => !(skipIncluded && kind === 'yes'));
  const title = { fontSize: 10, fontWeight: 900, color: ink, borderBottom: `2px solid ${accent}`, paddingBottom: 3, marginBottom: 5 };
  return <>
    {pairs(groups).map((row, r) => <div key={r} data-pdf-atom style={{ display: 'flex', gap: 14, margin: '12px 0' }}>{row.map(([name, items]) => (
      <div key={name} style={{ flex: 1, minWidth: 0, background: '#fff', border: `1px solid ${border}`, borderRadius: 10, padding: '9px 12px' }}><div style={title}>{name}</div>{items.map((item) => <div key={item} style={{ fontSize: 8, color: muted, lineHeight: 1.5 }}>• {item}</div>)}</div>))}</div>)}
    {hasTerms(d) && <div style={{ margin: '12px 0' }}><div data-pdf-keep-next style={title}>Terms and conditions</div><Terms d={d} color={muted} size={8} /></div>}
  </>;
}

/** Closing photo with a white contact strip. It grows to finish the last page. */
export function ClosingPhoto({ d, src, ink = INK, title, note, titleFont }) {
  return (
    <Photo src={src || d.cover} place={d.places[0]} tint="#dfe5ee" style={{ width: '100%', marginTop: 14 }}>
      <div data-pdf-atom data-pdf-fill style={{ minHeight: 170, boxSizing: 'border-box', display: 'flex', alignItems: 'flex-end' }}>
        <div style={{ width: '100%', boxSizing: 'border-box', background: '#fff', borderTop: `3px solid ${ink}`, padding: '15px 26px 18px', color: ink, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 22, fontFamily: d.font }}>
          <div><div style={{ fontSize: 18, fontWeight: titleFont ? 400 : 900, lineHeight: 1.2, fontFamily: titleFont }}>{title}</div><div style={{ fontSize: 9.2, marginTop: 2 }}>{note}</div></div>
          <div style={{ textAlign: 'right', fontSize: 9.2, fontWeight: 700, lineHeight: 1.5, flexShrink: 0, maxWidth: 240 }}>{d.contact.map((item) => <div key={item}>{item}</div>)}</div>
        </div>
      </div>
    </Photo>
  );
}
export function ClosingBand({ quotation, config, ink }) {
  const d = designData(quotation, config);
  return <ClosingPhoto d={d} ink={ink} title="See you in Thailand" note={`With warm regards, ${d.brand}`} />;
}

/** White header with the company on the left and the quotation number on the right. */
export function BrandBar({ d, ink = INK, muted = '#5b6880', label }) {
  const { q } = d;
  return <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, padding: '15px 26px', background: '#fff', color: ink }}>
    <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>{d.logo && <img src={d.logo} alt="" style={{ height: 32, maxWidth: 90, objectFit: 'contain' }} />}<div><div style={{ fontSize: 15, fontWeight: 900, lineHeight: 1.2 }}>{d.brand}</div>{label && <div style={{ fontSize: 8.6, color: muted }}>{label}</div>}</div></div>
    <div style={{ textAlign: 'right' }}><div style={{ fontSize: 12, fontWeight: 900 }}>{q.quotationNo}</div><div style={{ fontSize: 8.6, color: muted }}>{q.validUntil ? `Valid until ${niceDate(q.validUntil)}` : niceDate(q.quotationDate)}</div></div>
  </div>;
}
