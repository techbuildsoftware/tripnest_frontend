import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Copy, Download, ExternalLink, Mail, MessageCircle, Plus, Trash2 } from 'lucide-react';
import Drawer from '../../components/ui/Drawer';
import { apiClient } from '../../lib/api';
import { waUrl } from '../../lib/contact';
import { formatDateTime } from '../../lib/date';
import { amount, buildQuotationPdf, quotationFilename } from '../../lib/premiumQuotationPdf';

const field = 'mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 outline-none focus:border-[#0e8a85]';
const label = 'block text-[11px] font-bold text-slate-500';
const heading = 'text-[11px] font-extrabold uppercase tracking-wider text-[#13234f]';
const button = 'inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-bold text-slate-700 hover:border-[#0e8a85] disabled:opacity-50';
const thb = (value) => `THB ${Number(value || 0).toLocaleString('en-US')}`;

// Starting points only. Every [__] must be replaced before a quotation can be shared.
const SAMPLES = {
  'Holiday Package': { inclusions: 'Accommodation as listed\nTransfers as listed\nSightseeing as listed', exclusions: 'International flights\nVisa fees\nPersonal expenses\nTravel insurance', paymentTerms: '[__]% deposit to confirm. Balance due [__] days before travel.', cancellationPolicy: 'Cancel [__] days or more before travel: [__]% charge. Later: [__]% charge.', refundConditions: 'Approved refunds are returned to the original payment method within [__] working days.' },
  Hotel: { inclusions: 'Room as listed\nMeal plan as listed', exclusions: 'City or tourism taxes payable at the hotel\nPersonal expenses', paymentTerms: 'Full payment of [__]% due [__] days before check-in.', cancellationPolicy: 'Free cancellation until [__] days before check-in. After that [__] night(s) are charged.', refundConditions: 'No refund for no-shows or early departure. Approved refunds take [__] working days.' },
  Flight: { inclusions: 'Air fare as listed\nAirline taxes', exclusions: 'Seat selection and extra baggage\nTravel insurance', paymentTerms: 'Full payment is due before the ticket is issued. Fares can change until then.', cancellationPolicy: 'Airline fare rules apply, plus a service fee of [__].', refundConditions: 'Refunds follow the airline and are paid after the airline returns the money, usually [__] days.' },
  Activity: { inclusions: 'Activity entry as listed\nSafety equipment', exclusions: 'Food and drinks unless listed\nPersonal expenses', paymentTerms: 'Full payment is due to confirm the slot.', cancellationPolicy: 'Cancel at least [__] hours before the activity for a refund.', refundConditions: 'If the operator cancels for weather or safety, you may rebook or take a full refund.' },
};

export default function QuotationDesk({ quotationId, onClose, onChanged }) {
  const [data, setData] = useState(null);
  const [form, setForm] = useState(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const base = `/quotation-desk/${encodeURIComponent(quotationId)}`;
  const apply = (next) => { setData(next); setForm(next.settings); setDirty(false); };

  useEffect(() => { apiClient.get(base, { cache: 'no-store' }).then((r) => apply(r.data)).catch((e) => { toast.error(e.message); onClose(); }); }, [quotationId]);

  const set = (key, value) => { setForm((current) => ({ ...current, [key]: value })); setDirty(true); };
  const setFlight = (index, key, value) => set('flights', form.flights.map((f, i) => (i === index ? { ...f, [key]: value } : f)));

  const save = async () => {
    if (!dirty) return true;
    const response = await apiClient.put(base, form);
    apply(response.data);
    await onChanged();
    return true;
  };

  const run = async (work) => {
    setBusy(true);
    try { await save(); await work(); }
    catch (error) { toast.error(error.message); }
    finally { setBusy(false); }
  };

  const share = async (channel) => {
    const response = await apiClient.post(`${base}/share`, { channel });
    apply((await apiClient.get(base, { cache: 'no-store' })).data);
    await onChanged();
    return { ...response.data, link: `${window.location.origin}${response.data.path}` };
  };

  const downloadPdf = () => run(async () => {
    const view = (await apiClient.get(`${base}/preview`, { cache: 'no-store' })).data;
    const current = data.share?.version === view.version ? `${window.location.origin}/crm/quote/${data.share.token}` : '';
    (await buildQuotationPdf(view, { link: current })).save(quotationFilename(view));
  });

  const copyLink = () => run(async () => {
    const { link } = await share('link');
    try { await navigator.clipboard.writeText(link); toast.success('Customer link copied'); }
    catch { window.prompt('Copy the customer link', link); }
  });

  const openPreview = () => {
    const tab = window.open('', '_blank');
    run(async () => {
      try {
        const { link } = await share('link');
        if (tab) tab.location.href = link; else window.location.assign(link);
      } catch (error) { tab?.close(); throw error; }
    });
  };

  const whatsapp = () => {
    // Open the tab during the click so the browser does not block it.
    const tab = window.open('', '_blank');
    run(async () => {
      try {
        const { link, view } = await share('whatsapp');
        const text = `Hello ${view.guestName || ''}, your TripNest quotation ${view.ref} (${amount(view, view.total)}) is ready. View, download and accept it here: ${link}`;
        const url = waUrl(form.recipientPhone, text) || `https://wa.me/?text=${encodeURIComponent(text)}`;
        if (tab) tab.location.href = url; else window.location.assign(url);
        toast.success('WhatsApp opened. Press send there.');
      } catch (error) { tab?.close(); throw error; }
    });
  };

  const email = () => run(async () => {
    const { view, link } = await share('email');
    const pdf = await buildQuotationPdf(view, { link });
    await apiClient.post(`${base}/email`, { to: form.recipientEmail, message, origin: window.location.origin, filename: quotationFilename(view), pdfBase64: pdf.output('datauristring').split(',')[1] });
    apply((await apiClient.get(base, { cache: 'no-store' })).data);
    toast.success('Quotation emailed');
  });

  const fillSample = () => {
    const sample = SAMPLES[form.templateType];
    setForm((current) => ({ ...current, ...Object.fromEntries(Object.entries(sample).filter(([key]) => !String(current[key] || '').trim())) }));
    setDirty(true);
  };

  const internal = data?.internal;
  const missingTerms = form && ['paymentTerms', 'cancellationPolicy', 'refundConditions'].filter((key) => !String(form[key] || '').trim()).length;

  return (
    <Drawer isOpen onClose={onClose} size="lg" title="Customer quotation" subtitle={data ? `${data.id} · V${data.version} · ${data.status}${data.bookingId ? ` · ${data.bookingId}` : ''}` : 'Loading…'}>
      {!form ? <p className="text-sm text-slate-500">Loading…</p> : (
        <div className="space-y-5" data-testid="quotation-desk">
          {data.pendingHotels.length > 0 && <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800">Hotel not yet marked Available: {data.pendingHotels.join(', ')}. If the customer accepts now, no booking is created until you confirm it.</p>}
          {data.response && <p className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700">{data.response.name} {data.response.decision === 'accept' ? 'accepted' : 'declined'} V{data.response.version}{data.response.reason ? `: ${data.response.reason}` : ''}</p>}

          {internal && <section className="rounded-xl border border-slate-200 p-3">
            <h3 className={heading}>Internal pricing <span className="ml-1 rounded bg-rose-50 px-1.5 text-[9px] text-rose-600">Never shown to customer</span></h3>
            <table className="mt-2 w-full text-xs"><thead><tr className="text-left text-slate-400"><th>Category</th><th className="text-right">Supplier cost</th><th className="text-right">Selling</th></tr></thead>
              <tbody>{internal.rows.map((r) => <tr key={r.label} className="border-t border-slate-100"><td>{r.label}</td><td className="text-right">{thb(r.cost)}</td><td className="text-right">{thb(r.selling)}</td></tr>)}</tbody></table>
            <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
              {[['Supplier cost', thb(internal.supplierCost)], ['Services + markup', thb(internal.servicesAndMarkup)], ['Discount', thb(internal.discount)], ['Tax', thb(internal.tax)], ['Final selling price', thb(internal.finalPrice)], ['Gross profit (excl. tax)', thb(internal.grossProfit)], ['Margin on selling', `${internal.marginPercent}%`], ['Markup on cost', `${internal.markupPercent}%`], ['Agent commission', internal.commission === null ? 'No rate set' : `${thb(internal.commission)} (${internal.commissionPercent}%)`], ['Profit after commission', thb(internal.netProfit)]].map(([k, v]) => <div key={k} className="flex justify-between gap-2 border-b border-slate-50"><dt className="text-slate-500">{k}</dt><dd className="font-bold text-[#13234f]">{v}</dd></div>)}
            </dl>
          </section>}

          <section className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <label className={label}>Template<select className={field} value={form.templateType} onChange={(e) => set('templateType', e.target.value)}>{Object.keys(SAMPLES).map((v) => <option key={v}>{v}</option>)}</select></label>
            <label className={label}>Customer currency<select className={field} value={form.customerCurrency} onChange={(e) => set('customerCurrency', e.target.value)}><option>THB</option><option>INR</option><option>USD</option></select></label>
            <label className={label}>Valid until<input type="date" className={field} value={form.validUntil} onChange={(e) => set('validUntil', e.target.value)} /></label>
            <label className={label}>Discount type<select className={field} value={form.discountType} onChange={(e) => set('discountType', e.target.value)}><option value="fixed">Amount (THB)</option><option value="percentage">Percentage</option></select></label>
            <label className={label}>Discount<input type="number" min="0" className={field} value={form.discountValue} onChange={(e) => set('discountValue', e.target.value)} /></label>
            <label className={label}>Tax %<input type="number" min="0" max="100" className={field} value={form.taxPercent} onChange={(e) => set('taxPercent', e.target.value)} /></label>
          </section>

          <section className="space-y-2">
            <div className="flex items-center justify-between"><h3 className={heading}>Inclusions and terms</h3><button type="button" className="text-xs font-bold text-[#0e8a85] underline" onClick={fillSample}>Fill empty boxes with sample wording</button></div>
            <div className="grid gap-2 sm:grid-cols-2">
              <label className={label}>Inclusions (one per line)<textarea rows={4} className={field} value={form.inclusions} onChange={(e) => set('inclusions', e.target.value)} /></label>
              <label className={label}>Exclusions (one per line)<textarea rows={4} className={field} value={form.exclusions} onChange={(e) => set('exclusions', e.target.value)} /></label>
            </div>
            {[['paymentTerms', 'Payment terms'], ['cancellationPolicy', 'Cancellation policy'], ['refundConditions', 'Refund conditions']].map(([key, text]) => <label key={key} className={label}>{text}<textarea rows={2} className={field} value={form[key]} onChange={(e) => set(key, e.target.value)} /></label>)}
          </section>

          <section className="space-y-2">
            <div className="flex items-center justify-between"><h3 className={heading}>Flights</h3><button type="button" className={button} onClick={() => set('flights', [...form.flights, {}])}><Plus className="h-3.5 w-3.5" /> Add flight</button></div>
            {form.flights.map((f, i) => <div key={i} className="grid grid-cols-3 gap-1 sm:grid-cols-7">
              {[['date', 'date'], ['airlineFlight', 'Airline / no.'], ['fromSector', 'From'], ['toSector', 'To'], ['departure', 'Departs'], ['arrival', 'Arrives']].map(([key, hint]) => <input key={key} aria-label={`Flight ${i + 1} ${hint}`} type={key === 'date' ? 'date' : 'text'} placeholder={hint} className={field} value={f[key] || ''} onChange={(e) => setFlight(i, key, e.target.value)} />)}
              <button type="button" aria-label={`Remove flight ${i + 1}`} className={button} onClick={() => set('flights', form.flights.filter((_, x) => x !== i))}><Trash2 className="h-3.5 w-3.5" /></button>
            </div>)}
          </section>

          <div className="flex items-center gap-2"><button type="button" disabled={busy || !dirty} className="h-9 rounded-lg bg-[#13234f] px-4 text-xs font-extrabold text-white disabled:opacity-40" onClick={() => run(async () => toast.success('Saved'))}>Save</button><span className="text-xs text-slate-500">Final price: <b>{thb(data.totalSelling)}</b>{dirty ? ' (save to recalculate)' : ''}</span></div>

          <section className="space-y-2 rounded-xl bg-slate-50 p-3">
            <h3 className={heading}>Send to customer</h3>
            {missingTerms > 0 && <p className="text-xs font-semibold text-amber-700">{missingTerms} policy box(es) are empty and will be left out of the quotation.</p>}
            <div className="grid gap-2 sm:grid-cols-2">
              <label className={label}>Customer mobile (with country code)<input className={field} value={form.recipientPhone} onChange={(e) => set('recipientPhone', e.target.value)} /></label>
              <label className={label}>Customer email<input type="email" className={field} value={form.recipientEmail} onChange={(e) => set('recipientEmail', e.target.value)} /></label>
            </div>
            <label className={label}>Email message (optional)<textarea rows={2} className={field} value={message} onChange={(e) => setMessage(e.target.value)} /></label>
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={busy} className={button} onClick={downloadPdf}><Download className="h-3.5 w-3.5" /> Download PDF</button>
              <button type="button" disabled={busy} className={button} onClick={whatsapp}><MessageCircle className="h-3.5 w-3.5 text-emerald-600" /> WhatsApp</button>
              <button type="button" disabled={busy || !form.recipientEmail} className={button} onClick={email}><Mail className="h-3.5 w-3.5" /> Email with PDF</button>
              <button type="button" disabled={busy} className={button} onClick={copyLink}><Copy className="h-3.5 w-3.5" /> Copy link</button>
              <button type="button" disabled={busy} className={button} onClick={openPreview}><ExternalLink className="h-3.5 w-3.5" /> Open customer page</button>
            </div>
            {data.share && <p className="text-[11px] text-slate-500">Customer link shows V{data.share.version} in {data.share.currency}.{data.share.version !== data.version ? ' Share again to send the current version.' : ''}</p>}
          </section>

          <section className="grid gap-4 sm:grid-cols-2">
            <div><h3 className={heading}>History</h3><ol className="mt-2 max-h-56 space-y-1.5 overflow-y-auto">{data.history.map((h, i) => <li key={i} className="border-l-2 border-slate-200 pl-2 text-xs"><b className="text-[#13234f]">{h.event}</b> · V{h.version}<span className="block text-[10.5px] text-slate-400">{h.by} · {formatDateTime(h.at)}{h.detail ? ` · ${h.detail}` : ''}</span></li>)}{!data.history.length && <li className="text-xs text-slate-400">Nothing yet.</li>}</ol></div>
            <div><h3 className={heading}>Earlier versions</h3><ol className="mt-2 space-y-1.5">{data.versions.map((v) => <li key={`${v.version}-${v.createdAt}`} className="text-xs"><b>V{v.version}</b> · {thb(v.sellingPrice)}<span className="block text-[10.5px] text-slate-400">{formatDateTime(v.createdAt)} · {v.notes}</span></li>)}{!data.versions.length && <li className="text-xs text-slate-400">This is the first version.</li>}</ol><p className="mt-1 text-[10.5px] text-slate-400">Use Restore in the builder to bring one back.</p></div>
          </section>
        </div>
      )}
    </Drawer>
  );
}
