import React from 'react';
import { FileSpreadsheet, FileText } from 'lucide-react';
import { downloadExcelSections, downloadPdfTables } from '../../lib/exportTable';

const button = 'inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-[11.5px] font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-50';

export default function ExportButtons({ filename, title, subtitle, sections, disabled = false }) {
  const build = () => ({ filename: `${filename}-${new Date().toISOString().slice(0, 10)}`, title, subtitle, sections: sections() });
  return (
    <div className="flex items-center gap-2">
      <button type="button" disabled={disabled} className={button} onClick={() => downloadExcelSections(build())}><FileSpreadsheet size={13} /> Export Excel</button>
      <button type="button" disabled={disabled} className={button} onClick={() => downloadPdfTables(build())}><FileText size={13} /> Export PDF</button>
    </div>
  );
}
