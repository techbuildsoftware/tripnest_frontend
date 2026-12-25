import { hotelRoomAllocationText } from '../../../lib/roomAllocation';
import { sortVoucherFlights, sortVoucherRows, voucherVehicleLabel } from '../../../lib/voucherPresentation';
import { voucherTermEntries } from '../../../lib/voucherTerms';
import { cityImage, mealText, niceDate, splitPlaces } from '../../Quotations/PDFDesigner/components/designKit';
import LogoColor from '../../../assets/logo-color.png';

export const VOUCHER_SECTION_KEYS = ['cover', 'flights', 'hotels', 'transfers', 'tours', 'itinerary', 'importantNotes'];
export const VOUCHER_DESIGN_DEFAULTS = {
  companyName: 'TripNest Travel Tech Company Limited', tagline: 'Your Thailand travel partner', welcomeTitle: 'Travel Voucher', preparedForLabel: 'Prepared for',
  contactPhone: '+66 61 376 7464', contactEmail: 'tripnesttraveltech@gmail.com', contactWebsite: 'www.tripnest.com',
  showPassport: false, showDOB: false,
  // The designs run to the paper edge, so they carry their own margins.
  pdfSideMarginMm: 0, pdfTopMarginMm: 0, pdfContentScalePercent: 100, pdfFooterGapPercent: 10, pdfPageFillPercent: 90,
  pdfKeepSectionsTogether: true, pdfCardPaddingPercent: 100, pdfCardSpacingPercent: 100,
  sectionOrder: VOUCHER_SECTION_KEYS,
  sections: Object.fromEntries(VOUCHER_SECTION_KEYS.map((key) => [key, true])),
};

const iso = (value) => {
  const raw = String(value || '').trim();
  const local = raw.match(/^(\d{2})[-/](\d{2})[-/](\d{4})/);
  return local ? `${local[3]}-${local[2]}-${local[1]}` : raw.slice(0, 10);
};
const clean = (value) => (value === undefined || value === null || value === '-' || value === '—' ? '' : String(value).replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim());
const first = (...values) => values.map(clean).find(Boolean) || '';
const fileUrl = (value) => {
  if (!value) return '';
  if (typeof value === 'string') return value.trim();
  if (Array.isArray(value)) return value.map(fileUrl).find(Boolean) || '';
  return fileUrl(value.url || value.secureUrl || value.secure_url || value.imageUrl || value.src || value.path);
};
const imageOf = (item = {}) => { const url = fileUrl([item.imageUrl, item.image, item.images, item.hotelImage, item.photo, item.thumbnail]); return /tour_partner/.test(url) ? '' : url; };
const list = (...options) => options.find((option) => Array.isArray(option) && option.length) || [];
const nightsBetween = (from, to) => Math.max(0, Math.round((Date.parse(iso(to)) - Date.parse(iso(from))) / 86400000) || 0);
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const basis = (value) => { const text = clean(value); return /^sic\b/i.test(text) ? 'Shared' : /^(pvt|private)\b/i.test(text) ? 'Private' : text; };
export const hourOf = (time) => { const match = String(time || '').match(/(\d{1,2})[:.](\d{2})\s*(am|pm)?/i); if (!match) return null; const hour = Number(match[1]) % (match[3] ? 12 : 24); return hour + (/pm/i.test(match[3] || '') ? 12 : 0) + Number(match[2]) / 60; };
export const weekday = (date) => (Number.isNaN(Date.parse(iso(date))) ? '' : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][new Date(`${iso(date)}T00:00:00Z`).getUTCDay()]);

const ROOM_WORDS = { SGL: 'single', DBL: 'double', CWB: 'child with bed', CNB: 'child without bed' };
const roomWords = (value) => (/on request/i.test(value) ? '' : value.replace(/\b(SGL|DBL|CWB|CNB)\b/g, (code) => ROOM_WORDS[code]).replace(/\bRoom(s?)\b/g, 'room$1'));

const serviceView = (item, index) => {
  const type = first(item.type, item.serviceType) || 'Service';
  return {
    id: item.id || index, type, date: iso(item.serviceDate || item.date), name: first(item.name, item.variantName, item.label) || type,
    from: first(item.pickupFrom, item.pickupPoint, item.origin, item.fromSector), to: first(item.dropAt, item.dropPoint, item.dropOff, item.dropTo, item.destination, item.toSector),
    time: first(item.fromTime, item.pickupTime, item.time, item.departure), end: first(item.toTime, item.arrivalTime, item.dropUpTime, item.dropTime, item.arrival),
    duration: first(item.duration), basis: basis(item.basis || item.transferKind || item.transferType), vehicle: clean(voucherVehicleLabel(item)),
    flightNo: first(item.flightNo, item.airlineFlight), remarks: first(item.remarks, item.notes, item.plannerNote), confirmationNo: first(item.confirmationNo, item.confirmationNumber), image: imageOf(item),
  };
};
const byTime = (a, b) => (hourOf(a.time) ?? 99) - (hourOf(b.time) ?? 99);

/** One clean model for every voucher design. Empty values are left out, so no design prints blank rows. */
export function voucherData({ settings, booking: source, voucher: override, brand, data }) {
  const booking = source || {}; const voucher = override || booking.voucher || {}; const live = data || {};
  const cfg = { ...VOUCHER_DESIGN_DEFAULTS, ...(settings || {}), sections: { ...VOUCHER_DESIGN_DEFAULTS.sections, ...(settings?.sections || {}) } };
  // An agent's voucher shows only the agent's own name, logo and contacts, never ours.
  const agent = Boolean(brand?.isAgent);
  const services = sortVoucherRows(list(voucher.services, booking.services));
  const isTransfer = (item) => /^transfers?$/i.test(item.type || item.serviceType || '');
  const hotels = sortVoucherRows(list(live.hotels, voucher.hotels, booking.hotels, services.filter((item) => item.type === 'Hotel'))).map((hotel, index) => ({
    id: hotel.id || index, name: first(hotel.name, hotel.hotel, hotel.hotelName) || 'Hotel', city: first(hotel.itineraryDestination, hotel.city, hotel.destination), address: first(hotel.address),
    checkIn: iso(hotel.checkIn), checkOut: iso(hotel.checkOut), nights: nightsBetween(hotel.checkIn, hotel.checkOut) || Number(hotel.nights || 0), room: first(hotel.roomType, hotel.roomCat),
    rooms: roomWords(clean(hotelRoomAllocationText(hotel, booking))), meal: mealText(clean(hotel.mealPlan)), confirmationNo: first(hotel.confirmationNo, hotel.confirmationNumber, hotel.confirmation), request: first(hotel.specialRequest, hotel.specialRequests), image: imageOf(hotel),
  }));
  const flights = sortVoucherFlights(list(live.flights, voucher.flights, booking.flights)).map((flight, index) => ({
    id: flight.id || index, date: iso(flight.date || flight.serviceDate), name: [first(flight.airlineFlight, flight.airline), clean(flight.flightNo)].filter((part, i, parts) => part && !(i && parts[0].includes(part))).join(' ') || 'Flight',
    from: first(flight.fromSector, flight.sector), to: first(flight.toSector), departure: first(flight.departure, flight.fromTime), arrival: first(flight.arrival, flight.arrivalTime), pnr: first(flight.pnr),
  }));
  const transfers = list(live.transfers, services.filter(isTransfer), booking.transfers).map((item, index) => ({ ...serviceView(item, index), type: 'Transfer' }));
  const tours = list(live.activities, services.filter((item) => !isTransfer(item) && item.type !== 'Hotel'), booking.tours).map((item, index) => { const view = serviceView(item, index); return /^(sic|pvt|private|ticket)/i.test(view.type) ? { ...view, type: 'Sightseeing', basis: view.basis || basis(view.type) } : view; });
  const saved = sortVoucherRows(list(live.itinerary, voucher.itinerary, booking.itinerary));
  const all = [...transfers, ...tours];
  const dates = [...new Set([...all.map((item) => item.date), ...hotels.map((hotel) => hotel.checkIn)].filter(Boolean))].sort();
  const days = (saved.length ? saved : dates.map((date) => ({ date }))).map((day, index) => {
    const date = iso(day.date);
    const items = (day.services?.length ? day.services.filter((item) => item.type !== 'Hotel').map(serviceView) : all.filter((item) => item.date && item.date === date)).sort(byTime);
    const checkIn = hotels.find((hotel) => hotel.checkIn && hotel.checkIn === date); const checkOut = hotels.find((hotel) => hotel.checkOut && hotel.checkOut === date);
    const stay = hotels.find((hotel) => hotel.checkIn <= date && date < hotel.checkOut);
    const city = first(day.destination, stay?.city, checkOut?.city);
    const title = first(day.title) || items.find((item) => item.type !== 'Transfer')?.name || (checkIn ? `Check in at ${checkIn.name}` : items[0]?.name) || 'Day at leisure';
    const note = first(day.description);
    return { day: day.day || index + 1, date, title, city, note: note === title ? '' : note, items, checkIn, checkOut, stay, image: items.find((item) => item.type !== 'Transfer' && item.image)?.image || cityImage(`${title} ${city}`) };
  });
  const people = list(live.guests, voucher.guests, booking.guests).map((guest, index) => ({
    id: guest.id || index, name: first(guest.name), type: first(guest.type), leader: Boolean(guest.isLeader), gender: first(guest.gender), nationality: first(guest.nationality),
    passport: cfg.showPassport ? first(guest.passport, guest.passportNo) : '', dob: cfg.showDOB ? niceDate(iso(guest.dob)) : '', phone: first(guest.phone), email: first(guest.email),
  })).filter((guest) => guest.name);
  const leader = people.find((guest) => guest.leader) || people[0] || {};
  const adults = Number(booking.adults || 0) || people.filter((guest) => !/child|infant/i.test(guest.type)).length; const children = Number(booking.children || 0); const infants = Number(booking.infants || 0);
  const start = iso(booking.arrivalDate || booking.travelDate || days[0]?.date); const end = iso(booking.departureDate || booking.endDate || days[days.length - 1]?.date);
  const nights = nightsBetween(start, end);
  const places = splitPlaces((Array.isArray(booking.destinations) && booking.destinations.length && !booking.destination ? booking.destinations.join(', ') : clean(booking.destination)).replace(/•|\|/g, ','));
  let terms = voucherTermEntries(voucher);
  if (!terms.length && Array.isArray(booking.importantNotes) && booking.importantNotes.length) terms = [['Important notes', `<ul>${booking.importantNotes.map((note) => `<li>${clean(typeof note === 'string' ? note : `${note.title}: ${note.text}`)}</li>`).join('')}</ul>`]];
  return {
    cfg, booking, hotels, flights, transfers, tours, days,
    // One guest with nothing but a name is already shown in the header.
    guests: people.length > 1 || people.some((guest) => guest.passport || guest.dob || guest.nationality) ? people : [], terms, places, nights, start, end,
    company: agent ? first(brand.name) : first(cfg.companyName), tagline: agent ? '' : clean(cfg.tagline), logo: agent ? brand.logo || '' : cfg.logo || LogoColor,
    contacts: (agent ? [brand.phone, brand.email, brand.website] : [cfg.contactPhone, cfg.contactEmail, cfg.contactWebsite]).map(clean).filter(Boolean),
    title: clean(cfg.welcomeTitle) || 'Travel Voucher', preparedFor: clean(cfg.preparedForLabel) || 'Prepared for',
    code: clean(booking.id), voucherNo: first(voucher.voucherNo, booking.voucherNo), confirmed: !/cancel|pending/i.test(booking.status || 'Confirmed'), status: /cancel/i.test(booking.status || '') ? 'Cancelled' : /pending/i.test(booking.status || '') ? 'Pending' : 'Confirmed',
    guest: leader.name || clean(booking.guestName) || 'Guest', phone: leader.phone || clean(booking.guestPhone), email: leader.email || clean(booking.guestEmail),
    pax: [plural(adults, 'adult'), children ? plural(children, 'child', 'children') : '', infants ? plural(infants, 'infant') : ''].filter(Boolean).join(', '), travellers: adults + children + infants, travellerWord: children || infants ? 'travellers' : adults === 1 ? 'adult' : 'adults',
    headline: places.length > 1 ? `${places.slice(0, -1).join(', ')} & ${places[places.length - 1]}` : places[0] || 'Thailand',
    duration: nights ? `${plural(nights, 'night')}, ${plural(nights + 1, 'day')}` : '', dates: [niceDate(start), niceDate(end)].filter(Boolean).join(' – '),
    cover: cityImage(places[0]), closing: cityImage(places[places.length - 1]),
  };
}

/** Guest columns that hold at least one value. */
export const guestColumns = (d) => [['Guest', 'name'], ['Type', 'type'], ['Gender', 'gender'], ['Nationality', 'nationality'], ['Passport', 'passport'], ['Date of birth', 'dob']].filter(([, key]) => d.guests.some((guest) => guest[key]));
/** Short facts for a transfer or tour. */
export const serviceBits = (item) => [item.time && (item.end ? `${item.time} – ${item.end}` : item.time), item.duration, item.basis, item.vehicle, item.flightNo && `Flight ${item.flightNo}`].filter(Boolean);
