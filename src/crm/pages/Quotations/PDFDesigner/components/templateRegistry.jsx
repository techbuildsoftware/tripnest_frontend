import React from 'react';
import { applyClientPdfVisibility } from '../data/quotationPdf';
import { BoardingPassTemplate } from './BoardingPassTemplate';
import { JourneyMapTemplate } from './JourneyMapTemplate';
import { MagazineTemplate } from './MagazineTemplate';
import { SunsetPostcardsTemplate } from './SunsetPostcardsTemplate';
import { cityImage, ClosingBand } from './designKit';
import { LuxuryBoutiqueTemplate, LuxuryTravelQuotationTemplate, PortraitCreativeTemplate, ThaiExperienceTemplate } from './PDFTemplates';
import boardingPassThumb from '../../../../assets/pdf-designs/boarding-pass.jpg';
import journeyMapThumb from '../../../../assets/pdf-designs/journey-map.jpg';
import magazineThumb from '../../../../assets/pdf-designs/magazine.jpg';
import sunsetThumb from '../../../../assets/pdf-designs/sunset-postcards.jpg';
import luxuryTravelThumb from '../../../../assets/pdf-designs/luxury-travel.jpg';
import luxuryBoutiqueThumb from '../../../../assets/pdf-designs/luxury-boutique.jpg';
import thaiExperienceThumb from '../../../../assets/pdf-designs/thai-experience.jpg';
import portraitCreativeThumb from '../../../../assets/pdf-designs/portrait-creative.jpg';

/** The one list of quotation PDF designs. Settings, preview, download and share links all read it. */
export const QUOTATION_DESIGNS = [
  { id: 'boarding-pass', thumb: boardingPassThumb, name: 'Boarding Pass', style: 'Airline ticket', primaryColor: '#14284b', secondaryColor: '#5b6880', isNew: true, component: BoardingPassTemplate },
  { id: 'journey-map', thumb: journeyMapThumb, name: 'Journey Map', style: 'Route map', primaryColor: '#14284b', secondaryColor: '#5b6880', isNew: true, component: JourneyMapTemplate },
  { id: 'magazine', thumb: magazineThumb, name: 'Travel Magazine', style: 'Photo editorial', primaryColor: '#1a1d24', secondaryColor: '#5d626d', isNew: true, component: MagazineTemplate },
  { id: 'sunset-postcards', thumb: sunsetThumb, name: 'Sunset Postcards', style: 'Clean white, photo days', primaryColor: '#14284b', secondaryColor: '#5b6880', isNew: true, component: SunsetPostcardsTemplate },
  { id: 'luxury-travel', thumb: luxuryTravelThumb, name: 'Luxury Travel Quotation', style: 'Premium luxury', primaryColor: '#14284b', secondaryColor: '#5b6880', component: LuxuryTravelQuotationTemplate },
  { id: 'luxury-boutique', thumb: luxuryBoutiqueThumb, name: 'Luxury Boutique Travel', style: 'Classic white', primaryColor: '#1a1a2e', secondaryColor: '#5c606b', component: LuxuryBoutiqueTemplate },
  { id: 'thai-experience', thumb: thaiExperienceThumb, name: 'Thai Experience', style: 'Detailed summary', primaryColor: '#14284b', secondaryColor: '#5b6880', component: ThaiExperienceTemplate },
  { id: 'portrait-creative', thumb: portraitCreativeThumb, name: 'Portrait Creative', style: 'Illustrated', primaryColor: '#12444f', secondaryColor: '#5d737b', component: PortraitCreativeTemplate },
];

// Removed designs (repeated itinerary, empty headings, nearly blank pages). Templates
// already saved with one of them open in the closest current design. Their code is
// still in PDFTemplates.jsx: to bring one back, add it to the list above.
const REPLACED_DESIGNS = { passport: 'sunset-postcards', classic: 'boarding-pass', premium: 'magazine', detailed: 'journey-map', compact: 'boarding-pass', 'buildsoftware-premium': 'luxury-travel' };

export const currentDesignId = (id) => {
  const next = REPLACED_DESIGNS[id] || id;
  return QUOTATION_DESIGNS.some((design) => design.id === next) ? next : 'boarding-pass';
};

export function renderQuotationDesign(quotation, config) {
  const id = currentDesignId(config.template);
  const { component: Design, isNew } = QUOTATION_DESIGNS.find((item) => item.id === id);
  let view = config.clientPreview ? applyClientPdfVisibility(quotation, config) : quotation;
  // An office photo stands in when a tour or meal has no picture. Show the place to clients instead.
  const place = (item) => (/tour_partner/.test(item?.image || '') ? { ...item, image: cityImage(`${item.title || item.label || item.name || ''} ${item.destination || quotation.destination || ''}`) } : item);
  view = { ...view, highlights: (view.highlights || []).map(place), sightseeing: (view.sightseeing || []).map(place), itinerary: (view.itinerary || []).map((day) => place({ ...day, services: (day.services || []).map(place) })) };
  if (!isNew) {
    // The older designs repeat every service as a highlight card before the itinerary. Show each once, eight at most.
    const titles = new Set();
    const highlights = (view.highlights || []).filter((item) => !/transfer|flight/i.test(item.category || '') && !titles.has(item.title) && titles.add(item.title)).slice(0, 8);
    view = { ...view, highlights, sightseeing: id === 'thai-experience' && highlights.length ? [] : view.sightseeing };
  }
  const footer = `${quotation.companyDetails?.name || quotation.agent?.name || 'TripNest'}  ·  ${quotation.quotationNo || 'Quotation'}`;
  return <div data-pdf-flow-host="true" data-pdf-page-color={id === 'luxury-boutique' ? '#ffffff' : '#ffffff'} data-pdf-footer={footer} style={{ width: '100%' }}><Design quotation={view} config={config} />{['luxury-boutique', 'thai-experience'].includes(id) && <div data-pdf-optional={id === 'thai-experience' ? true : undefined}><ClosingBand quotation={view} config={config} /></div>}</div>;
}

/** Real first page of a design, used in the pickers. */
export function DesignThumbnail({ id, selected, height = 150 }) {
  const design = QUOTATION_DESIGNS.find((item) => item.id === currentDesignId(id));
  return (
    <div style={{ height, borderRadius: 8, border: selected ? '2px solid #0e8a85' : '1px solid #dbe3ee', boxShadow: selected ? '0 0 0 3px rgba(14,138,133,.16)' : 'none', overflow: 'hidden', position: 'relative', background: '#fff' }}>
      <img src={design.thumb} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top', display: 'block' }} />
      {design.isNew && height > 90 && <span style={{ position: 'absolute', top: 5, left: 5, background: '#ef6c0c', color: '#fff', fontSize: 9, fontWeight: 800, borderRadius: 5, padding: '1px 6px' }}>New</span>}
      {selected && <span style={{ position: 'absolute', top: 5, right: 5, width: 17, height: 17, borderRadius: 9, background: '#0e8a85', color: '#fff', fontSize: 11, fontWeight: 900, textAlign: 'center', lineHeight: '17px' }}>✓</span>}
    </div>
  );
}
