import React from 'react';
import { RichText } from '../../Quotations/PDFDesigner/components/PDFPrimitives';
import { VOUCHER_SECTION_KEYS } from './voucherData';

/* The PDF builder reads these markers: a block with `atom` never splits across pages,
   `keep` holds a heading with the block after it, `gap` may take up spare space. */
export const atom = { 'data-pdf-atom': true };
export const gap = { 'data-pdf-atom': true, 'data-pdf-gap': true };
export const keep = { 'data-pdf-keep-next': true, 'data-pdf-gap': true };

/** The voucher sheet: puts the sections in the order chosen in settings and leaves out the ones that are off or empty. */
export function VoucherSheet({ d, parts, only, font = 'Inter, sans-serif', color, footerColor = '#64748b', closing }) {
  const order = Array.isArray(d.cfg.sectionOrder) ? d.cfg.sectionOrder : [];
  const keys = [...new Set(['cover', ...order.filter((key) => VOUCHER_SECTION_KEYS.includes(key)), ...VOUCHER_SECTION_KEYS])]
    .filter((key) => parts[key] && d.cfg.sections?.[key] !== false && (!only || only.includes(key)));
  return (
    <div data-voucher-document="true" data-pdf-flow-host="true" data-pdf-page-color="#ffffff" style={{ width: '100%' }}>
      <div className="a4-page" data-pdf-flow="true" data-pdf-page-color="#ffffff" data-pdf-footer-color={footerColor} data-pdf-footer={[d.company, d.code].filter(Boolean).join('  ·  ')}
        style={{ width: '100%', background: '#fff', color, fontFamily: font, fontSize: 9, lineHeight: 1.42, boxSizing: 'border-box', overflowWrap: 'break-word' }}>
        {keys.map((key) => <div key={key} data-voucher-section={key}>{parts[key]}</div>)}
        {closing}
      </div>
    </div>
  );
}

export const TermText = ({ html, color, size = 8.4 }) => <RichText html={html} style={{ fontSize: size, lineHeight: 1.5, color }} />;
export const Status = ({ d, color, background, style }) => <span style={{ display: 'inline-block', fontSize: 8.6, fontWeight: 800, color, background, borderRadius: 20, padding: '3px 10px', ...style }}>{d.status}</span>;
export const rowsOf = (items, size) => items.reduce((rows, item, index) => { if (index % size) rows[rows.length - 1].push(item); else rows.push([item]); return rows; }, []);
