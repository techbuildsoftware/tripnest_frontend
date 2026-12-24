// Shared table export. Writes a styled Excel-compatible (.xls) file so the
// heading row keeps its colour, borders and number formats when opened.
const escapeHtml = (value) => String(value ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;');

export function downloadExcelTable({ filename, head, rows }) {
  const html = `<html xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"><style>table{border-collapse:collapse;font-family:Calibri,Arial;font-size:11pt}th{background:#173567;color:#ffffff;font-weight:bold;border:1px solid #0f2547;padding:6px 10px;text-align:left}td{border:1px solid #cbd5e1;padding:5px 10px;mso-number-format:"\\@"}td.n{mso-number-format:"#,##0.00";text-align:right}tr:nth-child(even) td{background:#f1f5f9}</style></head><body><table><thead><tr>${head.map((h) => `<th>${escapeHtml(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((row) => `<tr>${row.map((value) => `<td${typeof value === 'number' ? ' class="n"' : ''}>${escapeHtml(value)}</td>`).join('')}</tr>`).join('')}</tbody></table></body></html>`;
  const url = URL.createObjectURL(new Blob([html], { type: 'application/vnd.ms-excel;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.xls') ? filename : `${filename}.xls`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

// PDF export. The built-in PDF fonts have no ฿ / ₹ glyphs, so callers pass
// currency codes (THB, INR) in the column headings instead of symbols.
const pdfText = (value) => (typeof value === 'number'
  ? value.toLocaleString('en-US', { maximumFractionDigits: 2 })
  : String(value ?? '').replace(/฿/g, 'THB ').replace(/₹/g, 'INR ').replace(/[^\x20-\x7E\u00A0-\u00FF]/g, '-'));

export async function downloadPdfTables({ filename, title, subtitle = '', sections }) {
  const { jsPDF } = await import('jspdf');
  const pdf = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
  const width = pdf.internal.pageSize.getWidth();
  const height = pdf.internal.pageSize.getHeight();
  const margin = 32;
  let y = margin + 8;
  const room = (needed) => { if (y + needed > height - margin) { pdf.addPage(); y = margin + 8; return true; } return false; };
  pdf.setFont('helvetica', 'bold').setFontSize(15).text(pdfText(title), margin, y);
  y += 16;
  pdf.setFont('helvetica', 'normal').setFontSize(9).text(pdfText(subtitle || `Generated ${new Date().toLocaleString('en-GB')}`), margin, y);
  y += 14;
  sections.forEach(({ title: heading, head, rows }) => {
    const column = (width - margin * 2) / head.length;
    const line = (cells, bold) => {
      pdf.setFont('helvetica', bold ? 'bold' : 'normal').setFontSize(8);
      const wrapped = cells.map((cell) => pdf.splitTextToSize(pdfText(cell), column - 6));
      const tall = Math.max(1, ...wrapped.map((part) => part.length)) * 10 + 6;
      const broke = room(tall);
      if (broke && !bold) line(head, true);
      pdf.setFont('helvetica', bold ? 'bold' : 'normal').setFontSize(8);
      wrapped.forEach((part, index) => pdf.text(part, margin + column * index + 3, y + 10));
      pdf.setDrawColor(203, 213, 225).line(margin, y + tall, width - margin, y + tall);
      y += tall;
    };
    room(60);
    if (heading) { y += 14; pdf.setFont('helvetica', 'bold').setFontSize(11).text(pdfText(heading), margin, y); y += 6; }
    line(head, true);
    if (rows.length) rows.forEach((row) => line(row, false));
    else line(['No records'], false);
  });
  pdf.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
}

/** Several titled tables in one Excel-compatible file. */
export function downloadExcelSections({ filename, sections }) {
  if (sections.length === 1) return downloadExcelTable({ filename, ...sections[0] });
  const width = Math.max(...sections.map((section) => section.head.length));
  const pad = (row) => [...row, ...Array(width - row.length).fill('')];
  const rows = sections.flatMap((section) => [pad([section.title.toUpperCase()]), pad(section.head), ...section.rows.map(pad), pad([''])]);
  return downloadExcelTable({ filename, head: pad(['Report']), rows });
}
