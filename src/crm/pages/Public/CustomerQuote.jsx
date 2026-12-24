import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { apiClient } from '../../lib/api';
import { amount, buildQuotationPdf, quotationFilename } from '../../lib/premiumQuotationPdf';
import logo from '../../assets/logo-color.png';

const date = (value) => (value ? new Date(`${value}T00:00:00`).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : 'To be confirmed');
const STATE_TEXT = {
  accepted: 'You have accepted this quotation. Our team will contact you about the next steps.',
  rejected: 'You have declined this quotation. Tell us what to change and we will prepare another.',
  expired: 'This quotation has expired. Please ask us for an updated one.',
  superseded: 'We are updating this quotation. Please ask us for the latest version.',
  cancelled: 'This quotation has been cancelled.',
};
const card = 'rounded-2xl border border-slate-200 bg-white p-5';
const title = 'mb-3 text-sm font-extrabold uppercase tracking-wider text-[#13234f]';

export default function CustomerQuote() {
  const { token } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [name, setName] = useState('');
  const [reason, setReason] = useState('');
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = () => apiClient.get(`/quote/${encodeURIComponent(token)}`, { cache: 'no-store' }).then((r) => setData(r.data)).catch((e) => setError(e.message));
  useEffect(() => { load().then(() => apiClient.post(`/quote/${encodeURIComponent(token)}/viewed`).catch(() => {})); }, [token]);

  if (!data) return <div className="grid min-h-screen place-items-center bg-slate-50 p-6 text-sm font-semibold text-slate-600">{error || 'Loading your quotation…'}</div>;
  const q = data.quotation;

  const download = async () => (await buildQuotationPdf(q, { link: window.location.href })).save(quotationFilename(q));
  const respond = async (decision) => {
    setBusy(true); setError('');
    try {
      await apiClient.post(`/quote/${encodeURIComponent(token)}/respond`, { decision, name, reason, version: q.version });
      await load();
    } catch (failure) { setError(failure.message); await load(); }
    finally { setBusy(false); }
  };

  return (
    <main className="h-screen overflow-y-auto bg-slate-50 px-3 py-5">
      <div className="mx-auto max-w-3xl space-y-4">
        <header className={`${card} flex flex-wrap items-center justify-between gap-4`}>
          <img src={logo} alt="TripNest" className="h-16 w-auto" />
          <div className="text-right text-xs text-slate-500">
            <p className="text-base font-extrabold text-[#13234f]">{q.templateType} quotation</p>
            <p>Ref {q.ref} · Version {q.version}</p>
            <p>Valid until <b>{date(q.validUntil)}</b></p>
          </div>
        </header>

        <section className="rounded-2xl bg-[#13234f] p-6 text-white">
          <p className="text-xs font-bold uppercase tracking-wider text-teal-200">Prepared for {q.guestName || 'our guest'}</p>
          <h1 className="mt-1 text-2xl font-extrabold">{q.title || q.destination || 'Your journey'}</h1>
          <p className="mt-1 text-sm text-slate-200">{date(q.travelDate)} - {date(q.endDate)} · {q.adults} adult{q.adults === 1 ? '' : 's'}{q.children ? ` · ${q.children} child${q.children === 1 ? '' : 'ren'}` : ''}</p>
          <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
            <div><p className="text-3xl font-extrabold" data-testid="quote-total">{amount(q, q.total)}</p><p className="text-xs text-slate-300">{amount(q, q.perPerson)} per traveller</p></div>
            <button type="button" onClick={download} className="rounded-full bg-white px-5 py-2 text-sm font-extrabold text-[#13234f]">Download PDF</button>
          </div>
        </section>

        {q.days.length > 0 && <section className={card}><h2 className={title}>Itinerary</h2>
          {q.days.map((day) => (
            <div key={day.day} className="mb-4 border-l-2 border-[#0e8a85] pl-4 last:mb-0">
              <p className="font-extrabold text-[#13234f]">Day {day.day}: {day.title || day.destination}</p>
              <p className="text-xs text-slate-500">{day.date && date(day.date)}{day.destination ? ` · ${day.destination}` : ''}</p>
              {day.description && day.description !== day.title && <p className="mt-1 text-sm text-slate-600">{day.description}</p>}
              {day.services.map((s, i) => <p key={`${s.name}-${i}`} className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-sm"><span className="mr-2 text-[10px] font-extrabold uppercase text-[#0e8a85]">{s.type}</span><b className="text-slate-700">{s.name}</b><span className="block text-xs text-slate-500">{[s.time, s.detail].filter(Boolean).join(' · ')}</span></p>)}
            </div>
          ))}
        </section>}

        {q.flights.length > 0 && <section className={card}><h2 className={title}>Flights</h2>{q.flights.map((f, i) => <p key={i} className="text-sm text-slate-700"><b>{f.airline || 'Flight'}</b> {f.from} to {f.to} · {f.date && date(f.date)} {f.departure} - {f.arrival}</p>)}</section>}

        {(q.inclusions.length > 0 || q.exclusions.length > 0) && <section className={`${card} grid gap-5 sm:grid-cols-2`}>
          {[['Included', q.inclusions], ['Not included', q.exclusions]].map(([heading, items]) => <div key={heading}><h2 className={title}>{heading}</h2><ul className="list-disc space-y-1 pl-5 text-sm text-slate-600">{items.map((item) => <li key={item}>{item}</li>)}</ul></div>)}
        </section>}

        <section className={card}><h2 className={title}>Price summary</h2>
          {[['Trip price', q.subtotal], q.discount ? ['Discount', -q.discount] : null, q.tax ? [`Tax (${q.taxPercent}%)`, q.tax] : null].filter(Boolean).map(([label, value]) => <p key={label} className="flex justify-between border-b border-slate-100 py-1.5 text-sm"><span>{label}</span><b>{value < 0 ? `- ${amount(q, -value)}` : amount(q, value)}</b></p>)}
          <p className="flex justify-between pt-2 text-base font-extrabold text-[#13234f]"><span>Total</span><span>{amount(q, q.total)}</span></p>
        </section>

        {[['Payment terms', q.paymentTerms], ['Cancellation policy', q.cancellationPolicy], ['Refund conditions', q.refundConditions], ['Terms and conditions', q.terms]].filter(([, v]) => v).map(([heading, value]) => <section key={heading} className={card}><h2 className={title}>{heading}</h2><p className="whitespace-pre-line text-sm text-slate-600">{value}</p></section>)}

        <section className={card} data-testid="quote-response">
          {data.state !== 'open' ? <p className="text-sm font-bold text-[#13234f]">{STATE_TEXT[data.state]}</p> : <>
            <h2 className={title}>Your decision</h2>
            <label className="block text-xs font-bold text-slate-600">Your full name<input value={name} onChange={(e) => setName(e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm" /></label>
            <label className="mt-3 flex items-start gap-2 text-xs text-slate-600"><input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} /> I have read the price, inclusions and terms above, and I want to book this trip.</label>
            <button type="button" disabled={busy || !agree || name.trim().length < 2} onClick={() => respond('accept')} className="mt-3 h-11 w-full rounded-full bg-[#0e8a85] text-sm font-extrabold text-white disabled:opacity-40">Accept quotation</button>
            <label className="mt-5 block text-xs font-bold text-slate-600">Not quite right? Tell us why (optional)<textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={2} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" /></label>
            <button type="button" disabled={busy || name.trim().length < 2} onClick={() => respond('reject')} className="mt-2 h-10 w-full rounded-full border border-slate-300 text-sm font-bold text-slate-600 disabled:opacity-40">Decline</button>
          </>}
          {error && <p role="alert" className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">{error}</p>}
        </section>
        <footer className="pb-6 text-center text-xs text-slate-400">{[q.company?.name, q.company?.phone, q.company?.email].filter(Boolean).join(' · ')}</footer>
      </div>
    </main>
  );
}
