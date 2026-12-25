import React from 'react';
import { CalendarDays, Check, Clock, DoorOpen, MapPin, UsersRound, X } from 'lucide-react';
import { BrandBar, cityImage, ClosingPhoto, closingGroups, dayImage, designData, Facts, Flow, hasTerms, hotelFacts, niceDate, pad, pairs, Photo, ServiceIcon, ServiceText, serviceTitle, serviceTone, Terms, tripCounts } from './designKit';

const PLUM = '#14284b'; const MUTED = '#5b6880'; const LINE = '#dfe5ee'; const SOFT = '#f5f7fa';

/** Clean white design in one ink colour: a wide cover photo, hotel cards and a photo beside every day. */
export function SunsetPostcardsTemplate({ quotation, config }) {
  const d = designData(quotation, config, PLUM); const { q } = d;
  const names = d.places.length ? d.places : ['Thailand'];
  const headline = names.length > 1 ? `${names.slice(0, -1).join(', ')} & ${names[names.length - 1]}` : names[0];
  const Title = ({ children, note }) => <div data-pdf-keep-next data-pdf-gap style={{ margin: '18px 0 10px' }}><div style={{ fontSize: 19, fontWeight: 900, color: PLUM, letterSpacing: '-.01em', lineHeight: 1.2 }}>{children}</div>{note && <div style={{ fontSize: 9.2, color: MUTED }}>{note}</div>}</div>;
  const facts = [[CalendarDays, 'Travel dates', d.dates], [Clock, 'Duration', q.duration], [UsersRound, 'Travellers', d.party], [DoorOpen, 'Rooms', d.rooms]].filter(([, , value]) => value);
  return (
    <Flow d={d} background="#ffffff" footerColor={MUTED} color={PLUM}>
      <BrandBar d={d} ink={PLUM} muted={MUTED} label={q.companyDetails?.tagline} />
      <Photo src={d.cover} place={names[0]} tint={LINE} data-pdf-cover style={{ minHeight: 215 }} />

      <div style={{ padding: '0 26px 6px' }}>
        <div data-pdf-atom style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 22, padding: '18px 0 14px' }}>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 11, fontWeight: 600, color: MUTED }}>{q.guest?.name ? `Prepared for ${q.guest.name}` : 'Your holiday quotation'}</div>
            <div style={{ fontSize: names.length > 4 ? 23 : names.length > 2 ? 28 : 36, fontWeight: 900, lineHeight: 1.1, letterSpacing: '-.02em', marginTop: 3 }}>{headline}</div>
          </div>
          {d.showPrice && <div style={{ flexShrink: 0, background: PLUM, color: '#fff', borderRadius: 11, padding: '11px 18px', textAlign: 'right' }}><div style={{ fontSize: 9, fontWeight: 600 }}>Total package price</div><div style={{ fontSize: 26, fontWeight: 900, lineHeight: 1.15 }}>{d.total}</div><div style={{ fontSize: 9, fontWeight: 600 }}>{d.perPerson}</div></div>}
        </div>
        <div data-pdf-atom style={{ display: 'flex', borderTop: `1.5px solid ${PLUM}`, borderBottom: `1px solid ${LINE}`, padding: '11px 0' }}>{facts.map(([Icon, label, value], i) => <div key={label} style={{ flex: '1 1 auto', display: 'flex', gap: 8, paddingRight: 8 }}><Icon size={16} color={PLUM} style={{ flexShrink: 0, marginTop: 2 }} /><span style={{ minWidth: 0 }}><span style={{ display: 'block', fontSize: 8.6, color: MUTED }}>{label}</span><b style={{ display: 'block', fontSize: 10.8, fontWeight: 800, lineHeight: 1.3 }}>{value}</b></span></div>)}</div>

        <div data-pdf-atom data-pdf-gap style={{ display: 'flex', gap: 8, marginTop: 12 }}>{tripCounts(d).map(([Icon, n, label]) => <div key={label} style={{ flex: '1 1 auto', borderRadius: 10, border: `1px solid ${LINE}`, padding: '9px 6px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}><Icon size={17} color={PLUM} style={{ flexShrink: 0 }} /><span><b style={{ fontSize: 15, fontWeight: 900 }}>{n}</b> <span style={{ fontSize: 9, color: MUTED }}>{label}</span></span></div>)}</div>

        {d.hotels.length > 0 && <><Title note="Handpicked for comfort and location">Your hotels</Title>
          {d.hotels.map((hotel, i) => <div key={i} data-pdf-atom data-pdf-gap style={{ display: 'flex', borderRadius: 15, overflow: 'hidden', border: `1px solid ${LINE}`, marginBottom: 9, background: '#fff' }}>
            {d.showHotelImages && <Photo src={hotel.image} room tint={LINE} style={{ width: 168, minHeight: 92, flexShrink: 0 }} />}
            <div style={{ flex: 1, minWidth: 0, padding: '11px 15px' }}><div style={{ display: 'flex', gap: 4, alignItems: 'center', fontSize: 9, fontWeight: 700, color: MUTED }}><MapPin size={11} color={MUTED} />{hotel.city}</div><div style={{ fontSize: 15, fontWeight: 900, lineHeight: 1.25, margin: '1px 0 2px' }}>{hotel.name}</div><Facts facts={hotelFacts(hotel)} tone={PLUM} size={9} /></div>
          </div>)}</>}

        {d.days.length > 0 && <Title note="Everything below is part of your package">Day by day</Title>}
        {d.days.map((day, i) => { const services = day.services || []; return <div key={i}>
          <div data-pdf-atom data-pdf-keep-next={services.length ? true : undefined} data-pdf-gap style={{ display: 'flex', alignItems: 'stretch', borderTop: `1.5px solid ${PLUM}`, background: SOFT, marginBottom: 7 }}>
            <div style={{ width: 58, flexShrink: 0, background: PLUM, color: '#fff', textAlign: 'center', padding: '9px 0', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}><div style={{ fontSize: 8.6, fontWeight: 700 }}>Day</div><div style={{ fontSize: 22, fontWeight: 900, lineHeight: 1.05 }}>{pad(day.day || i + 1)}</div></div>
            <div style={{ flex: 1, minWidth: 0, padding: '10px 15px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}><div style={{ fontSize: 9.2, fontWeight: 600, color: MUTED }}>{[niceDate(day.date), day.destination].filter(Boolean).join('  ·  ')}</div><div style={{ fontSize: 15, fontWeight: 900, lineHeight: 1.25 }}>{day.title || `Day ${i + 1}`}</div>{day.description && day.description !== day.title && <div style={{ fontSize: 9.2, color: MUTED, lineHeight: 1.45, marginTop: 2 }}>{day.description}</div>}</div>
            <Photo src={dayImage(day)} place={`${day.title} ${day.destination}`} tint={LINE} style={{ width: 146, minHeight: 66, flexShrink: 0 }} />
          </div>
          {pairs(services).map((row, r, all) => <div key={r} data-pdf-atom data-pdf-gap style={{ display: 'flex', gap: 7, marginBottom: r === all.length - 1 ? 15 : 7 }}>{row.map((service, s) => { const tone = serviceTone(service.type); return <div key={s} style={{ flex: 1, minWidth: 0, borderRadius: 10, background: '#fff', border: `1px solid ${LINE}`, padding: '10px 12px', display: 'flex', gap: 10 }}>
            <span style={{ width: 28, height: 28, borderRadius: 9, background: tone, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><ServiceIcon type={service.type} size={15} /></span>
            <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontSize: 8.8, fontWeight: 600, color: MUTED }}>{service.type}</div><div style={{ fontSize: 11.5, fontWeight: 900, lineHeight: 1.3 }}>{serviceTitle(service)}</div><ServiceText service={service} d={d} color={MUTED} /></div>
          </div>; })}</div>)}
        </div>; })}

        {closingGroups(d).length > 0 && <Title>What your price covers</Title>}
        {pairs(closingGroups(d)).map((row, r) => <div key={r} data-pdf-atom data-pdf-gap style={{ display: 'flex', gap: 9, marginBottom: 9 }}>{row.map(([title, items, kind]) => { const tone = PLUM; return <div key={title} style={{ flex: 1, minWidth: 0, borderRadius: 10, border: `1px solid ${LINE}`, padding: '12px 15px' }}><div style={{ fontSize: 12, fontWeight: 900, color: tone, marginBottom: 6 }}>{title}</div>{items.map((item) => <div key={item} style={{ display: 'flex', gap: 7, fontSize: 9.2, marginBottom: 4 }}><span style={{ paddingTop: 1.5, flexShrink: 0 }}>{kind === 'no' ? <X size={11} color={tone} strokeWidth={3} /> : <Check size={11} color={tone} strokeWidth={3} />}</span><span>{item}</span></div>)}</div>; })}</div>)}
        {hasTerms(d) && <><Title>Good to know</Title><Terms d={d} color={PLUM} size={9} /></>}
      </div>

      <ClosingPhoto d={d} src={cityImage(names[names.length - 1])} ink={PLUM} title="Ready when you are" note={`Confirm with ${d.brand} and we will take care of the rest.`} />
    </Flow>
  );
}
