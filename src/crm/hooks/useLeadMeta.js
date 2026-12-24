import { useEffect, useState } from 'react';
import { apiClient } from '../lib/api';

const EMPTY = { sources: [], lostReasons: [], temperatures: ['Hot', 'Warm', 'Cold'], activityTypes: ['Call', 'WhatsApp', 'Email', 'Meeting', 'Note'], consultants: [], agents: [], destinations: [], canAssign: false, autoAssign: true, today: '' };

export default function useLeadMeta() {
  const [meta, setMeta] = useState(EMPTY);
  useEffect(() => {
    let active = true;
    apiClient.get('/queries/meta', { cache: 'no-store' }).then((response) => active && setMeta({ ...EMPTY, ...response.data })).catch(() => {});
    return () => { active = false; };
  }, []);
  return [meta, setMeta];
}
