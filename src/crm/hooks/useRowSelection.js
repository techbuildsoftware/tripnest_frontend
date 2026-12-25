import { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * Tick-box selection for a list page. Only rows that are on screen can be
 * selected: after a search, filter or page change, rows that are no longer
 * visible drop out, so nothing hidden can be deleted by mistake.
 */
export default function useRowSelection(records) {
  const [ids, setIds] = useState(() => new Set());
  const selected = useMemo(() => records.filter((record) => ids.has(record.id)), [records, ids]);
  const visibleIds = useMemo(() => new Set(selected.map((record) => record.id)), [selected]);

  // Forget rows that left the screen, so they do not come back ticked later.
  useEffect(() => {
    setIds((current) => {
      const kept = records.filter((record) => current.has(record.id)).map((record) => record.id);
      return kept.length === current.size ? current : new Set(kept);
    });
  }, [records]);

  const toggle = useCallback((id) => {
    const next = new Set(visibleIds);
    if (next.has(id)) next.delete(id); else next.add(id);
    setIds(next);
  }, [visibleIds]);
  const allSelected = records.length > 0 && selected.length === records.length;
  const toggleAll = useCallback(() => setIds(allSelected ? new Set() : new Set(records.map((record) => record.id))), [allSelected, records]);
  const clear = useCallback(() => setIds(new Set()), []);
  const keepOnly = useCallback((list) => setIds(new Set(list)), []);

  return { selected, count: selected.length, isSelected: (id) => visibleIds.has(id), toggle, toggleAll, allSelected, clear, keepOnly };
}

/** Deletes a few records at a time and reports the ones that could not be deleted. */
export async function deleteMany(ids, deleteOne, onProgress) {
  const failed = [];
  let done = 0;
  for (let start = 0; start < ids.length; start += 4) {
    await Promise.all(ids.slice(start, start + 4).map(async (id) => {
      try { await deleteOne(id); } catch (error) { failed.push({ id, message: error.message }); }
      done += 1;
      onProgress?.(done);
    }));
  }
  return { failed, deleted: ids.length - failed.length };
}
