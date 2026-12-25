import React from 'react';
import { BedDouble, CalendarDays, Clock, MapPin, UsersRound } from 'lucide-react';
import { BrandBar, ClosingPhoto, Facts, hotelFacts, TripCounts, closingGroups, dayImage, designData, Flow, hasTerms, niceDate, pad, pairs, Photo, ServiceIcon, ServiceText, serviceTitle, splitPlaces, Terms } from './designKit';

const INK = '#14284b'; const MUTED = '#5b6880'; const RULE = '#dfe5ee';
const LINES = [INK];

/** Quotation as a transit map: one line through every destination, one station per day. */
export function JourneyMapTemplate({ quotation, config }) {
  const d = designData(quotation, config, INK); const { q } = d;
  // Follow the day list so the map always matches the itinerary underneath it.
  const legs = [];
  d.days.forEach((day, i) => {
    const place = splitPlaces(day.destination).pop() || legs[legs.length - 1]?.place || d.places[0] || 'Thailand';
    if (legs[legs.length - 1]?.place !== place) legs.push({ place, days: [] });
    legs[legs.length - 1].days.push({ ...day, day: day.day || i + 1 });
  });
  const stops = legs.length ? legs : d.places.map((place) => ({ place, days: [] }));
  const colorOf = (i) => LINES[i % LINES.length];
  const rows = []; for (let i = 0; i < stops.length; i += 5) rows.push(stops.slice(i, i + 5).map((stop, k) => ({ ...stop, i: i + k })));
  const Title = ({ children }) => <div data-pdf-keep-next data-pdf-gap style={{ fontSize: 15, fontWeight: 900, color: INK, margin: '18px 0 9px', letterSpacing: '-.01em' }}>{children}</div>;
  // Every block draws its own piece of line, so the line stays unbroken across pages.
  const Track = ({ color, station, last, children, pad: gap = 9, ...rest }) => (
    <div {...rest} style={{ position: 'relative', paddingLeft: 58, paddingBottom: gap }}>
      <span style={{ position: 'absolute', left: 22, top: station === 'first' ? 17 : 0, bottom: last ? 'auto' : 0, height: last ? 17 : 'auto', width: 6, background: color }} />
      {children}
    </div>
  );
  return (
    <Flow d={d} background="#ffffff" footerColor={MUTED}>
      <BrandBar d={d} ink={INK} muted={MUTED} label={q.companyDetails?.tagline} />
      <Photo src={d.cover} place={d.places[0]} tint={RULE} data-pdf-cover style={{ minHeight: 130 }} />
      <div style={{ padding: '17px 26px 0', color: INK }}>
        <div style={{ fontSize: 26, fontWeight: 900, lineHeight: 1.15, letterSpacing: '-.02em' }}>{q.guest?.name ? `${q.guest.name}, here is your route` : 'Here is your route'}</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 18px', marginTop: 9, fontSize: 10, fontWeight: 700 }}>
          {[[CalendarDays, d.dates], [Clock, q.duration], [UsersRound, d.party], [BedDouble, d.rooms]].filter(([, text]) => text).map(([Icon, text]) => <span key={text} style={{ display: 'flex', gap: 5, alignItems: 'center' }}><Icon size={13} color={INK} />{text}</span>)}
        </div>
      </div>

      <div style={{ padding: '0 26px 6px' }}>
        <div data-pdf-atom style={{ display: 'flex', gap: 16, alignItems: 'stretch', paddingTop: 20 }}>
          <div style={{ flex: 1, minWidth: 0 }}>{rows.map((row, r) => <div key={r} style={{ display: 'flex', marginBottom: r === rows.length - 1 ? 0 : 14 }}>{row.map((stop, k) => (
            <div key={k} style={{ flex: 1, minWidth: 0, position: 'relative', textAlign: 'center', padding: '0 3px' }}>
              {stop.i > 0 && k > 0 && <span style={{ position: 'absolute', left: 0, width: '50%', top: 9, height: 6, background: colorOf(stop.i - 1) }} />}
              {(k < row.length - 1 || r < rows.length - 1) && <span style={{ position: 'absolute', right: 0, width: '50%', top: 9, height: 6, background: colorOf(stop.i) }} />}
              <span style={{ position: 'relative', display: 'block', margin: '0 auto', boxSizing: 'border-box', width: 24, height: 24, borderRadius: 12, background: '#fff', border: `6px solid ${colorOf(stop.i)}` }} />
              <div style={{ fontSize: 10.5, fontWeight: 900, color: INK, marginTop: 5, lineHeight: 1.25 }}>{stop.place}</div>
              {stop.days.length > 0 && <div style={{ fontSize: 8.3, color: MUTED }}>{stop.days.length === 1 ? `Day ${stop.days[0].day}` : `Days ${stop.days[0].day}–${stop.days[stop.days.length - 1].day}`}</div>}
            </div>))}</div>)}</div>
          {d.showPrice && <div style={{ width: 158, flexShrink: 0, border: `2px solid ${INK}`, borderRadius: 12, padding: '10px 13px', boxSizing: 'border-box' }}><div style={{ fontSize: 8.5, fontWeight: 800, color: MUTED }}>Total package price</div><div style={{ fontSize: 23, fontWeight: 900, color: INK, lineHeight: 1.15 }}>{d.total}</div><div style={{ fontSize: 8.5, color: MUTED, marginTop: 3 }}>{d.perPerson}</div></div>}
        </div>

        <TripCounts d={d} border={RULE} color={INK} />

        {d.hotels.length > 0 && <><Title>Where you stay</Title>
          <div>{d.hotels.map((hotel, i) => { const leg = stops.findIndex((stop) => stop.place && String(hotel.city || '').toLowerCase().includes(stop.place.toLowerCase())); return (
            <div key={i} data-pdf-atom data-pdf-gap style={{ display: 'flex', gap: 11, alignItems: 'center', padding: '8px 0', borderTop: `1px solid ${RULE}` }}>
              <span style={{ width: 6, alignSelf: 'stretch', borderRadius: 3, background: colorOf(leg < 0 ? i : leg) }} />
              {d.showHotelImages && <Photo src={hotel.image} room tint="#9fb3c8" style={{ width: 92, height: 60, borderRadius: 8, flexShrink: 0 }} />}
              <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontSize: 9, fontWeight: 600, color: MUTED }}>{hotel.city}</div><div style={{ fontSize: 12.5, fontWeight: 900, color: INK, lineHeight: 1.25 }}>{hotel.name}</div><Facts facts={hotelFacts(hotel)} tone={INK} /></div>
            </div>); })}</div></>}

        {legs.length > 0 && <Title>Station by station</Title>}
        {legs.map((leg, l) => leg.days.map((day, i) => { const services = day.services || []; const color = colorOf(l); const finalDay = l === legs.length - 1 && i === leg.days.length - 1; return <div key={`${l}-${i}`}>
          <Track color={color} station={l === 0 && i === 0 ? 'first' : undefined} last={finalDay && !services.length} data-pdf-atom data-pdf-keep-next={services.length ? true : undefined} data-pdf-gap="pad">
            <span style={{ position: 'absolute', left: 6, top: 0, width: 38, height: 38, boxSizing: 'border-box', borderRadius: 19, background: '#fff', border: `5px solid ${color}`, textAlign: 'center', fontSize: 13, fontWeight: 900, color: INK, lineHeight: '28px' }}>{pad(day.day)}</span>
            <div style={{ display: 'flex', gap: 14 }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', gap: 5, alignItems: 'center', fontSize: 9, fontWeight: 600, color: MUTED }}><MapPin size={10} color={MUTED} />{[leg.place, niceDate(day.date)].filter(Boolean).join('  ·  ')}</div>
                <div style={{ fontSize: 13, fontWeight: 900, color: INK, lineHeight: 1.3 }}>{day.title || `Day ${day.day}`}</div>
                {day.description && day.description !== day.title && <div style={{ fontSize: 9, color: MUTED, marginTop: 2 }}>{day.description}</div>}
              </div>
              <Photo src={dayImage(day)} place={`${day.title} ${day.destination}`} tint={color} style={{ width: 118, minHeight: 58, borderRadius: 9, flexShrink: 0 }} />
            </div>
          </Track>
          {services.map((service, s) => <Track key={s} color={color} last={finalDay && s === services.length - 1} pad={s === services.length - 1 ? 17 : 6} data-pdf-atom data-pdf-gap="pad">
            <span style={{ position: 'absolute', left: 14, top: 6, width: 22, height: 22, borderRadius: 11, background: color, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><ServiceIcon type={service.type} size={11} /></span>
            <div style={{ background: '#fff', border: `1px solid ${RULE}`, borderRadius: 9, padding: '8px 12px' }}><div style={{ fontSize: 11, fontWeight: 900, color: INK, lineHeight: 1.35 }}>{serviceTitle(service)}</div><ServiceText service={service} d={d} color={MUTED} /></div>
          </Track>)}
        </div>; }))}

        {pairs(closingGroups(d)).map((row, r) => <div key={r} data-pdf-atom data-pdf-gap style={{ display: 'flex', gap: 20, marginTop: 14 }}>{row.map(([title, items]) => <div key={title} style={{ flex: 1, minWidth: 0 }}><div style={{ fontSize: 12, fontWeight: 900, color: INK, borderBottom: `2px solid ${INK}`, paddingBottom: 4, marginBottom: 5 }}>{title}</div>{items.map((item) => <div key={item} style={{ fontSize: 9, color: '#3a4a66', padding: '3px 0', borderBottom: `1px solid ${RULE}` }}>{item}</div>)}</div>)}</div>)}
        {hasTerms(d) && <><Title>Before you travel</Title><Terms d={d} color="#3a4a66" /></>}
      </div>

      <ClosingPhoto d={d} ink={INK} title="All aboard" note={`Tell ${d.brand} you are ready and we will confirm every stop.`} />
    </Flow>
  );
}
