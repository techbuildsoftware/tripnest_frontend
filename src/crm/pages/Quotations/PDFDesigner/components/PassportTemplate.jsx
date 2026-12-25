import React from 'react';
import { Check, Globe, X } from 'lucide-react';
import { closingGroups, dayImage, designData, Flow, hasTerms, niceDate, pad, pairs, Photo, ServiceIcon, ServiceText, serviceTitle, Terms } from './designKit';

const PAPER = '#f4ecdb'; const CARD = '#fffaf0'; const INK = '#33261c'; const MUTED = '#7b6a58'; const GOLD = '#d3ab5b'; const EDGE = '#dfd0b3';
const STAMPS = ['#7a2036', '#1f5f7a', '#2f6b45', '#8a4b12', '#54408a'];
const TILT = [-9, 6, -5, 8, -7];
const mrz = (value) => String(value || '').toUpperCase().replace(/[^A-Z0-9]+/g, '<');

/** Quotation as a passport: burgundy cover, data page, and a dated entry stamp for every day. */
export function PassportTemplate({ quotation, config }) {
  const d = designData(quotation, config, '#6b1b2f'); const { q, accent } = d;
  const Title = ({ children }) => <div data-pdf-keep-next data-pdf-gap style={{ textAlign: 'center', margin: '17px 0 10px' }}><span style={{ display: 'inline-block', borderTop: `1px solid ${GOLD}`, borderBottom: `1px solid ${GOLD}`, padding: '5px 22px', fontSize: 12.5, fontWeight: 800, color: accent, letterSpacing: '.05em' }}>{children}</span></div>;
  const Data = ({ label, value, wide }) => value ? <div style={{ width: wide ? '100%' : '50%', boxSizing: 'border-box', paddingRight: 10 }}><div style={{ fontSize: 7.6, color: MUTED }}>{label}</div><div style={{ fontSize: 10.5, fontWeight: 800, color: INK, lineHeight: 1.3 }}>{value}</div></div> : null;
  return (
    <Flow d={d} background={PAPER} footerColor={MUTED} color={INK}>
      <div data-pdf-cover style={{ background: accent, padding: 14, boxSizing: 'border-box', display: 'flex' }}>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', border: `1.5px solid ${GOLD}`, borderRadius: 10, padding: '18px 24px 22px', textAlign: 'center', color: GOLD }}>
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 9, minHeight: 24 }}>{d.logo && <img src={d.logo} alt="" style={{ height: 28, maxWidth: 84, objectFit: 'contain', background: '#fff', borderRadius: 5, padding: 3 }} />}<span style={{ fontSize: 13, fontWeight: 800 }}>{d.brand}</span></div>
          <div style={{ width: 66, height: 66, flexShrink: 0, boxSizing: 'border-box', margin: '15px auto 13px', borderRadius: 33, border: `2px solid ${GOLD}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Globe size={38} color={GOLD} strokeWidth={1.3} /></div>
          <div style={{ fontSize: 10, letterSpacing: '.3em', fontWeight: 700 }}>PASSPORT TO</div>
          <div style={{ fontSize: d.places.length > 4 ? 20 : d.places.length > 2 ? 24 : 32, fontWeight: 900, lineHeight: 1.2, color: '#fff3d6', marginTop: 4 }}>{d.places.join(' · ') || 'Thailand'}</div>
        </div>
      </div>

      <div style={{ padding: '14px 24px 4px' }}>
        <div data-pdf-atom style={{ background: CARD, border: `1px solid ${EDGE}`, borderRadius: 10, overflow: 'hidden' }}>
          <div style={{ display: 'flex', gap: 16, padding: 14 }}>
            <Photo src={d.cover} place={d.places[0]} tint="#b59a77" style={{ width: 118, minHeight: 142, borderRadius: 6, flexShrink: 0 }} />
            <div style={{ flex: 1, minWidth: 0, display: 'flex', flexWrap: 'wrap', gap: '8px 0', alignContent: 'space-between' }}>
              <Data wide label="Traveller" value={q.guest?.name || 'Guest'} /><Data label="Travel dates" value={d.dates} /><Data label="Duration" value={q.duration} />
              <Data label="Travelling party" value={d.party} /><Data label="Rooms" value={d.rooms} /><Data label="Issued by" value={q.agent?.name} /><Data label="Valid until" value={niceDate(q.validUntil)} />
            </div>
            {d.showPrice && <div style={{ width: 132, flexShrink: 0, borderLeft: `1px dashed ${GOLD}`, paddingLeft: 14, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}><div style={{ fontSize: 8.5, color: MUTED }}>Total package price</div><div style={{ fontSize: 22, fontWeight: 900, color: accent, lineHeight: 1.15 }}>{d.total}</div><div style={{ fontSize: 8.5, color: MUTED, marginTop: 4 }}>{d.perPerson}</div></div>}
          </div>
          <div style={{ background: '#efe4cc', padding: '7px 14px', fontFamily: '"Courier New", monospace', fontSize: 10.5, letterSpacing: '.14em', fontWeight: 700, color: '#5a4938', lineHeight: 1.5, wordBreak: 'break-all' }}>{`QT<THA<<${mrz(q.quotationNo)}<<${mrz(d.places[0] || 'THAILAND')}<<<<<<<<<<`}</div>
        </div>

        {d.hotels.length > 0 && <><Title>Where you will stay</Title>
          {pairs(d.hotels).map((row, r) => <div key={r} data-pdf-atom data-pdf-gap style={{ display: 'flex', gap: 10, marginBottom: 10 }}>{row.map((hotel, i) => <div key={i} style={{ flex: 1, minWidth: 0, background: CARD, border: `1px solid ${EDGE}`, borderRadius: 9, overflow: 'hidden', ...(row.length === 1 ? { display: 'flex' } : {}) }}>
            {d.showHotelImages && <Photo src={hotel.image} place={hotel.city} tint="#c0a981" style={row.length === 1 ? { width: '42%', minHeight: 84 } : { height: 78 }} />}
            <div style={{ padding: '9px 12px', flex: 1, minWidth: 0 }}><div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: 8.6, fontWeight: 800, color: accent }}><span>{hotel.city}</span>{hotel.nights ? <span>{hotel.nights} night{Number(hotel.nights) === 1 ? '' : 's'}</span> : null}</div><div style={{ fontSize: 11, fontWeight: 800, lineHeight: 1.3 }}>{hotel.name}</div><div style={{ fontSize: 8.7, color: MUTED }}>{[hotel.roomType, hotel.mealPlan, hotel.roomAllocation].filter(Boolean).join(' · ')}</div>{hotel.checkIn && <div style={{ fontSize: 8.7, color: MUTED }}>Check-in {niceDate(hotel.checkIn)}</div>}</div>
          </div>)}</div>)}</>}

        {d.days.length > 0 && <Title>Your days, stamped</Title>}
        {d.days.map((day, i) => { const color = STAMPS[i % STAMPS.length]; const services = day.services || []; return <div key={i}>
          <div data-pdf-atom data-pdf-keep-next={services.length ? true : undefined} data-pdf-gap style={{ display: 'flex', gap: 16, alignItems: 'center', padding: '5px 0 8px' }}>
            <div style={{ width: 82, height: 82, flexShrink: 0, boxSizing: 'border-box', borderRadius: 41, border: `3px double ${color}`, padding: 4, transform: `rotate(${TILT[i % TILT.length]}deg)`, color }}>
              <div style={{ height: '100%', boxSizing: 'border-box', borderRadius: 36, border: `1px solid ${color}`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}><span style={{ fontSize: 7, fontWeight: 800, letterSpacing: '.16em' }}>DAY</span><span style={{ fontSize: 23, fontWeight: 900, lineHeight: 1 }}>{pad(day.day || i + 1)}</span><span style={{ fontSize: 7.6, fontWeight: 800, marginTop: 2 }}>{niceDate(day.date, false)}</span></div>
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>{day.destination && <div style={{ fontSize: 8.6, fontWeight: 800, color }}>{day.destination}</div>}<div style={{ fontSize: 14, fontWeight: 900, lineHeight: 1.25 }}>{day.title || `Day ${i + 1}`}</div>{day.description && day.description !== day.title && <div style={{ fontSize: 9, color: MUTED, marginTop: 2 }}>{day.description}</div>}</div>
            <Photo src={dayImage(day)} place={`${day.title} ${day.destination}`} tint={color} style={{ width: 104, height: 72, flexShrink: 0, border: '4px solid #fff', boxSizing: 'border-box', transform: `rotate(${-TILT[i % TILT.length] / 3}deg)` }} />
          </div>
          {pairs(services).map((row, r, all) => <div key={r} data-pdf-atom data-pdf-gap style={{ display: 'flex', gap: 9, marginBottom: r === all.length - 1 ? 13 : 9 }}>{row.map((service, s) => <div key={s} style={{ flex: 1, minWidth: 0, background: CARD, border: `1px solid ${EDGE}`, borderTop: `3px solid ${color}`, borderRadius: 7, padding: '8px 11px' }}>
            <div style={{ display: 'flex', gap: 5, alignItems: 'center', fontSize: 8.3, fontWeight: 800, color }}><ServiceIcon type={service.type} color={color} size={11} />{service.type}</div><div style={{ fontSize: 10, fontWeight: 800, lineHeight: 1.35, marginTop: 1 }}>{serviceTitle(service)}</div><ServiceText service={service} d={d} color={MUTED} />
          </div>)}</div>)}
        </div>; })}

        {closingGroups(d).length > 0 && <Title>Included and not included</Title>}
        {pairs(closingGroups(d)).map((row, r) => <div key={r} data-pdf-atom data-pdf-gap style={{ display: 'flex', gap: 10, marginBottom: 10 }}>{row.map(([title, items, kind]) => <div key={title} style={{ flex: 1, minWidth: 0, background: CARD, border: `1px solid ${EDGE}`, borderRadius: 9, padding: '10px 13px' }}><div style={{ fontSize: 10.5, fontWeight: 900, color: accent, marginBottom: 5 }}>{title}</div>{items.map((item) => <div key={item} style={{ display: 'flex', gap: 7, fontSize: 9, marginBottom: 3.5 }}><span style={{ width: 10, height: 10, boxSizing: 'border-box', border: `1px solid ${MUTED}`, flexShrink: 0, marginTop: 1.5, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{kind === 'no' ? <X size={8} color="#b3263f" strokeWidth={3.5} /> : <Check size={8} color="#2f6b45" strokeWidth={3.5} />}</span><span>{item}</span></div>)}</div>)}</div>)}
        {hasTerms(d) && <><Title>Conditions of travel</Title><Terms d={d} color={INK} /></>}
      </div>

      <div data-pdf-atom data-pdf-fill style={{ marginTop: 12, minHeight: 126, boxSizing: 'border-box', background: accent, padding: 14, display: 'flex' }}>
        <div style={{ flex: 1, border: `1.5px solid ${GOLD}`, borderRadius: 10, padding: '14px 22px', color: GOLD, textAlign: 'center', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}><Globe size={26} color={GOLD} strokeWidth={1.3} /><div style={{ fontSize: 18, fontWeight: 900, color: '#fff3d6', marginTop: 6 }}>Your adventure awaits</div><div style={{ fontSize: 9.3, marginTop: 3 }}>Confirm with {d.brand} to begin your journey.</div><div style={{ fontSize: 9, fontWeight: 700, marginTop: 7, color: '#fff3d6' }}>{d.contact.join('  ·  ')}</div></div>
      </div>
    </Flow>
  );
}
