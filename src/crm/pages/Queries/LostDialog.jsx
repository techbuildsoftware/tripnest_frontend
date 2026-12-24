import React, { useState } from 'react';
import Modal from '../../components/ui/Modal';

export default function LostDialog({ reasons, onClose, onSave }) {
  const [lostReason, setReason] = useState('');
  const [lostRemarks, setRemarks] = useState('');
  return (
    <Modal isOpen onClose={onClose} title="Mark enquiry as lost" size="sm"
      footer={<><button type="button" className="btn-secondary" onClick={onClose}>Cancel</button><button type="button" className="btn-primary" disabled={!lostReason} onClick={() => onSave({ lostReason, lostRemarks })}>Save</button></>}>
      <label className="mb-3 block text-xs font-bold text-slate-600">Reason
        <select className="form-select mt-1 w-full" value={lostReason} onChange={(e) => setReason(e.target.value)}>
          <option value="">Choose a reason</option>
          {reasons.map((value) => <option key={value}>{value}</option>)}
        </select>
      </label>
      <label className="block text-xs font-bold text-slate-600">Remarks
        <textarea className="form-input mt-1 w-full" rows={3} value={lostRemarks} onChange={(e) => setRemarks(e.target.value)} />
      </label>
    </Modal>
  );
}
