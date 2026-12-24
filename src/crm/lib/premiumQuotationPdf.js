import logoUrl from '../assets/logo-color.png';

const NAVY = [19, 35, 79];
const TEAL = [14, 138, 133];
const ORANGE = [242, 118, 21];
const INK = [38, 50, 70];
const MUTED = [112, 124, 145];
const LINE = [222, 229, 238];
const SOFT = [245, 248, 251];

// The built-in PDF fonts cover Latin text only.
const clean = (value) => String(value ?? '').replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/→/g, ' to ').replace(/•/g, '-').replace(/฿/g, 'THB ').replace(/₹/g, 'INR ').replace(/[^\n\x20-\x7E\u00A0-\u00FF]/g, '?');
const date = (value) => (value ? new Date(`${value}T00:00:00`).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : 'To be confirmed');
export const amount = (view, value) => `${view.currency} ${Number(value || 0).toLocaleString('en-US')}`;

const loadLogo = () => new Promise((resolve) => {
  const image = new Image();
  image.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 500; canvas.height = Math.round((500 * image.height) / image.width);
    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
    resolve({ data: canvas.toDataURL('image/png'), ratio: canvas.height / canvas.width });
  };
  image.onerror = () => resolve(null);
  image.src = logoUrl;
});

export async function buildQuotationPdf(view, { link = '' } = {}) {
  const { jsPDF } = await import('jspdf');
  const pdf = new jsPDF({ unit: 'pt', format: 'a4', compress: true });
  const W = pdf.internal.pageSize.getWidth();
  const H = pdf.internal.pageSize.getHeight();
  const M = 40;
  const width = W - M * 2;
  const bottom = H - 62;
  let y = 0;

  const style = (size, color = INK, weight = 'normal') => pdf.setFont('helvetica', weight).setFontSize(size).setTextColor(...color);
  const newPage = () => { pdf.addPage(); pdf.setFillColor(...NAVY).rect(0, 0, W, 8, 'F'); y = 42; };
  const room = (needed) => { if (y + needed > bottom) newPage(); };
  const paragraph = (value, { size = 9.5, color = INK, x = M, w = width, leading = 13.5 } = {}) => {
    style(size, color);
    for (const line of pdf.splitTextToSize(clean(value), w)) {
      if (y + leading > bottom) { newPage(); style(size, color); }
      pdf.text(line, x, y); y += leading;
    }
  };
  const heading = (value) => {
    room(60);
    y += 10;
    style(12.5, NAVY, 'bold').text(clean(value), M, y);
    pdf.setFillColor(...ORANGE).rect(M, y + 6, 30, 2.5, 'F');
    y += 26;
  };

  // Masthead
  const logo = await loadLogo();
  if (logo) pdf.addImage(logo.data, 'PNG', M, 28, 132, 132 * logo.ratio, 'logo', 'FAST');
  else style(22, NAVY, 'bold').text('TripNest', M, 60);
  style(19, NAVY, 'bold').text(`${clean(view.templateType).toUpperCase()} QUOTATION`, W - M, 48, { align: 'right' });
  style(9, MUTED).text([`Ref ${view.ref}  |  Version ${view.version}`, `Issued ${date(view.quotationDate)}`, `Valid until ${date(view.validUntil)}`], W - M, 66, { align: 'right', lineHeightFactor: 1.5 });
  y = 128;

  // Trip banner
  const bannerTitle = pdf.setFont('helvetica', 'bold').setFontSize(20).splitTextToSize(clean(view.title || view.destination || 'Your journey'), width - 210).slice(0, 2);
  const banner = 92 + (bannerTitle.length - 1) * 24;
  pdf.setFillColor(...NAVY).roundedRect(M, y, width, banner, 10, 10, 'F');
  style(8.5, [150, 214, 208], 'bold').text(`PREPARED FOR ${clean(view.guestName || 'OUR GUEST').toUpperCase()}`, M + 20, y + 24);
  style(20, [255, 255, 255], 'bold').text(bannerTitle, M + 20, y + 48);
  const pax = [`${view.adults} adult${view.adults === 1 ? '' : 's'}`, view.children ? `${view.children} child${view.children === 1 ? '' : 'ren'}` : '', view.infants ? `${view.infants} infant(s)` : ''].filter(Boolean).join(', ');
  style(9.5, [214, 224, 242]).text(clean(`${date(view.travelDate)} - ${date(view.endDate)}  |  ${pax}`), M + 20, y + banner - 16);
  pdf.setFillColor(255, 255, 255).roundedRect(W - M - 172, y + 16, 156, banner - 32, 8, 8, 'F');
  style(8, MUTED, 'bold').text('TOTAL PRICE', W - M - 158, y + 32);
  style(16, TEAL, 'bold').text(amount(view, view.total), W - M - 158, y + 52);
  style(8, MUTED).text(`${amount(view, view.perPerson)} per traveller`, W - M - 158, y + 66);
  y += banner + 14;

  if (view.days.length) heading('Your itinerary');
  view.days.forEach((day) => {
    room(70);
    pdf.setFillColor(...TEAL).circle(M + 12, y + 2, 12, 'F');
    style(10, [255, 255, 255], 'bold').text(String(day.day), M + 12, y + 5.5, { align: 'center' });
    style(11, NAVY, 'bold').text(pdf.splitTextToSize(clean(day.title || day.destination || `Day ${day.day}`), width - 150)[0], M + 34, y + 2);
    style(8.5, MUTED).text(clean([day.date ? date(day.date) : '', day.destination].filter(Boolean).join('  |  ')), M + 34, y + 15);
    y += 32;
    if (day.description && day.description !== day.title) { paragraph(day.description, { x: M + 34, w: width - 34, color: MUTED, size: 9 }); y += 3; }
    day.services.forEach((service) => {
      const name = pdf.setFont('helvetica', 'bold').setFontSize(9.5).splitTextToSize(clean(service.name), width - 130);
      const detail = pdf.setFont('helvetica', 'normal').setFontSize(8.5).splitTextToSize(clean([service.time, service.detail].filter(Boolean).join('  |  ')), width - 130);
      const tall = 14 + name.length * 12 + (detail[0] ? detail.length * 11 : 0);
      room(tall + 5);
      pdf.setFillColor(...SOFT).roundedRect(M + 34, y - 8, width - 34, tall, 5, 5, 'F');
      style(7.5, TEAL, 'bold').text(clean(service.type).toUpperCase(), M + 44, y + 7);
      style(9.5, INK, 'bold').text(name, M + 122, y + 7);
      if (detail[0]) style(8.5, MUTED).text(detail, M + 122, y + 7 + name.length * 12);
      y += tall + 5;
    });
    y += 8;
  });

  if (view.flights.length) {
    heading('Flights');
    view.flights.forEach((flight) => {
      room(34);
      style(9.5, INK, 'bold').text(clean(`${flight.airline || 'Flight'}   ${flight.from || ''} to ${flight.to || ''}`), M, y);
      style(8.5, MUTED).text(clean(`${flight.date ? date(flight.date) : ''}   Departs ${flight.departure || '-'}   Arrives ${flight.arrival || '-'}`), M, y + 12);
      pdf.setDrawColor(...LINE).line(M, y + 20, W - M, y + 20);
      y += 34;
    });
  }

  if (view.inclusions.length || view.exclusions.length) {
    heading("What's included and excluded");
    for (const [title, items, color] of [['Included', view.inclusions, TEAL], ['Not included', view.exclusions, ORANGE]]) {
      if (!items.length) continue;
      room(34);
      style(9.5, color, 'bold').text(title, M, y); y += 15;
      items.forEach((item) => { room(14); pdf.setFillColor(...color).circle(M + 4, y - 3, 1.8, 'F'); paragraph(item, { x: M + 14, w: width - 14 }); });
      y += 6;
    }
  }

  heading('Price summary');
  const rows = [['Trip price', view.subtotal], view.discount ? ['Discount', -view.discount] : null, view.tax ? [`Tax (${view.taxPercent}%)`, view.tax] : null].filter(Boolean);
  room(rows.length * 20 + 40);
  rows.forEach(([label, value]) => {
    style(9.5, INK).text(label, M + 12, y);
    style(9.5, INK, 'bold').text(value < 0 ? `- ${amount(view, -value)}` : amount(view, value), W - M - 12, y, { align: 'right' });
    pdf.setDrawColor(...LINE).line(M, y + 7, W - M, y + 7);
    y += 20;
  });
  pdf.setFillColor(...NAVY).roundedRect(M, y - 8, width, 30, 6, 6, 'F');
  style(11, [255, 255, 255], 'bold').text('Total to pay', M + 12, y + 11);
  style(13, [255, 255, 255], 'bold').text(amount(view, view.total), W - M - 12, y + 11.5, { align: 'right' });
  y += 42;
  if (view.currency !== 'THB') paragraph(`Shown in ${view.currency} at the exchange rate on the day this quotation was prepared.`, { size: 8, color: MUTED });

  for (const [title, value] of [['Payment terms', view.paymentTerms], ['Cancellation policy', view.cancellationPolicy], ['Refund conditions', view.refundConditions], ['Terms and conditions', view.terms]]) {
    if (value) { heading(title); paragraph(value); }
  }

  if (link) {
    room(64);
    y += 12;
    pdf.setFillColor(232, 246, 244).roundedRect(M, y, width, 46, 8, 8, 'F');
    style(11, NAVY, 'bold').text('Ready to travel?', M + 16, y + 20);
    style(9, MUTED).text('Review and accept or decline this quotation online.', M + 16, y + 35);
    pdf.setFillColor(...TEAL).roundedRect(W - M - 146, y + 10, 130, 26, 13, 13, 'F');
    style(9.5, [255, 255, 255], 'bold').text('Open secure link', W - M - 81, y + 27, { align: 'center' });
    pdf.link(W - M - 146, y + 10, 130, 26, { url: link });
  }

  const pages = pdf.getNumberOfPages();
  const company = view.company || {};
  for (let page = 1; page <= pages; page += 1) {
    pdf.setPage(page);
    pdf.setDrawColor(...LINE).line(M, H - 46, W - M, H - 46);
    style(8, NAVY, 'bold').text(clean(company.name || 'TripNest'), M, H - 32);
    style(7.5, MUTED).text(clean([company.address, company.phone, company.email, company.website].filter(Boolean).join('  |  ')), M, H - 20);
    style(8, MUTED).text(`${view.ref} V${view.version}  |  Page ${page} of ${pages}`, W - M, H - 32, { align: 'right' });
  }
  return pdf;
}

export const quotationFilename = (view) => `TripNest-${view.ref}-V${view.version}.pdf`;
