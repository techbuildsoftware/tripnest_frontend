import React, { useState } from 'react';
import {
  Search, Filter, Download, Eye, X,
  Clock, UserCheck, Truck, CheckCircle2, MapPin, CheckSquare, Layers,
  User, Users, Map, Phone, Building, AlertTriangle, Navigation, Activity, Hash, Car
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import StatusBadge from '../../components/ui/StatusBadge';
import Drawer from '../../components/ui/Drawer';
import toast from 'react-hot-toast';
import { downloadExcelTable } from '../../lib/exportTable';
import StatCards from '../../components/ui/StatCards';

const statusOptions = ['All', 'Pending', 'Assigned', 'On the Way', 'Confirmed', 'Picked Up', 'Completed'];
const statusColorMap = {
  'Pending': 'bg-yellow-100 text-yellow-700',
  'Assigned': 'bg-blue-100 text-blue-700',
  'On the Way': 'bg-purple-100 text-purple-700',
  'Confirmed': 'bg-green-100 text-green-700',
  'Completed': 'bg-slate-100 text-slate-600',
  'Picked Up': 'bg-orange-100 text-orange-700',
};



export default function Operations() {
  const { operations, updateOperation } = useApp();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedOp, setSelectedOp] = useState(null);
  const [dateFilter, setDateFilter] = useState('2026-09-24');

  const filtered = operations.filter(op => {
    const s = search.toLowerCase();
    const matchSearch = !s || op.guest?.toLowerCase().includes(s) || op.bookingId?.toLowerCase().includes(s) || op.service?.toLowerCase().includes(s) || op.driver?.toLowerCase().includes(s);
    const matchStatus = statusFilter === 'All' || op.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const exportOperations = () => {
    if (!filtered.length) return toast.error('No operations to export.');
    downloadExcelTable({
      filename: `operations-${new Date().toISOString().slice(0, 10)}`,
      head: ['Operation ID', 'Booking ID', 'Guest', 'Service', 'Time', 'From', 'To', 'Pax', 'Vehicle', 'Driver', 'Status'],
      rows: filtered.map(op => [op.id, op.bookingId, op.guest, op.service, op.time, op.from, op.to, op.pax, op.vehicle, op.driver, op.status]),
    });
    toast.success(`Exported ${filtered.length} operations.`);
  };

  const getStatusBg = (status) => statusColorMap[status] || 'bg-slate-100 text-slate-600';

  const handleStatusUpdate = async (opId, newStatus) => {
    try {
      await updateOperation(opId, { status: newStatus });
      if (selectedOp?.id === opId) setSelectedOp(prev => ({ ...prev, status: newStatus }));
    } catch (error) { toast.error(error.message); }
  };

  const statCards = [
    { label: 'Total', status: 'All', count: operations.length, icon: Layers, gradient: 'from-blue-500 to-indigo-600', shadow: 'shadow-blue-500/20' },
    { label: 'Pending', status: 'Pending', count: operations.filter(o => o.status === 'Pending').length, icon: Clock, gradient: 'from-amber-400 to-orange-500', shadow: 'shadow-orange-500/20' },
    { label: 'Assigned', status: 'Assigned', count: operations.filter(o => o.status === 'Assigned').length, icon: UserCheck, gradient: 'from-sky-400 to-blue-500', shadow: 'shadow-sky-500/20' },
    { label: 'On the Way', status: 'On the Way', count: operations.filter(o => o.status === 'On the Way').length, icon: Truck, gradient: 'from-purple-500 to-pink-600', shadow: 'shadow-purple-500/20' },
    { label: 'Confirmed', status: 'Confirmed', count: operations.filter(o => o.status === 'Confirmed').length, icon: CheckCircle2, gradient: 'from-emerald-400 to-green-600', shadow: 'shadow-green-500/20' },
    { label: 'Picked Up', status: 'Picked Up', count: operations.filter(o => o.status === 'Picked Up').length, icon: MapPin, gradient: 'from-orange-400 to-red-500', shadow: 'shadow-orange-500/20' },
    { label: 'Completed', status: 'Completed', count: operations.filter(o => o.status === 'Completed').length, icon: CheckSquare, gradient: 'from-slate-400 to-slate-600', shadow: 'shadow-slate-500/20' },
  ];

  const TONE = { Pending: '#f59e0b', Assigned: '#0ea5e9', 'On the Way': '#8b5cf6', Confirmed: '#10b981', 'Picked Up': '#f97316', Completed: '#64748b' };
  const Kv = ({ label, value }) => <div className="min-w-0"><div className="text-[9px] font-bold uppercase tracking-wider text-slate-400">{label}</div><div className="truncate text-[12.5px] font-bold text-slate-800">{value || '—'}</div></div>;

  return (
    <div className="space-y-3 p-3 sm:p-5">
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="mr-auto min-w-0">
          <h1 className="text-[19px] font-extrabold leading-tight tracking-tight text-[#13234f]">Operations</h1>
          <p className="text-[12px] font-medium text-slate-500"><b className="text-[#0e8a85]">{operations.length}</b> services & transfers tracked live</p>
        </div>
        <div className="relative min-w-[190px] flex-1 sm:w-72 sm:flex-none">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search guest, booking, driver…" className="h-9 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-8 text-xs font-medium outline-none focus:border-[#0e8a85] focus:ring-2 focus:ring-[#0e8a85]/20" />
          {search && <button onClick={() => setSearch('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"><X className="h-3.5 w-3.5" /></button>}
        </div>
        <button type="button" onClick={exportOperations} className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-600 hover:border-[#0e8a85] hover:text-[#0e8a85]"><Download className="h-3.5 w-3.5" /> Export</button>
      </div>

      <div className="flex gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1 [scrollbar-width:none]">
        {statCards.map((c) => {
          const on = statusFilter === c.status;
          return (
            <button key={c.label} type="button" onClick={() => setStatusFilter(c.status)} className={`flex shrink-0 items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-bold ${on ? 'bg-[#13234f] text-white shadow-sm' : 'text-slate-500 hover:bg-slate-100'}`}>
              {c.status !== 'All' && <i className="h-2 w-2 rounded-full" style={{ background: TONE[c.status] }} />}
              {c.label === 'Total' ? 'All' : c.label}
              <span className={`rounded-full px-1.5 text-[10px] font-extrabold ${on ? 'bg-white/20' : 'bg-slate-100 text-slate-500'}`}>{c.count}</span>
            </button>
          );
        })}
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left">
            <thead className="border-b border-slate-200 bg-[#eef3f9] text-[10px] font-extrabold uppercase tracking-wider text-[#475b7a]">
              <tr>{['Time', 'Guest · Booking', 'Service', 'Route', 'Vehicle · Driver', 'Status', ''].map((h, i) => <th key={i} className="px-2.5 py-2.5 first:pl-4">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map(op => (
                <tr key={op.id} className="hv-row cursor-pointer odd:bg-white even:bg-slate-50/50 hover:bg-[#e9f6f5]" onClick={() => setSelectedOp(op)}>
                  <td className="whitespace-nowrap py-1.5 pl-4 pr-2.5"><div className="flex items-center gap-1.5"><span className="h-6 w-1 rounded-full" style={{ background: TONE[op.status] || '#94a3b8' }} /><span className="font-mono text-xs font-extrabold text-[#13234f]">{op.time}</span></div></td>
                  <td className="px-2.5 py-1.5"><div className="max-w-[200px] truncate text-[12.5px] font-extrabold text-[#13234f]">{op.guest}</div><div className="text-[10.5px] text-slate-500"><span className="font-mono font-bold text-[#0e8a85]">{op.bookingId}</span> · {op.pax} pax</div></td>
                  <td className="max-w-[180px] truncate px-2.5 py-1.5 text-xs font-semibold text-slate-700">{op.service}</td>
                  <td className="px-2.5 py-1.5 text-xs text-slate-600"><div className="max-w-[220px] truncate">{op.from} <span className="text-slate-300">→</span> {op.to}</div></td>
                  <td className="px-2.5 py-1.5 text-xs"><div className="font-semibold text-slate-700">{op.vehicle || '—'}</div><div className="text-[10.5px] text-slate-400">{op.driver || 'Unassigned'}</div></td>
                  <td className="px-2.5 py-1.5" onClick={e => e.stopPropagation()}>
                    <select value={op.status} onChange={e => handleStatusUpdate(op.id, e.target.value)} className={`cursor-pointer rounded-full border-0 px-2.5 py-1 text-[11px] font-bold ${getStatusBg(op.status)}`}>{statusOptions.slice(1).map(st => <option key={st} value={st}>{st}</option>)}</select>
                  </td>
                  <td className="px-2.5 py-1.5" onClick={e => e.stopPropagation()}><button onClick={() => setSelectedOp(op)} className="grid h-7 w-7 place-items-center rounded-md border border-slate-200 text-slate-500 hover:border-[#0e8a85] hover:text-[#0e8a85]"><Eye className="h-3.5 w-3.5" /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && <div className="py-12 text-center text-sm font-semibold text-slate-400">No operations for selected filters</div>}
        </div>
      </div>

      <Drawer isOpen={!!selectedOp} onClose={() => setSelectedOp(null)} title={`Operation ${selectedOp?.id || ''}`} subtitle={selectedOp ? `${selectedOp.guest} · ${selectedOp.service}` : ''} size="md">
        {selectedOp && (
          <div className="space-y-3">
            <div className="rounded-xl border border-slate-200 bg-white p-3">
              <div className="mb-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Status</div>
              <div className="flex flex-wrap gap-1.5">
                {statusOptions.slice(1).map(st => {
                  const on = selectedOp.status === st;
                  return <button key={st} onClick={() => handleStatusUpdate(selectedOp.id, st)} className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${on ? 'bg-[#13234f] text-white' : 'border border-slate-200 bg-white text-slate-600 hover:border-[#0e8a85]'}`}>{st}</button>;
                })}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-x-3 gap-y-3 rounded-xl border border-slate-200 bg-white p-3">
              <Kv label="Time" value={selectedOp.time} />
              <Kv label="Booking" value={selectedOp.bookingId} />
              <Kv label="Pax" value={`${selectedOp.pax} people`} />
              <Kv label="Guest" value={selectedOp.guest} />
              <Kv label="Service" value={selectedOp.service} />
              <Kv label="Vehicle" value={selectedOp.vehicle} />
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-3">
              <div className="mb-2 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Route</div>
              <ol className="relative ml-1.5 space-y-3 border-l-2 border-[#0e8a85]/30 pl-4">
                <li className="relative"><i className="absolute -left-[23px] top-1 h-2.5 w-2.5 rounded-full border-2 border-[#0e8a85] bg-white" /><div className="text-[10px] font-bold uppercase text-slate-400">Pickup</div><div className="text-[13px] font-extrabold text-slate-800">{selectedOp.from}</div>{selectedOp.pickupLocation && <div className="flex items-center gap-1 text-[11px] text-slate-500"><MapPin className="h-3 w-3" />{selectedOp.pickupLocation}</div>}</li>
                <li className="relative"><i className="absolute -left-[23px] top-1 h-2.5 w-2.5 rounded-full bg-[#173567]" /><div className="text-[10px] font-bold uppercase text-slate-400">Drop-off</div><div className="text-[13px] font-extrabold text-slate-800">{selectedOp.to}</div>{selectedOp.dropLocation && <div className="flex items-center gap-1 text-[11px] text-slate-500"><Navigation className="h-3 w-3" />{selectedOp.dropLocation}</div>}</li>
              </ol>
            </div>

            <div className="grid grid-cols-2 gap-x-3 gap-y-3 rounded-xl border border-slate-200 bg-white p-3">
              <Kv label="Driver" value={selectedOp.driver} />
              <Kv label="Driver phone" value={selectedOp.driverPhone} />
              <Kv label="Supplier" value={selectedOp.supplier} />
              <Kv label="Supplier phone" value={selectedOp.supplierPhone} />
            </div>

            {selectedOp.specialInstructions && (
              <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" /><div><div className="text-[10px] font-bold uppercase text-amber-800">Special instructions</div><div className="text-[12.5px] font-semibold leading-snug text-amber-900">{selectedOp.specialInstructions}</div></div></div>
            )}

            {selectedOp.timeline?.length > 0 && (
              <div className="rounded-xl border border-slate-200 bg-white p-3">
                <div className="mb-2 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Timeline</div>
                <ol className="relative ml-1.5 space-y-2.5 border-l border-slate-200 pl-4">
                  {selectedOp.timeline.map((t, i) => (
                    <li key={i} className="relative">
                      <i className={`absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full ring-2 ring-white ${t.status === 'done' ? 'bg-emerald-500' : t.status === 'active' ? 'animate-pulse bg-[#0e8a85]' : 'bg-slate-300'}`} />
                      <div className={`text-[12.5px] font-extrabold ${t.status === 'pending' ? 'text-slate-400' : 'text-slate-800'}`}>{t.event}</div>
                      <div className="text-[10.5px] text-slate-400">{t.time}</div>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        )}
      </Drawer>
    </div>
  );
}

function InfoCard({ icon: Icon, label, value, valueClass }) {
  return (
    <div className="bg-white p-2.5 rounded-xl border border-slate-200 shadow-sm flex items-start gap-3 transition-colors hover:border-blue-300">
      <div className="mt-0.5 bg-slate-50 p-1.5 rounded-lg text-slate-500 shrink-0">
        <Icon className="w-4 h-4" />
      </div>
      <div className="min-w-0">
        <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wide truncate">{label}</div>
        <div className={`text-[13px] font-extrabold mt-0.5 truncate ${valueClass || 'text-slate-800'}`}>{value || '—'}</div>
      </div>
    </div>
  );
}
