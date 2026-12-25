import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Trash2, X } from 'lucide-react';
import toast from 'react-hot-toast';
import ConfirmDialog from './ConfirmDialog';
import { deleteMany } from '../../hooks/useRowSelection';

function Tick({ checked, mixed = false, onChange, label, disabled }) {
  const ref = useRef(null);
  useEffect(() => { if (ref.current) ref.current.indeterminate = mixed; }, [mixed]);
  return <input ref={ref} type="checkbox" checked={checked} disabled={disabled} onChange={onChange} aria-label={label} className="block h-4 w-4 cursor-pointer accent-[#0e8a85] disabled:cursor-default" />;
}

/** Heading cell: selects every row on this page. */
export function SelectAllCell({ selection, disabled, label }) {
  return (
    <th className="w-11 !p-0">
      <label className="flex cursor-pointer items-center justify-center py-2.5 pl-3 pr-1" title={selection.allSelected ? 'Clear selection' : 'Select all on this page'}>
        <Tick checked={selection.allSelected} mixed={selection.count > 0 && !selection.allSelected} disabled={disabled} onChange={selection.toggleAll} label={`Select all ${label} on this page`} />
      </label>
    </th>
  );
}

/** Row cell: the whole cell is clickable, and never opens the row. */
export function SelectCell({ selection, id }) {
  return (
    <td className="w-11 !p-0" onClick={(event) => event.stopPropagation()}>
      <label className="flex min-h-[28px] cursor-pointer items-center justify-center pl-3 pr-1">
        <Tick checked={selection.isSelected(id)} onChange={() => selection.toggle(id)} label={`Select ${id}`} />
      </label>
    </td>
  );
}

/** Bar shown while rows are selected, with its own confirmation. */
export function BulkDeleteBar({ selection, one, many, note, deleteOne, onDone }) {
  const [confirming, setConfirming] = useState(false);
  const [progress, setProgress] = useState(null);
  const { count } = selection;
  const noun = count === 1 ? one : many;

  const run = async () => {
    const ids = selection.selected.map((record) => record.id);
    setProgress({ done: 0, total: ids.length });
    const { failed, deleted } = await deleteMany(ids, deleteOne, (done) => setProgress({ done, total: ids.length }));
    setProgress(null);
    selection.keepOnly(failed.map((item) => item.id));
    if (deleted) toast.success(`${deleted} ${deleted === 1 ? one : many} deleted`);
    if (failed.length) toast.error(`${failed.length} could not be deleted (${failed.slice(0, 3).map((item) => item.id).join(', ')}${failed.length > 3 ? '…' : ''}): ${failed[0].message}`);
    onDone({ deleted, failed: failed.length });
  };

  if (!count && !progress) return null;
  const ids = selection.selected.map((record) => record.id);
  return createPortal(
    <>
      <div role="region" aria-label="Selected rows" className="fixed bottom-5 left-1/2 z-40 flex max-w-[calc(100vw-24px)] -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-xl bg-[#13234f] p-2 pl-4 text-white shadow-[0_16px_36px_-12px_rgba(19,35,79,.6)]">
        <span className="mr-2 text-[13px] font-bold tabular-nums" aria-live="polite">{progress ? `Deleting ${progress.done} of ${progress.total}…` : `${count} selected`}</span>
        <button type="button" disabled={!!progress} onClick={selection.clear} className="flex h-8 items-center gap-1.5 rounded-lg bg-white/10 px-3 text-xs font-bold hover:bg-white/20 disabled:opacity-50"><X className="h-3.5 w-3.5" /> Clear</button>
        <button type="button" disabled={!!progress} onClick={() => setConfirming(true)} className="flex h-8 items-center gap-1.5 rounded-lg bg-rose-600 px-3 text-xs font-bold hover:bg-rose-700 disabled:opacity-50"><Trash2 className="h-3.5 w-3.5" /> Delete</button>
      </div>
      <ConfirmDialog
        isOpen={confirming}
        onClose={() => setConfirming(false)}
        onConfirm={run}
        title={`Delete ${count} ${noun}?`}
        message={<><span className="block font-semibold text-slate-700">{ids.slice(0, 6).join(', ')}{ids.length > 6 ? ` and ${ids.length - 6} more` : ''}</span><span className="mt-1.5 block">{note?.(selection.selected)} This cannot be undone.</span></>}
        confirmLabel={`Delete ${count} ${noun}`}
      />
    </>,
    document.body,
  );
}
