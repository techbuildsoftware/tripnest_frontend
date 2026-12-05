import React, { useEffect, useState } from 'react';
import FileField from '../../components/ui/FileField';
import { useNavigate } from 'react-router-dom';
import { Edit, Mail, Phone, Plus, Search, Trash2, Users, ArrowLeft, LayoutGrid, List, User, MapPin } from 'lucide-react';
import toast from 'react-hot-toast';
import Modal from '../../components/ui/Drawer';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { apiClient } from '../../lib/api';
import useLocations from '../../hooks/useLocations';
import SearchableSelect from '../../components/ui/SearchableSelect';
import DateInput from '../../components/ui/DateInput';
import { formatDate } from '../../lib/date';
import PageLoader from '../../components/ui/PageLoader';

const blank = {
  name: '', email: '', phone: '', salesPerson: 'TripNest',
  status: 'Active', gstVatNumber: '', dateOfBirth: '', anniversaryDate: '',
  country: '', state: '', city: '', zip: '', address: '', companyLogo: null, familyMembers: [],
};

const emptyMember = {
  salutation: 'Mr.', firstName: '', lastName: '', email: '', code: '+91',
  phone: '', gender: 'Male', relation: '', nationality: 'Indian', passportNo: '',
};

export default function B2CMaster() {
  const navigate = useNavigate();
  const [items, setItems]         = useState([]);
  const [loading, setLoading]     = useState(true);
  const [search, setSearch]       = useState('');
  const [viewMode, setViewMode]   = useState(() => localStorage.getItem('b2c-view') || 'cards');
  const [form, setForm]           = useState(blank);
  const [editing, setEditing]     = useState(null);
  const [viewing, setViewing]     = useState(null);
  const [show, setShow]           = useState(false);
  const [showFamily, setShowFamily] = useState(false);
  const [member, setMember]       = useState(emptyMember);
  const [deleteId, setDeleteId]   = useState(null);
  const [logoFile, setLogoFile]   = useState(null);

  const { countries, states, cities } = useLocations(form.country, form.state);

  const load = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/b2c');
      setItems(res.data);
    } catch (err) {
      toast.error(err.message);
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const switchView = (mode) => {
    setViewMode(mode);
    localStorage.setItem('b2c-view', mode);
  };

  const set = (key, value) => setForm(v => ({ ...v, [key]: value }));

  const open = (record = null) => {
    setEditing(record);
    setForm(record ? { ...blank, ...record, familyMembers: record.familyMembers || [] } : blank);
    setLogoFile(null); setShow(true);
  };

  const close = () => { setEditing(null); setLogoFile(null); setShow(false); };

  const save = async () => {
    if (!form.name || !form.email) return toast.error('Client name and email are required.');
    try {
      let uploads = {};
      if (logoFile) {
        const files = new FormData();
        files.append('companyLogo', logoFile);
        uploads = Object.fromEntries((await apiClient.upload('/uploads?folder=b2c', files)).data.map((file) => [file.field, file]));
      }
      const payload = { ...form, ...uploads };
      const res = editing
        ? await apiClient.put(`/b2c/${editing.id}`, payload)
        : await apiClient.post('/b2c', payload);
      setItems(all =>
        editing ? all.map(x => (x.id === editing.id ? res.data : x)) : [res.data, ...all]
      );
      close();
      toast.success('B2C client saved.');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async () => {
    try {
      await apiClient.delete(`/b2c/${deleteId}`);
      setItems(all => all.filter(x => x.id !== deleteId));
      toast.success('Client deleted.');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const addFamily = () => {
    if (!member.firstName || !member.relation)
      return toast.error('Family member first name and relation are required.');
    set('familyMembers', [...form.familyMembers, { ...member, id: crypto.randomUUID() }]);
    setMember(emptyMember);
    setShowFamily(false);
  };

  const renderField = (label, field, type = 'text') => (
    <label key={field}>
      <span className="form-label text-[10px] mb-0.5">{label}</span>
      <input type={type} className="form-input text-xs py-1 h-7 px-2" value={form[field] || ''} onChange={e => set(field, e.target.value)} />
    </label>
  );
  // Keep master dates in ISO form while displaying the same DD-MM-YYYY format
  // used everywhere else in the CRM. Native date inputs ignore a display
  // format request and vary by browser/Windows locale.
  const renderDateField = (label, field) => (
    <label key={field}>
      <span className="form-label text-[10px] mb-0.5">{label}</span>
      <DateInput value={form[field] || ''} onChange={value => set(field, value)} className="form-input text-xs py-1 h-7 px-2" compact ariaLabel={`${label} in DD-MM-YYYY format`} />
    </label>
  );

  const filtered = items.filter(x =>
    `${x.name} ${x.email} ${x.phone}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-6 space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <button onClick={() => navigate("/app/masters")} className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:bg-[#173567] hover:text-white" title="Back">
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div className="mr-auto">
          <h1 className="page-title leading-tight">B2C Customers</h1>
          <p className="text-[11px] text-slate-500">Direct customers and their travel profiles</p>
        </div>
        <div className="flex rounded-lg border border-slate-200 bg-white p-0.5 shadow-sm">
          <button onClick={() => switchView('rows')} title="Table" className={`rounded-md p-1.5 ${viewMode === 'rows' ? 'bg-[#173567] text-white' : 'text-slate-400'}`}><List className="w-3.5 h-3.5" /></button>
          <button onClick={() => switchView('cards')} title="Cards" className={`rounded-md p-1.5 ${viewMode === 'cards' ? 'bg-[#173567] text-white' : 'text-slate-400'}`}><LayoutGrid className="w-3.5 h-3.5" /></button>
        </div>
        <button onClick={() => open()} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#173567] to-[#0e8a85] px-4 text-xs font-semibold text-white shadow-sm hover:opacity-95">
          <Plus className="w-3.5 h-3.5" /> Add B2C Client
        </button>
      </div>

      <div className="grid grid-cols-3 divide-x divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {[
          ['Clients', loading ? '…' : items.length, 'text-[#13234f]'],
          ['Active', items.filter(x => x.status === 'Active').length, 'text-[#0e8a85]'],
          ['Matching', filtered.length, 'text-[#13234f]'],
        ].map(([l, v, c]) => (
          <div key={l} className="px-4 py-2.5"><div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">{l}</div><div className={`text-lg font-bold leading-tight ${c}`}>{v}</div></div>
        ))}
      </div>

      <div className="relative rounded-xl border border-slate-200 bg-white p-2 shadow-sm">
        <Search className="absolute left-5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
        <input className="h-8 w-full rounded-md border border-slate-200 bg-[#f7f9fc] pl-8 pr-3 text-xs focus:border-[#0e8a85] focus:outline-none focus:ring-1 focus:ring-[#0e8a85]" placeholder="Search name, email, phone…" value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      {/* Table / Cards */}
      {loading ? (
        <div className="card"><PageLoader label="Loading B2C clients…" /></div>
      ) : filtered.length > 0 ? (
        <>
          {viewMode === 'cards' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {filtered.map(x => {
                const active = x.status === 'Active';
                return (
                  <div key={x.id} onClick={() => setViewing(x)} className="relative cursor-pointer overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:border-[#0e8a85]/50 hover:shadow-md">
                    <span className={`absolute inset-y-0 left-0 w-1 ${active ? 'bg-[#0e8a85]' : 'bg-red-400'}`} />
                    <div className="flex items-center gap-3 py-3 pl-4 pr-2.5">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#173567] to-[#0e8a85] text-sm font-bold text-white">{x.name?.charAt(0)?.toUpperCase() || 'C'}</div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[13px] font-bold text-[#13234f]">{x.name}</div>
                        <div className="truncate text-[11px] text-slate-500">{[x.city, x.state, x.country].filter(Boolean).join(', ') || 'Location not set'}</div>
                      </div>
                      <button onClick={(e) => { e.stopPropagation(); setDeleteId(x.id); }} className="rounded p-1 text-slate-300 hover:bg-red-50 hover:text-red-600" title="Delete"><Trash2 className="h-3.5 w-3.5" /></button>
                    </div>
                    <div className="space-y-1 border-t border-slate-100 bg-[#f7f9fc] px-4 py-2 text-[11px] text-slate-600">
                      <div className="flex items-center gap-1.5"><Mail className="h-3 w-3 shrink-0 text-slate-400" /><span className="truncate">{x.email || '—'}</span></div>
                      <div className="flex items-center gap-1.5"><Phone className="h-3 w-3 shrink-0 text-slate-400" /><span className="truncate">{x.phone || '—'}</span></div>
                    </div>
                    <div className="flex items-center justify-between gap-2 px-4 py-1.5 text-[10px] text-slate-500">
                      <span className="truncate"><b className="font-semibold text-slate-600">Sales:</b> {x.salesPerson || '—'}</span>
                      <span className={`shrink-0 font-bold ${active ? 'text-[#0e8a85]' : 'text-red-500'}`}>{x.status}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {viewMode === 'rows' && (
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
              <table className="w-full min-w-[820px] border-collapse text-left">
                <thead>
                  <tr className="bg-[#eef3f9] text-[10px] font-bold uppercase tracking-wider text-[#475b7a]">
                    <th className="px-4 py-2.5">Client</th><th className="px-3 py-2.5">Contact</th><th className="px-3 py-2.5">Location</th><th className="px-3 py-2.5">Sales person</th><th className="px-3 py-2.5">Status</th><th className="px-3 py-2.5">Created</th><th className="px-3 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((x, i) => {
                    const active = x.status === 'Active';
                    return (
                      <tr key={x.id} onClick={() => setViewing(x)} className={`hv-row cursor-pointer border-t border-slate-100 hover:bg-[#e9f6f5] ${i % 2 ? 'bg-[#f9fbfd]' : 'bg-white'}`}>
                        <td className="relative px-4 py-2">
                          <span className={`absolute inset-y-0 left-0 w-1 ${active ? 'bg-[#0e8a85]' : 'bg-red-400'}`} />
                          <div className="flex items-center gap-2.5">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#173567] to-[#0e8a85] text-xs font-bold text-white">{x.name?.charAt(0)?.toUpperCase() || 'C'}</div>
                            <div className="min-w-0">
                              <div className="truncate text-xs font-bold text-[#13234f]">{x.name}</div>
                              {x.familyMembers?.length > 0 && <div className="text-[10px] text-slate-400">{x.familyMembers.length} family member{x.familyMembers.length > 1 ? 's' : ''}</div>}
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-2"><div className="max-w-[200px] truncate text-xs text-slate-700">{x.email || '—'}</div><div className="text-[10px] text-slate-500">{x.phone || '—'}</div></td>
                        <td className="px-3 py-2 text-xs text-slate-600">{[x.city, x.state, x.country].filter(Boolean).join(', ') || '—'}</td>
                        <td className="px-3 py-2 text-xs text-slate-600">{x.salesPerson || '—'}</td>
                        <td className="px-3 py-2"><span className={x.status === 'Active' ? 'badge badge-green' : 'badge badge-red'}>{x.status}</span></td>
                        <td className="px-3 py-2 text-xs text-slate-400">{formatDate(x.createdAt)}</td>
                        <td className="px-3 py-2">
                          <div className="flex items-center justify-end gap-1">
                            <button onClick={(e) => { e.stopPropagation(); open(x); }} className="rounded-md p-1.5 text-slate-400 hover:bg-[#eef3f9] hover:text-[#173567]" title="Edit"><Edit className="h-3.5 w-3.5" /></button>
                            <button onClick={(e) => { e.stopPropagation(); setDeleteId(x.id); }} className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600" title="Delete"><Trash2 className="h-3.5 w-3.5" /></button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      ) : (
        <div className="card py-16 text-center">
          <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center mx-auto mb-3">
            <Users className="w-6 h-6 text-slate-300" />
          </div>
          <p className="text-sm font-medium text-slate-500">
            {search ? `No clients match "${search}"` : 'No B2C clients yet'}
          </p>
          {!search && (
            <button onClick={() => open()} className="btn-primary mt-4 mx-auto">
              <Plus className="w-3.5 h-3.5 mr-1" /> Add first client
            </button>
          )}
        </div>
      )}

      {/* Add / Edit Modal */}
      <Modal
        isOpen={show}
        onClose={close}
        title={editing ? 'Edit B2C Customer' : 'Add B2C Customer'}
        size="lg"
        footer={
          <>
            <button className="btn-secondary py-1 text-sm" onClick={close}>Cancel</button>
            <button className="btn-primary py-1 text-sm flex-shrink-0" onClick={save}>Save Client</button>
          </>
        }
      >
        <div className="bg-slate-50 -mx-5 -my-4 p-3.5 space-y-2.5">
          {/* Client Info */}
          <div className="bg-white rounded-xl border border-slate-300 px-3.5 py-3 shadow-sm relative overflow-hidden">
            <h3 className="text-[10.5px] font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5 mb-2.5 border-b border-slate-100 pb-2">
              <User className="w-3.5 h-3.5 text-blue-500" /> Client Information
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-x-3 gap-y-2">
              {renderField('Name *', 'name')}
              {renderField('Email *', 'email', 'email')}
              {renderField('Mobile Number', 'phone')}
              {renderField('Sales Person', 'salesPerson')}
              {renderField('GST / VAT Number', 'gstVatNumber')}
              <label>
                <span className="form-label text-[10px] mb-0.5">Quotation Logo</span>
                <FileField accept="image/*" existing={form.companyLogo?.url ? { url: form.companyLogo.url, name: "Current logo" } : null} onChange={e => setLogoFile(e.target.files?.[0] || null)} />
              </label>
              <label>
                <span className="form-label text-[10px] mb-0.5">Status</span>
                <SearchableSelect compact value={form.status} onChange={value => set('status', value)} options={['Active', 'Inactive']} />
              </label>
              {renderDateField('Date of Birth', 'dateOfBirth')}
              {renderDateField('Anniversary Date', 'anniversaryDate')}
            </div>
          </div>

          {/* Location */}
          <div className="bg-white rounded-xl border border-slate-300 px-3.5 py-3 shadow-sm relative overflow-hidden">
            <h3 className="text-[10.5px] font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5 mb-2.5 border-b border-slate-100 pb-2">
              <MapPin className="w-3.5 h-3.5 text-emerald-500" /> Location
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-x-3 gap-y-2">
              <label>
                <span className="form-label text-[10px] mb-0.5">Country</span>
                <SearchableSelect compact value={form.country} onChange={value => { set('country', value); set('state', ''); set('city', ''); }} options={countries.map(c => c.name)} placeholder="Select country" />
              </label>
              <label>
                <span className="form-label text-[10px] mb-0.5">State</span>
                <SearchableSelect compact value={form.state} onChange={value => { set('state', value); set('city', ''); }} options={states} placeholder="Select state" isDisabled={!form.country} />
              </label>
              <label>
                <span className="form-label text-[10px] mb-0.5">City</span>
                <SearchableSelect compact value={form.city} onChange={value => set('city', value)} options={cities} placeholder="Select city" isDisabled={!form.state} />
              </label>
              {renderField('Zip / Postal Code', 'zip')}
              <label className="col-span-1 sm:col-span-2 md:col-span-4">
                <span className="form-label text-[10px] mb-0.5">Address</span>
                <textarea className="form-input min-h-[30px] text-xs py-1" rows="1" value={form.address} onChange={e => set('address', e.target.value)} />
              </label>
            </div>
          </div>

          {/* Family Members */}
          <div className="bg-white rounded-xl border border-slate-300 px-3.5 py-3 shadow-sm relative overflow-hidden">
            <div className="flex items-center justify-between mb-2.5 border-b border-slate-100 pb-2">
              <h3 className="text-[10.5px] font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-orange-500" /> Family Members
                {form.familyMembers.length > 0 && (
                  <span className="ml-1 px-1.5 py-0.5 rounded-md bg-blue-50 text-blue-600 text-[9px] font-bold leading-none">{form.familyMembers.length}</span>
                )}
              </h3>
              <button onClick={() => setShowFamily(true)} className="btn-secondary text-[10px] py-0.5 px-2 font-medium h-5">
                <Plus className="w-2.5 h-2.5 mr-1" /> Add Member
              </button>
            </div>
            {form.familyMembers.length > 0 ? (
              <div className="border border-slate-200 rounded-lg overflow-hidden bg-white divide-y divide-slate-100">
                {form.familyMembers.map(m => (
                  <div key={m.id} className="flex items-center justify-between px-3 py-2 text-[11px] hover:bg-slate-50 transition-colors">
                    <div>
                      <span className="font-medium text-slate-800">{m.salutation} {m.firstName} {m.lastName}</span>
                      <span className="text-slate-400 ml-1">· {m.relation}</span>
                      {m.nationality && <span className="text-slate-400 ml-1">· {m.nationality}</span>}
                    </div>
                    <button onClick={() => set('familyMembers', form.familyMembers.filter(x => x.id !== m.id))} className="text-red-500 hover:text-red-700 hover:bg-red-50 p-1 rounded transition-colors" title="Remove">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="px-2 py-3 text-[11px] text-slate-400 text-center bg-slate-50/50 rounded-lg border border-dashed border-slate-200">
                No family members added yet. Click "Add Member" to include family.
              </div>
            )}
          </div>
        </div>
      </Modal>

      {/* View Modal */}
      <Modal
        isOpen={!!viewing}
        onClose={() => setViewing(null)}
        title={viewing?.name || 'Client Details'}
        size="md"
        footer={
          <>
            <button onClick={() => setViewing(null)} className="btn-secondary py-1 text-sm">Close</button>
            <button onClick={() => { const x = viewing; setViewing(null); open(x); }} className="btn-primary py-1 text-sm">
              <Edit className="w-4 h-4 mr-1" /> Edit Client
            </button>
          </>
        }
      >
        {viewing && (
          <div className="text-[11px] bg-white divide-y divide-slate-100 -mx-5 -my-4">
            {/* Header Block */}
            <div className="flex items-center gap-3 bg-slate-50/80 px-4 py-3">
              <div className="w-10 h-10 rounded-lg overflow-hidden bg-primary-100 flex items-center justify-center text-primary-700 text-lg font-bold flex-shrink-0 shadow-sm border border-primary-200">
                {viewing.name?.charAt(0)?.toUpperCase() || 'C'}
              </div>
              <div>
                <div className="text-sm font-bold text-slate-900 leading-tight break-words">{viewing.name}</div>
                <div className="text-[10px] text-slate-500 mt-0.5 leading-tight">{[viewing.city, viewing.state, viewing.country].filter(Boolean).join(', ') || 'No location set'}</div>
                <div className="mt-1.5 flex items-center gap-2">
                  <span className={viewing.status === 'Active' ? 'badge badge-green' : 'badge badge-red'}>{viewing.status}</span>
                  {viewing.salesPerson && <span className="badge badge-purple py-0 px-1.5 text-[9px]">Sales: {viewing.salesPerson}</span>}
                </div>
              </div>
            </div>

            {/* Core Details */}
            <div className="px-4 py-3">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-3">
                <div><div className="text-[9px] text-slate-400 uppercase tracking-wider mb-0.5">Email</div><div className="font-medium text-slate-800 break-words">{viewing.email || '—'}</div></div>
                <div><div className="text-[9px] text-slate-400 uppercase tracking-wider mb-0.5">Mobile</div><div className="font-medium text-slate-800">{viewing.phone || '—'}</div></div>
                <div className="md:col-span-2"><div className="text-[9px] text-slate-400 uppercase tracking-wider mb-0.5">Address</div><div className="font-medium text-slate-800 break-words">{viewing.address || '—'} {viewing.zip ? `- ${viewing.zip}` : ''}</div></div>
                
                <div><div className="text-[9px] text-slate-400 uppercase tracking-wider mb-0.5">Date of Birth</div><div className="font-medium text-slate-800">{viewing.dateOfBirth ? formatDate(viewing.dateOfBirth) : '—'}</div></div>
                <div><div className="text-[9px] text-slate-400 uppercase tracking-wider mb-0.5">Anniversary</div><div className="font-medium text-slate-800">{viewing.anniversaryDate ? formatDate(viewing.anniversaryDate) : '—'}</div></div>
                <div><div className="text-[9px] text-slate-400 uppercase tracking-wider mb-0.5">GST / VAT No.</div><div className="font-medium text-slate-800">{viewing.gstVatNumber || '—'}</div></div>
              </div>
            </div>

            {/* Family Members */}
            {viewing.familyMembers && viewing.familyMembers.length > 0 && (
              <div className="px-4 py-3 bg-slate-50/50">
                <div className="text-[9px] text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-orange-500" /> Family Members ({viewing.familyMembers.length})
                </div>
                <div className="border border-slate-200 rounded-lg overflow-hidden bg-white divide-y divide-slate-100">
                  {viewing.familyMembers.map(m => (
                    <div key={m.id} className="px-3 py-1.5 text-[11px] grid grid-cols-2 md:grid-cols-4 gap-2">
                      <div className="font-medium text-slate-800 break-words">{m.salutation} {m.firstName} {m.lastName}</div>
                      <div className="text-slate-600">{m.relation}</div>
                      <div className="text-slate-600 break-words">{m.email || m.phone || '—'}</div>
                      <div className="text-slate-600">{m.nationality || '—'}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Metadata */}
            <div className="px-4 py-3 bg-slate-50/50 border-t border-slate-100">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-[9px] text-slate-400 uppercase tracking-wider mb-0.5">Record Created</div>
                  <div className="text-xs font-medium text-slate-700">{formatDate(viewing.createdAt)}</div>
                </div>
                <div>
                  <div className="text-[9px] text-slate-400 uppercase tracking-wider mb-0.5">Record ID</div>
                  <div className="text-xs font-mono text-slate-500">{viewing.id}</div>
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Add Family Member Modal */}
      <Modal
        isOpen={showFamily}
        onClose={() => setShowFamily(false)}
        title="Add Family Member"
        footer={
          <>
            <button className="btn-secondary" onClick={() => setShowFamily(false)}>Cancel</button>
            <button className="btn-primary text-xs h-8 px-3 flex-shrink-0" onClick={addFamily}>Add Member</button>
          </>
        }
      >
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-3 gap-y-2">
          {[
            ['Salutation', 'salutation'], ['First Name', 'firstName'], ['Last Name', 'lastName'],
            ['Email', 'email'], ['Phone', 'phone'], ['Relation', 'relation'],
            ['Nationality', 'nationality'], ['Passport No.', 'passportNo'],
          ].map(([label, key]) => (
            <label key={key}>
              <span className="form-label text-[10px] mb-0.5">{label}</span>
              <input className="form-input text-xs py-1 h-7 px-2" value={member[key]} onChange={e => setMember(v => ({ ...v, [key]: e.target.value }))} />
            </label>
          ))}
        </div>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Delete B2C Client"
        message="Are you sure you want to delete this client? This action cannot be undone."
      />
    </div>
  );
}
