import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiClient } from '../../lib/api';

/** Warns while typing when another enquiry already has this mobile number or email. */
export default function DuplicateWarning({ phone, email, excludeId = '' }) {
  const [matches, setMatches] = useState([]);
  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      if (String(phone || '').replace(/\D/g, '').length < 8 && !/^\S+@\S+\.\S+$/.test(email || '')) { setMatches([]); return; }
      const params = new URLSearchParams({ phone: phone || '', email: email || '', excludeId });
      apiClient.get(`/queries/duplicates?${params}`, { cache: 'no-store' }).then((r) => active && setMatches(r.data || [])).catch(() => {});
    }, 500);
    return () => { active = false; clearTimeout(timer); };
  }, [phone, email, excludeId]);
  if (!matches.length) return null;
  return (
    <div role="alert" className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900">
      This mobile number or email is already on: {matches.map((row) => <Link key={row.id} to={`/app/queries/${row.id}`} className="mr-2 font-extrabold underline">{row.id} ({row.contactPerson}, {row.status})</Link>)}
    </div>
  );
}
