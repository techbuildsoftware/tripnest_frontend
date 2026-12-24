import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiClient } from '../../lib/api';
import ExportButtons from '../../components/ui/ExportButtons';

const money = (value) => (value === null || value === undefined ? '-' : `THB ${Number(value).toLocaleString('en-US')}`);
const HEAD = ['Name', 'Enquiries', 'Quoted', 'Confirmed', 'Lost', 'Open', 'Overdue', 'Hot open', 'Conversion %', 'Avg first response (h)', 'Booked revenue (THB)'];
const row = (r) => [r.name, r.enquiries, r.quoted, r.confirmed, r.lost, r.open, r.overdue, r.hot, r.conversion, r.responseHours ?? '-', r.revenue ?? '-'];

export default function LeadPerformanceReport() {
  const navigate = useNavigate();
  const [range, setRange] = useState({ from: '', to: '' });
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    setError('');
    apiClient.get(`/queries/performance?${new URLSearchParams(range)}`, { cache: 'no-store' })
      .then((response) => active && setData(response.data))
      .catch((failure) => { if (active) { setData(null); setError(failure.message); } });
    return () => { active = false; };
  }, [range]);

  const tables = data ? [['By sales consultant', data.byConsultant], ['By partner agent', data.byAgent], ['By lead source', data.bySource]] : [];
  const sections = () => [
    ...tables.map(([title, rows]) => ({ title, head: HEAD, rows: rows.map(row) })),
    { title: 'Lost reasons', head: ['Reason', 'Enquiries'], rows: data.lostReasons.map((r) => [r.reason, r.count]) },
  ];
  const input = 'h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold';
  return (
    <div className="space-y-3 p-3 sm:p-5">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => navigate('/app/reports')} className="h-8 rounded-lg border border-slate-200 bg-white px-3 text-xs font-bold text-slate-600">Back</button>
        <h1 className="mr-auto text-lg font-extrabold text-[#13234f]">Enquiry conversion and performance</h1>
        <label className="text-xs font-bold text-slate-500">From <input type="date" className={input} value={range.from} onChange={(e) => setRange({ ...range, from: e.target.value })} /></label>
        <label className="text-xs font-bold text-slate-500">To <input type="date" className={input} value={range.to} onChange={(e) => setRange({ ...range, to: e.target.value })} /></label>
        <ExportButtons filename="lead-performance" title="Enquiry conversion and performance" subtitle={`Enquiries dated ${range.from || 'start'} to ${range.to || 'today'}`} sections={sections} disabled={!data} />
      </div>
      {error && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">{error}</p>}
      {data && (
        <>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {[['Enquiries', data.total.enquiries], ['Confirmed', data.total.confirmed], ['Conversion', `${data.total.conversion}%`], ['Overdue follow-ups', data.total.overdue || 0], ['Booked revenue', money(data.showMoney ? data.total.revenue || 0 : null)]].map(([name, value]) => (
              <div key={name} className="rounded-xl border border-slate-200 bg-white p-3"><p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">{name}</p><p className="text-lg font-extrabold text-[#13234f]">{value}</p></div>
            ))}
          </div>
          {tables.map(([title, rows]) => (
            <section key={title} className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
              <h2 className="px-3 py-2 text-xs font-extrabold uppercase tracking-wider text-slate-500">{title}</h2>
              <table className="w-full min-w-[900px] text-xs">
                <thead className="bg-[#eef3f9] text-[10px] uppercase text-slate-500"><tr>{HEAD.map((h) => <th key={h} className="px-2 py-2 text-left">{h}</th>)}</tr></thead>
                <tbody>
                  {rows.map((r) => <tr key={r.name} className="border-t border-slate-100">{row(r).map((cell, index) => <td key={HEAD[index]} className="px-2 py-1.5 font-semibold text-slate-700">{cell}</td>)}</tr>)}
                  {!rows.length && <tr><td colSpan={HEAD.length} className="px-3 py-4 text-slate-400">No enquiries in this period.</td></tr>}
                </tbody>
              </table>
            </section>
          ))}
          {data.lostReasons.length > 0 && <section className="rounded-xl border border-slate-200 bg-white p-3 text-xs"><h2 className="mb-1 font-extrabold uppercase tracking-wider text-slate-500">Lost reasons</h2>{data.lostReasons.map((r) => <p key={r.reason} className="font-semibold text-slate-700">{r.reason}: {r.count}</p>)}</section>}
        </>
      )}
    </div>
  );
}
