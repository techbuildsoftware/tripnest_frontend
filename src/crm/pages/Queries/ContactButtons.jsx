import React from 'react';
import { Phone, MessageCircle, Mail } from 'lucide-react';
import { telUrl, waUrl } from '../../lib/contact';

const box = 'grid h-7 w-7 place-items-center rounded-full transition hover:text-white';

export default function ContactButtons({ query: q, onContact }) {
  const phone = q.mobileNumber || q.guests?.find((guest) => guest.phone)?.phone || q.landlineNumber;
  const stop = (channel) => (event) => { event.stopPropagation(); onContact?.(channel); };
  return (
    <span className="inline-flex justify-end gap-1">
      {phone && <a href={telUrl(phone)} onClick={stop('Call')} title={`Call ${phone}`} aria-label={`Call ${phone}`} className={`${box} bg-sky-50 text-sky-600 hover:bg-sky-500`}><Phone className="h-3.5 w-3.5" /></a>}
      {waUrl(phone) && <a href={waUrl(phone, `Hello ${q.contactPerson || ''}, this is TripNest about your enquiry ${q.id}.`)} onClick={stop('WhatsApp')} target="_blank" rel="noreferrer" title="WhatsApp" aria-label="WhatsApp" className={`${box} bg-emerald-50 text-emerald-600 hover:bg-emerald-500`}><MessageCircle className="h-3.5 w-3.5" /></a>}
      {q.contactEmail && <a href={`mailto:${q.contactEmail}?subject=${encodeURIComponent(`Your TripNest enquiry ${q.id}`)}`} onClick={stop('Email')} title={`Email ${q.contactEmail}`} aria-label="Email" className={`${box} bg-rose-50 text-rose-500 hover:bg-rose-500`}><Mail className="h-3.5 w-3.5" /></a>}
    </span>
  );
}
