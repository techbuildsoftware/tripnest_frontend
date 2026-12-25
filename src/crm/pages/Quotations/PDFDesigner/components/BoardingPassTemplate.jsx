import React from 'react';
import { Check, Plane, X } from 'lucide-react';
import { BrandBar, ClosingPhoto, Facts, hotelFacts, TripCounts, closingGroups, dayImage, designData, Flow, hasTerms, niceDate, pad, pairs, Photo, ServiceIcon, serviceTone, ServiceText, serviceTitle, Terms } from './designKit';

const NAVY = '#14284b'; const SKY = '#ffffff'; const LINE = '#d3dbe6'; const MUTED = '#5b6880';
const BARS = [3, 1, 2, 1, 4, 1, 1, 3, 2, 1, 1, 4, 1, 2, 3, 1, 1, 2, 4, 1, 2, 1, 3, 1, 1, 2, 1, 4, 2, 1];
const Barcode = ({ color = NAVY, height = 26 }) => <div style={{ display: 'flex', gap: 1.6, height }}>{BARS.map((w, i) => <span key={i} style={{ width: w, background: color, height: '100%' }} />)}</div>;
const Field = ({ label, value, wide }) => value ? <div style={{ flex: wide ? '1 1 45%' : '1 1 26%', minWidth: 0 }}><div style={{ fontSize: 7, letterSpacing: '.12em', color: MUTED, fontWeight: 700 }}>{label}</div><div style={{ fontSize: 10.5, fontWeight: 800, color: NAVY, lineHeight: 1.3 }}>{value}</div></div> : null;
const Heading = ({ children, accent }) => <div data-pdf-keep-next data-pdf-gap style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '16px 0 8px' }}><Plane size={14} color={accent} /><span style={{ fontSize: 13, fontWeight: 900, color: NAVY, letterSpacing: '.02em' }}>{children}</span><span style={{ flex: 1, borderTop: `1.5px dashed ${LINE}` }} /></div>;
const Notch = ({ x, y }) => <span style={{ position: 'absolute', width: 14, height: 14, boxSizing: 'border-box', borderRadius: 7, background: '#fff', border: `1px solid ${LINE}`, left: x, [y]: -7 }} />;

/** Quotation as an airline ticket: each day is a stub, each service a coupon. */
export function BoardingPassTemplate({ quotation, config }) {
  const d = designData(quotation, config, NAVY); const { q, accent } = d;
  const cities = d.places.length ? d.places : ['Thailand'];
  return (
    <Flow d={d} background={SKY} footerColor={MUTED}>
      <BrandBar d={d} ink={NAVY} muted={MUTED} label={q.companyDetails?.tagline || 'Travel quotation'} />
      <Photo src={d.cover} place={d.places[0]} tint={LINE} data-pdf-cover style={{ minHeight: 150 }} />

      <div style={{ padding: '0 22px 4px' }}>
        <div data-pdf-atom style={{ marginTop: -70, position: 'relative', display: 'flex', background: '#fff', borderRadius: 14, border: `1px solid ${LINE}` }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ background: NAVY, color: '#fff', borderRadius: '13px 0 0 0', padding: '8px 16px', display: 'flex', justifyContent: 'space-between', fontSize: 9, fontWeight: 800, letterSpacing: '.14em' }}><span>BOARDING PASS</span><Plane size={13} color="#fff" /></div>
            <div style={{ padding: '12px 16px 14px' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '2px 9px', marginBottom: 11 }}>
                {cities.map((city, i) => <React.Fragment key={city}>{i > 0 && <Plane size={cities.length > 3 ? 11 : 15} color={accent} />}<span style={{ fontSize: cities.length > 4 ? 14 : cities.length > 2 ? 18 : 26, fontWeight: 900, color: NAVY, lineHeight: 1.2 }}>{city}</span></React.Fragment>)}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '9px 14px' }}>
                <Field wide label="PASSENGER" value={q.guest?.name || 'Guest'} /><Field wide label="TRAVEL DATES" value={d.dates} />
                <Field label="GUESTS" value={d.party} /><Field label="ROOMS" value={d.rooms} /><Field label="DURATION" value={q.duration} />
                <Field label="ISSUED" value={niceDate(q.quotationDate)} /><Field label="VALID UNTIL" value={niceDate(q.validUntil)} /><Field label="AGENT" value={q.agent?.name} />
              </div>
            </div>
          </div>
          <div style={{ width: 158, position: 'relative', borderLeft: `2px dashed ${LINE}`, display: 'flex', flexDirection: 'column' }}>
            <Notch x={-8} y="top" /><Notch x={-8} y="bottom" />
            <div style={{ background: accent, borderRadius: '0 13px 0 0', color: '#fff', padding: '8px 14px', fontSize: 9, fontWeight: 800, letterSpacing: '.14em' }}>{d.showPrice ? 'YOUR FARE' : 'YOUR TRIP'}</div>
            <div style={{ padding: '12px 14px', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}>
              {d.showPrice ? <div><div style={{ fontSize: 23, fontWeight: 900, color: NAVY, lineHeight: 1.1 }}>{d.total}</div><div style={{ fontSize: 8.5, color: MUTED, marginTop: 4 }}>{d.perPerson}</div></div> : <div style={{ fontSize: 14, fontWeight: 900, color: NAVY }}>{q.duration || d.dates}</div>}
              <div><Barcode /><div style={{ fontSize: 8, color: MUTED, marginTop: 3, letterSpacing: '.1em' }}>{q.quotationNo}</div></div>
            </div>
          </div>
        </div>

        <TripCounts d={d} border={LINE} color={NAVY} />

        {d.hotels.length > 0 && <><Heading accent={accent}>Hotel vouchers</Heading>
          {pairs(d.hotels).map((row, r) => <div key={r} data-pdf-atom data-pdf-gap style={{ display: 'flex', gap: 9, marginBottom: 9 }}>{row.map((hotel, i) => (
            <div key={i} style={{ flex: 1, minWidth: 0, display: 'flex', background: '#fff', borderRadius: 11, border: `1px solid ${LINE}`, overflow: 'hidden' }}>
              {d.showHotelImages && <Photo src={hotel.image} room tint="#7fa3cf" style={{ width: 84, flexShrink: 0 }} />}
              <div style={{ padding: '9px 11px', flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 8, fontWeight: 700, color: MUTED }}>{hotel.city}</div>
                <div style={{ fontSize: 10.5, fontWeight: 800, color: NAVY, lineHeight: 1.3 }}>{hotel.name}</div>
                <Facts facts={hotelFacts(hotel)} tone={NAVY} size={8.2} />
              </div>
            </div>))}</div>)}</>}

        {d.days.length > 0 && <Heading accent={accent}>Your itinerary</Heading>}
        {d.days.map((day, i) => <div key={i}>
          <div data-pdf-atom data-pdf-keep-next={day.services?.length ? true : undefined} data-pdf-gap style={{ display: 'flex', background: '#f5f7fa', border: `1px solid ${LINE}`, borderRadius: 11, overflow: 'hidden', color: NAVY, margin: '0 0 6px' }}>
            <div style={{ width: 66, background: accent, color: '#fff', padding: '9px 6px', textAlign: 'center', flexShrink: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}><div style={{ fontSize: 7.5, fontWeight: 800, letterSpacing: '.14em' }}>DAY</div><div style={{ fontSize: 21, fontWeight: 900, lineHeight: 1.05 }}>{pad(day.day || i + 1)}</div><div style={{ fontSize: 8, fontWeight: 700 }}>{niceDate(day.date, false)}</div></div>
            <div style={{ flex: 1, minWidth: 0, padding: '9px 13px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}><div style={{ fontSize: 12.5, fontWeight: 900, lineHeight: 1.3 }}>{day.title || `Day ${i + 1}`}</div>{day.description && day.description !== day.title && <div style={{ fontSize: 8.8, color: MUTED, marginTop: 2 }}>{day.description}</div>}</div>
            <Photo src={dayImage(day)} place={`${day.title} ${day.destination}`} tint="#3c63a3" style={{ width: 104, flexShrink: 0 }} />
          </div>
          {(day.services || []).map((service, s) => <div key={s} data-pdf-atom data-pdf-gap style={{ display: 'flex', background: '#fff', border: `1px solid ${LINE}`, borderRadius: 9, margin: `0 0 ${s === day.services.length - 1 ? 11 : 5}px 14px`, overflow: 'hidden' }}>
            <div style={{ width: 54, flexShrink: 0, background: '#f5f7fa', borderRight: `1.5px dashed ${LINE}`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '7px 2px', gap: 3 }}><ServiceIcon type={service.type} color={serviceTone(service.type)} size={16} /><span style={{ fontSize: 6.8, fontWeight: 800, color: serviceTone(service.type) }}>{service.type}</span></div>
            <div style={{ flex: 1, minWidth: 0, padding: '7px 11px' }}><div style={{ fontSize: 11, fontWeight: 900, color: NAVY, lineHeight: 1.35 }}>{serviceTitle(service)}</div><ServiceText service={service} d={d} color={MUTED} /></div>
          </div>)}
        </div>)}

        {closingGroups(d).length > 0 && <Heading accent={accent}>What is included</Heading>}
        {pairs(closingGroups(d)).map((row, r) => <div key={r} data-pdf-atom data-pdf-gap style={{ display: 'flex', gap: 9, marginBottom: 9 }}>{row.map(([title, items, kind]) => (
          <div key={title} style={{ flex: 1, minWidth: 0, background: '#fff', border: `1px solid ${LINE}`, borderRadius: 11, padding: '10px 13px' }}><div style={{ fontSize: 10.5, fontWeight: 900, color: NAVY, marginBottom: 5 }}>{title}</div>
            {items.map((item) => <div key={item} style={{ display: 'flex', gap: 6, fontSize: 8.8, color: '#3a4a66', marginBottom: 3 }}><span style={{ flexShrink: 0, paddingTop: 1 }}>{kind === 'no' ? <X size={10} color={NAVY} strokeWidth={3} /> : <Check size={10} color={NAVY} strokeWidth={3} />}</span><span>{item}</span></div>)}</div>))}</div>)}
        {hasTerms(d) && <><Heading accent={accent}>Terms and conditions</Heading><div data-pdf-atom style={{ background: '#fff', border: `1px solid ${LINE}`, borderRadius: 11, padding: '10px 13px', marginBottom: 10 }}><Terms d={d} color="#3a4a66" /></div></>}
      </div>

      <ClosingPhoto d={d} ink={NAVY} title="Ready for take-off?" note={`Confirm with ${d.brand} and we will reserve your hotels and transfers.`} />
    </Flow>
  );
}
