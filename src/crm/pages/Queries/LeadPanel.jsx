import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, History } from 'lucide-react';
import toast from 'react-hot-toast';
import { apiClient } from '../../lib/api';
import useLeadMeta from '../../hooks/useLeadMeta';
import { formatDate, formatDateTime } from '../../lib/date';
import ContactButtons from './ContactButtons';
import LostDialog from './LostDialog';

export const TEMPERATURE_TONE = { Hot: 'bg-rose-50 text-rose-700 ring-rose-200', Warm: 'bg-amber-50 text-amber-700 ring-amber-200', Cold: 'bg-sky-50 text-sky-700 ring-sky-200' };
const TEMPERATURE_SOLID = { Hot: 'bg-rose-500 text-white ring-rose-500 shadow-md', Warm: 'bg-amber-500 text-white ring-amber-500 shadow-md', Cold: 'bg-sky-500 text-white ring-sky-500 shadow-md' };
const field = 'h-8 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-700 outline-none focus:border-[#0e8a85]';
const label = 'mb-1 block text-[10px] font-extrabold uppercase tracking-wider text-slate-400';

/** Follow-up, assignment and history for one enquiry. Every change is saved at once. */
export default function LeadPanel({ query, onChanged }) {
  const [meta] = useLeadMeta();
  const [q, setQ] = useState(query);
  const [type, setType] = useState('Call');
  const [note, setNote] = useState('');
  const [next, setNext] = useState('');
  const [busy, setBusy] = useState(false);
  const [lostOpen, setLostOpen] = useState(false);
  useEffect(() => { setQ(query); }, [query]);

  const send = async (path, body, message) => {
    setBusy(true);
    try {
      const response = await apiClient.post(`/queries/${encodeURIComponent(q.id)}/${path}`, body);
      setQ(response.data);
      onChanged?.(response.data);
      if (message) toast.success(message);
      return true;
    } catch (error) { toast.error(error.message); return false; }
    finally { setBusy(false); }
  };

  const addActivity = async (event) => {
    event.preventDefault();
    if (await send('activities', { type, note, nextFollowUp: next }, 'Added to history')) { setNote(''); setNext(''); }
  };

  const closed = ['Confirmed', 'Lost'].includes(q.status);
  const overdue = !closed && q.followUpDate && meta.today && q.followUpDate < meta.today;
  const history = [...(q.activities || [])].reverse();

  return (
    <section className="rounded-xl border border-slate-200 bg-white" data-testid="lead-panel">
      <header className="flex flex-wrap items-center justify-between gap-2 rounded-t-xl border-b border-slate-100 bg-gradient-to-r from-[#e6f6f4] to-white px-3.5 py-2">
        <h3 className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.12em] text-slate-500"><History className="h-3.5 w-3.5 text-[#0e8a85]" />Lead follow-up</h3>
        <ContactButtons query={q} onContact={(channel) => { setType(channel); toast(`Add a note after the ${channel} so it is kept in history.`); }} />
      </header>
      <div className="space-y-3 p-3.5">
        {overdue && <p className="flex items-center gap-2 rounded-lg bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700"><AlertTriangle className="h-4 w-4" />Follow-up overdue since {formatDate(q.followUpDate)}</p>}
        {q.duplicateOf?.length > 0 && <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800">Possible duplicate of {q.duplicateOf.map((id) => <Link key={id} to={`/app/queries/${id}`} className="ml-1 font-extrabold underline">{id}</Link>)} (same mobile or email)</p>}
        {q.status === 'Lost' && <p className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700">Lost: <b>{q.lostReason || 'No reason recorded'}</b>{q.lostRemarks ? ` - ${q.lostRemarks}` : ''}</p>}
        <div className="grid grid-cols-2 gap-2">
          <div className="col-span-2">
            <span className={label}>Lead rating</span>
            <div className="flex gap-1.5">
              {meta.temperatures.map((value) => <button type="button" key={value} disabled={busy} onClick={() => send('lead', { temperature: value })} className={`h-8 flex-1 rounded-lg text-xs font-extrabold ring-1 transition ${q.leadTemperature === value ? TEMPERATURE_SOLID[value] : `${TEMPERATURE_TONE[value]} hover:brightness-95`}`}>{value}</button>)}
            </div>
          </div>
          <label><span className={label}>Assigned to</span>
            <select className={field} disabled={!meta.canAssign || busy} value={q.assignedUserId || ''} onChange={(e) => send('lead', { assignedUserId: e.target.value }, 'Assignment updated')}>
              <option value="">{meta.canAssign ? 'Unassigned' : q.assignedTo || 'Unassigned'}</option>
              {meta.canAssign && <option value="auto">Auto-assign now</option>}
              {q.assignedUserId && !meta.consultants.some((person) => person.id === q.assignedUserId) && <option value={q.assignedUserId}>{q.assignedTo}</option>}
              {meta.consultants.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}
            </select>
          </label>
          <label><span className={label}>Lead source</span>
            <select className={field} disabled={busy} value={q.leadSource || ''} onChange={(e) => send('lead', { leadSource: e.target.value }, 'Source updated')}>
              <option value="">Not recorded</option>
              {[...new Set([...meta.sources, q.leadSource].filter(Boolean))].map((value) => <option key={value}>{value}</option>)}
            </select>
          </label>
          <label><span className={label}>Next follow-up</span>
            <input type="date" className={field} disabled={busy} value={q.followUpDate || ''} onChange={(e) => send('lead', { followUpDate: e.target.value }, 'Follow-up date saved')} />
          </label>
          <div className="flex items-end">
            {q.status === 'Lost'
              ? <button type="button" disabled={busy} onClick={() => send('lead', { status: 'Working' }, 'Enquiry reopened')} className="h-8 w-full rounded-lg border border-slate-200 text-xs font-bold text-slate-600">Reopen enquiry</button>
              : q.status !== 'Confirmed' && <button type="button" onClick={() => setLostOpen(true)} className="h-8 w-full rounded-lg border border-rose-200 text-xs font-bold text-rose-600 hover:bg-rose-50">Mark as lost</button>}
          </div>
        </div>

        <form onSubmit={addActivity} className="space-y-2 rounded-lg bg-slate-50 p-2.5">
          <div className="flex gap-2">
            <select aria-label="Activity type" className={`${field} !w-28`} value={type} onChange={(e) => setType(e.target.value)}>{meta.activityTypes.map((value) => <option key={value}>{value}</option>)}</select>
            <input aria-label="Next follow-up after this activity" title="Next follow-up" type="date" className={field} value={next} onChange={(e) => setNext(e.target.value)} />
          </div>
          <textarea aria-label="Activity note" rows={2} className={`${field} !h-auto py-1.5`} value={note} onChange={(e) => setNote(e.target.value)} placeholder="What was discussed?" />
          <button type="submit" disabled={busy || !note.trim()} className="h-8 rounded-lg bg-[#0e8a85] px-4 text-xs font-extrabold text-white disabled:opacity-50">Add to history</button>
        </form>

        <ol className="max-h-64 space-y-2 overflow-y-auto">
          {history.map((item) => (
            <li key={item.id} className="border-l-2 border-slate-200 pl-3">
              <p className="text-xs font-semibold text-[#13234f]">{item.type !== 'System' && <b className="mr-1 text-[#0e8a85]">{item.type}:</b>}{item.note}</p>
              <p className="text-[10.5px] text-slate-400">{item.by} · {formatDateTime(item.at)}{item.nextFollowUp ? ` · next ${formatDate(item.nextFollowUp)}` : ''}</p>
            </li>
          ))}
          {!history.length && <li className="text-xs text-slate-400">No history yet.</li>}
        </ol>
      </div>
      {lostOpen && <LostDialog reasons={meta.lostReasons} onClose={() => setLostOpen(false)} onSave={async (values) => { if (await send('lead', { status: 'Lost', ...values }, 'Marked as lost')) setLostOpen(false); }} />}
    </section>
  );
}
