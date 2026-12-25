import React from 'react';
import { ClosingPhoto, Facts, hotelFacts, TripCounts, cityImage, closingGroups, dayImage, designData, Flow, hasTerms, niceDate, pad, pairs, Photo, ServiceText, serviceTitle, Terms } from './designKit';

const INK = '#1a1d24'; const MUTED = '#5d626d'; const RULE = '#d9dce2'; const SERIF = 'Georgia, "Times New Roman", serif';

/** Quotation as a travel magazine: photo cover, serif headlines, days as feature stories. */
export function MagazineTemplate({ quotation, config }) {
  const d = designData(quotation, config, INK); const { q, accent } = d;
  const headline = d.places.length ? d.places : ['Thailand'];
  const Head = ({ children }) => <div data-pdf-keep-next data-pdf-gap style={{ borderTop: `3px solid ${INK}`, paddingTop: 7, margin: '20px 0 11px' }}><span style={{ fontFamily: SERIF, fontSize: 22, color: INK, lineHeight: 1.2 }}>{children}</span></div>;
  return (
    <Flow d={d} background="#ffffff" footerColor={MUTED} color={INK}>
      <div style={{ padding: '18px 28px 14px', color: INK }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, fontSize: 10, fontWeight: 700 }}><span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>{d.logo && <img src={d.logo} alt="" style={{ height: 26, maxWidth: 80, objectFit: 'contain' }} />}{d.brand}</span><span>{q.quotationNo}</span></div>
        <div style={{ fontFamily: SERIF, fontSize: 66, lineHeight: 1, textAlign: 'center', borderTop: `3px solid ${INK}`, borderBottom: `1px solid ${INK}`, padding: '8px 0 12px', marginTop: 10 }}>Thailand</div>
      </div>
      <Photo src={d.cover} place={d.places[0]} tint={RULE} data-pdf-cover style={{ minHeight: 300, margin: '0 28px' }} />
      <div style={{ padding: '16px 28px 0', color: INK }}>
        <div style={{ fontFamily: SERIF, fontSize: headline.length > 4 ? 24 : headline.length > 2 ? 29 : 36, lineHeight: 1.12 }}>{headline.length > 1 ? `${headline.slice(0, -1).join(', ')} & ${headline[headline.length - 1]}` : headline[0]}</div>
        <div style={{ fontSize: 11, color: MUTED, marginTop: 5 }}>{q.guest?.name ? `A journey written for ${q.guest.name}` : 'A journey written for you'}</div>
      </div>

      <div style={{ padding: '0 28px 4px' }}>
        <div data-pdf-atom style={{ display: 'flex', flexWrap: 'wrap', gap: '14px 0', padding: '20px 0 4px' }}>
          {[['Travel dates', d.dates], ['Duration', q.duration], ['Travellers', d.party], ['Rooms', d.rooms], ['Arranged by', q.agent?.name], ['Offer valid until', niceDate(q.validUntil)]].filter(([, value]) => value).map(([label, value]) => <div key={label} style={{ width: '33.33%', boxSizing: 'border-box', paddingRight: 12 }}><div style={{ fontSize: 8.5, color: MUTED, fontWeight: 600 }}>{label}</div><div style={{ fontFamily: SERIF, fontSize: 13, lineHeight: 1.3 }}>{value}</div></div>)}
        </div>
        {d.showPrice && <div data-pdf-atom data-pdf-gap style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 20, borderTop: `1px solid ${INK}`, borderBottom: `1px solid ${INK}`, padding: '13px 0', marginTop: 16 }}><div><div style={{ fontFamily: SERIF, fontSize: 15 }}>The complete journey</div><div style={{ fontSize: 9, color: MUTED }}>{d.perPerson}</div></div><div style={{ fontFamily: SERIF, fontSize: 36, color: accent, lineHeight: 1 }}>{d.total}</div></div>}

        <TripCounts d={d} border={RULE} color={INK} numberFont={SERIF} radius={0} />

        {d.hotels.length > 0 && <><Head>Where you will wake up</Head>
          {pairs(d.hotels).map((row, r) => <div key={r} data-pdf-atom data-pdf-gap style={{ display: 'flex', gap: 16, marginBottom: 14 }}>{row.map((hotel, i) => <div key={i} style={{ flex: 1, minWidth: 0, ...(row.length === 1 ? { display: 'flex', gap: 16, alignItems: 'center' } : {}) }}>
            {d.showHotelImages && <Photo src={hotel.image} room tint={RULE} style={{ height: 112, marginBottom: row.length === 1 ? 0 : 7, ...(row.length === 1 ? { flex: 1 } : {}) }} />}
            <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontSize: 8.6, fontWeight: 600, color: MUTED }}>{hotel.city}</div>
            <div style={{ fontFamily: SERIF, fontSize: 14, lineHeight: 1.25 }}>{hotel.name}</div><Facts facts={hotelFacts(hotel)} tone={INK} /></div>
          </div>)}</div>)}</>}

        {d.days.length > 0 && <Head>The story, day by day</Head>}
        {d.days.map((day, i) => { const flip = i % 2 === 1; const services = day.services || []; return <div key={i}>
          <div data-pdf-atom data-pdf-keep-next={services.length ? true : undefined} data-pdf-gap style={{ display: 'flex', flexDirection: flip ? 'row-reverse' : 'row', gap: 18, alignItems: 'center', marginBottom: 9 }}>
            <Photo src={dayImage(day)} place={`${day.title} ${day.destination}`} tint={RULE} style={{ width: 212, minHeight: 118, alignSelf: 'stretch', flexShrink: 0 }} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 9 }}><span style={{ fontFamily: SERIF, fontSize: 46, lineHeight: 1, color: accent }}>{pad(day.day || i + 1)}</span><span style={{ fontSize: 9, color: MUTED }}>{[niceDate(day.date), day.destination].filter(Boolean).join(', ')}</span></div>
              <div style={{ fontFamily: SERIF, fontSize: 18, lineHeight: 1.2, marginTop: 4 }}>{day.title || `Day ${i + 1}`}</div>
              {day.description && day.description !== day.title && <div style={{ fontSize: 9.3, color: MUTED, marginTop: 4, lineHeight: 1.55 }}>{day.description}</div>}
            </div>
          </div>
          {services.map((service, s) => <div key={s} data-pdf-atom data-pdf-gap style={{ display: 'flex', gap: 14, borderTop: `1px solid ${RULE}`, padding: '7px 0', marginBottom: s === services.length - 1 ? 15 : 0 }}><div style={{ width: 70, flexShrink: 0, fontFamily: SERIF, fontStyle: 'italic', fontSize: 11.5, color: MUTED }}>{service.type}</div><div style={{ flex: 1, minWidth: 0 }}><div style={{ fontFamily: SERIF, fontSize: 13, fontWeight: 700, lineHeight: 1.3 }}>{serviceTitle(service)}</div><ServiceText service={service} d={d} color={MUTED} /></div></div>)}
        </div>; })}

        {closingGroups(d).length > 0 && <Head>Good to know</Head>}
        {pairs(closingGroups(d)).map((row, r) => <div key={r} data-pdf-atom data-pdf-gap style={{ display: 'flex', gap: 26, marginBottom: 13 }}>{row.map(([title, items]) => <div key={title} style={{ flex: 1, minWidth: 0 }}><div style={{ fontFamily: SERIF, fontStyle: 'italic', fontSize: 13, color: accent, marginBottom: 4 }}>{title}</div>{items.map((item) => <div key={item} style={{ fontSize: 9.2, lineHeight: 1.5, padding: '2.5px 0', borderBottom: `1px solid ${RULE}` }}>{item}</div>)}</div>)}</div>)}
        {hasTerms(d) && <div><div data-pdf-keep-next style={{ fontFamily: SERIF, fontStyle: 'italic', fontSize: 13, color: accent, margin: '4px 0' }}>Terms and conditions</div><Terms d={d} color={INK} size={9} /></div>}
      </div>

      <ClosingPhoto d={d} src={cityImage(d.places[d.places.length - 1])} ink={INK} titleFont={SERIF} title="See you in Thailand" note={`With warm regards, ${d.brand}`} />
    </Flow>
  );
}
