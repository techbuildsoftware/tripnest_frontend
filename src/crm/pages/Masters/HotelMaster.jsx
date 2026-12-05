import React, { useState } from 'react';
import FileField from '../../components/ui/FileField';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Edit, Eye, Hotel, Mail, MoreVertical, Phone, Plus, ReceiptText, Search, Trash2, LayoutGrid, List } from 'lucide-react';
import toast from 'react-hot-toast';
import { useApp } from '../../context/AppContext';
import Modal from '../../components/ui/Drawer';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import StatusBadge from '../../components/ui/StatusBadge';
import SearchableSelect from '../../components/ui/SearchableSelect';
import RichTextEditor from '../../components/ui/RichTextEditor';
import useLocations from '../../hooks/useLocations';
import useSalesMaster from '../../hooks/useSalesMaster';
import useOperationsMaster from '../../hooks/useOperationsMaster';
import { apiClient } from '../../lib/api';
import { todayIsoInTimeZone } from '../../lib/date';

const weekDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const blank = {
  name: '', country: 'Thailand', state: '', city: '', destination: '', location: '',
  contactPerson: '', phone: '', mobile: '', email: '', status: 'Active',
  childAgeAbove: 1, infantAgeBelow: 1, groupRoomLimit: '', totalRooms: 0, category: '',
  roomTypes: [], mealPlans: [], weekends: [], amenities: [],
  address: '', importantNotes: '', details: '', supplierOwn: false, supplierBankDetails: { accountName: '', accountNumber: '', bankName: '', branch: '', ifscCode: '', swiftCode: '' }, contacts: [],
};

// ─── Hotel Card ────────────────────────────────────────────────────────────────
function HotelAvatar({ hotel, size = 'w-9 h-9' }) {
  return (
    <div className={`${size} flex-shrink-0 overflow-hidden rounded-lg bg-gradient-to-br from-[#173567] to-[#0e8a85] text-white flex items-center justify-center text-xs font-bold`}>
      {hotel.hotelImage?.url
        ? <img src={hotel.hotelImage.url} alt={hotel.name} className="h-full w-full object-cover" />
        : (hotel.name?.charAt(0).toUpperCase() || 'H')}
    </div>
  );
}

function HotelRowMenu({ hotel, openMenuId, setOpenMenuId, onView, onEdit, onDelete, onRates }) {
  return (
    <div className={`relative ${openMenuId === hotel.id ? 'z-50' : ''}`}>
      <button type="button" onClick={(e) => { e.stopPropagation(); setOpenMenuId(openMenuId === hotel.id ? null : hotel.id); }}
        className="p-1 text-slate-400 hover:text-[#173567] hover:bg-[#eef3f9] rounded transition-colors">
        <MoreVertical className="w-3.5 h-3.5" />
      </button>
      {openMenuId === hotel.id && (
        <div onMouseDown={(e) => e.stopPropagation()} className="absolute right-0 top-full mt-1 w-36 bg-white rounded-xl shadow-dropdown border border-slate-200 py-1 z-50 fade-in text-left">
          <button type="button" onClick={(e) => { e.stopPropagation(); onView(hotel); setOpenMenuId(null); }} className="menu-action w-full"><Eye className="w-3.5 h-3.5" /> View</button>
          <button type="button" onClick={(e) => { e.stopPropagation(); onEdit(hotel); setOpenMenuId(null); }} className="menu-action w-full"><Edit className="w-3.5 h-3.5" /> Edit</button>
          <button type="button" onClick={(e) => { e.stopPropagation(); onRates(hotel); setOpenMenuId(null); }} className="menu-action w-full"><ReceiptText className="w-3.5 h-3.5" /> Manage rates</button>
          <button type="button" onClick={(e) => { e.stopPropagation(); onDelete(hotel.id); setOpenMenuId(null); }} className="menu-action text-red-600 hover:bg-red-50 w-full"><Trash2 className="w-3.5 h-3.5" /> Delete</button>
        </div>
      )}
    </div>
  );
}

function HotelCard({ hotel, expiredRate, openMenuId, setOpenMenuId, onView, onEdit, onDelete, onRates }) {
  const amenities = Array.isArray(hotel.amenities) ? hotel.amenities : [];
  const active = String(hotel.status || '').toLowerCase() === 'active';
  return (
    <div onClick={() => onView(hotel)} className="group relative cursor-pointer overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:border-[#0e8a85]/50 hover:shadow-md">
      <span className={`absolute inset-y-0 left-0 w-1 ${active ? 'bg-[#0e8a85]' : 'bg-slate-300'}`} />
      <div className="flex items-start gap-3 py-3 pl-4 pr-3">
        <HotelAvatar hotel={hotel} size="w-11 h-11" />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <div className="truncate text-[13px] font-bold text-[#13234f]">{hotel.name}</div>
            {expiredRate && <span className="rounded bg-red-50 px-1.5 py-px text-[9px] font-bold text-red-600">RATE EXPIRED</span>}
          </div>
          <div className="truncate text-[11px] text-slate-500">{[hotel.location, hotel.destination, hotel.country].filter(Boolean).join(' · ') || 'Location not set'}</div>
        </div>
        <HotelRowMenu {...{ hotel, openMenuId, setOpenMenuId, onView, onEdit, onDelete, onRates }} />
      </div>
      <div className="grid grid-cols-3 divide-x divide-slate-100 border-y border-slate-100 bg-[#f7f9fc] text-center">
        <div className="py-1.5"><div className="text-[9px] font-semibold uppercase tracking-wide text-slate-400">Category</div><div className="truncate px-1 text-[11px] font-bold text-slate-700">{hotel.category || '—'}</div></div>
        <div className="py-1.5"><div className="text-[9px] font-semibold uppercase tracking-wide text-slate-400">Room types</div><div className="text-[11px] font-bold text-slate-700">{hotel.roomTypes?.length || 0}</div></div>
        <div className="py-1.5"><div className="text-[9px] font-semibold uppercase tracking-wide text-slate-400">Status</div><div className={`text-[11px] font-bold ${active ? 'text-[#0e8a85]' : 'text-slate-400'}`}>{hotel.status || '—'}</div></div>
      </div>
      <div className="flex items-center justify-between gap-2 px-4 py-2">
        <div className="min-w-0 space-y-0.5 text-[11px] text-slate-500">
          <div className="flex items-center gap-1.5 truncate"><Mail className="h-3 w-3 shrink-0 text-slate-400" /><span className="truncate">{hotel.email || 'No email'}</span></div>
          <div className="flex items-center gap-1.5 truncate"><Phone className="h-3 w-3 shrink-0 text-slate-400" /><span className="truncate">{hotel.phone || hotel.mobile || 'No phone'}</span></div>
        </div>
        <button type="button" onClick={(e) => { e.stopPropagation(); onRates(hotel); }} className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#0e8a85]/40 bg-[#e9f6f5] px-2.5 py-1 text-[11px] font-semibold text-[#0e6f6b] hover:bg-[#d6efed]">
          <ReceiptText className="h-3 w-3" /> Rates
        </button>
      </div>
      {amenities.length > 0 && (
        <div className="flex flex-wrap gap-1 px-4 pb-2.5">
          {amenities.slice(0, 3).map(a => <span key={a} className="rounded bg-slate-100 px-1.5 py-px text-[10px] text-slate-600">{a}</span>)}
          {amenities.length > 3 && <span className="rounded bg-slate-100 px-1.5 py-px text-[10px] text-slate-500">+{amenities.length - 3}</span>}
        </div>
      )}
    </div>
  );
}

// ─── Main Component ────────────────────────────────────────────────────────────
export default function HotelMaster() {
  const navigate = useNavigate();
  const { hotels, addHotel, updateHotel, deleteHotel } = useApp();

  const [search, setSearch] = useState('');
  const [destinationFilter, setDestinationFilter] = useState('');
  const [viewMode, setViewMode] = useState(() => localStorage.getItem('hotel-view') || 'cards');

  React.useEffect(() => { localStorage.setItem('hotel-view', viewMode); }, [viewMode]);
  const [editing, setEditing] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [openMenuId, setOpenMenuId] = useState(null);
  const [form, setForm] = useState(blank);
  const [attachments, setAttachments] = useState({ hotelImage: null, hotelContract: null });
  const [contact, setContact] = useState({ name: '', designation: '', email: '', phone: '' });
  const [expiredHotelIds, setExpiredHotelIds] = useState(new Set());
  const [expiredOnly, setExpiredOnly] = useState(false);

  const categories = useSalesMaster('hotel-categories');
  const roomTypes = useSalesMaster('room-types');
  const mealPlans = useSalesMaster('meal-plans');
  const amenities = useSalesMaster('amenities');
  const destinations = useOperationsMaster('destinations');
  const locations = useOperationsMaster('locations');
  const { countries, states, cities } = useLocations(form.country, form.state);
  const locationOptions = React.useMemo(
    () => locations.filter((location) => location.destination === form.destination),
    [locations, form.destination],
  );

  React.useEffect(() => {
    let active = true;
    apiClient.get('/hotel-rates').then((response) => {
      if (!active) return;
      const today = todayIsoInTimeZone();
      setExpiredHotelIds(new Set((response.data || []).filter((rate) => {
        const periods = rate.validityPeriods || [];
        return periods.length > 0 && periods.every((period) => period.toDate && period.toDate < today);
      }).map((rate) => rate.hotelId)));
    }).catch(() => active && setExpiredHotelIds(new Set()));
    return () => { active = false; };
  }, []);

  const set = (key, value) => setForm(cur => ({ ...cur, [key]: value }));
  const setSupplierBankDetail = (key, value) => setForm((current) => ({ ...current, supplierBankDetails: { ...blank.supplierBankDetails, ...(current.supplierBankDetails || {}), [key]: value } }));

  const open = (hotel = null) => {
    setEditing(hotel || {});
    setForm(hotel
      ? { ...blank, ...hotel, supplierBankDetails: { ...blank.supplierBankDetails, ...(hotel.supplierBankDetails || {}) }, roomTypes: hotel.roomTypes || [], mealPlans: hotel.mealPlans || [], weekends: hotel.weekends || [], amenities: hotel.amenities || [], contacts: hotel.contacts || [] }
      : blank
    );
    setAttachments({ hotelImage: null, hotelContract: null });
    setContact({ name: '', designation: '', email: '', phone: '' });
  };

  const close = () => setEditing(null);

  const save = async () => {
    if (!form.name.trim() || !form.destination) return toast.error('Hotel name and destination are required.');
    try {
      const files = new FormData();
      if (attachments.hotelImage) files.append('hotelImage', attachments.hotelImage);
      if (attachments.hotelContract) files.append('hotelContract', attachments.hotelContract);
      const uploaded = (attachments.hotelImage || attachments.hotelContract)
        ? Object.fromEntries((await apiClient.upload('/uploads?folder=hotels', files)).data.map(f => [f.field, f]))
        : {};
      const payload = { ...form, ...uploaded, stars: parseInt(form.category, 10) || 0 };
      if (editing?.id) await updateHotel(editing.id, payload);
      else await addHotel(payload);
      close();
      toast.success('Hotel saved.');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const addContact = () => {
    if (!contact.name || !contact.email) return toast.error('Contact name and email are required.');
    set('contacts', [...form.contacts, { ...contact, id: crypto.randomUUID() }]);
    setContact({ name: '', designation: '', email: '', phone: '' });
  };

  const filtered = hotels.filter(h =>
    `${h.name} ${h.destination} ${h.country} ${h.email}`.toLowerCase().includes(search.toLowerCase()) &&
    (!destinationFilter || h.destination === destinationFilter) &&
    (!expiredOnly || expiredHotelIds.has(h.id))
  );

  const renderField = (label, field, type = 'text') => (
    <label>
      <span className="form-label text-[10px] uppercase tracking-wider text-slate-500 mb-0.5 block">{label}</span>
      <input type={type} value={form[field] || ''} onChange={e => set(field, type === 'number' ? Number(e.target.value) : e.target.value)} className="form-input-compact" />
    </label>
  );

  return (
    <div className="p-6 space-y-5">
      {/* Top bar */}
      <div className="flex flex-wrap items-center gap-3">
        <button onClick={() => navigate("/app/masters")} className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:border-[#173567] hover:bg-[#173567] hover:text-white" title="Back">
          <ArrowLeft className="h-4 w-4" />
        </button>
        <div className="mr-auto">
          <h1 className="page-title leading-tight">Hotel Master</h1>
          <p className="text-[11px] text-slate-500">Hotel database, rates & configuration</p>
        </div>
        <div className="flex rounded-lg border border-slate-200 bg-white p-0.5 shadow-sm">
          <button onClick={() => setViewMode('rows')} title="Table" className={`rounded-md p-1.5 ${viewMode === 'rows' ? 'bg-[#173567] text-white' : 'text-slate-400 hover:text-slate-600'}`}><List className="h-3.5 w-3.5" /></button>
          <button onClick={() => setViewMode('cards')} title="Cards" className={`rounded-md p-1.5 ${viewMode === 'cards' ? 'bg-[#173567] text-white' : 'text-slate-400 hover:text-slate-600'}`}><LayoutGrid className="h-3.5 w-3.5" /></button>
        </div>
        <button type="button" onClick={() => open()} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#173567] to-[#0e8a85] px-4 text-xs font-semibold text-white shadow-sm hover:opacity-95">
          <Plus className="h-3.5 w-3.5" /> Add Hotel
        </button>
      </div>

      {/* Summary strip */}
      <div className="grid grid-cols-2 divide-x divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm sm:grid-cols-4">
        {[
          ['Total hotels', hotels.length, 'text-[#13234f]'],
          ['Active', hotels.filter(h => String(h.status).toLowerCase() === 'active').length, 'text-[#0e8a85]'],
          ['Destinations', destinations.length, 'text-[#13234f]'],
          ['Rate expired', expiredHotelIds.size, expiredHotelIds.size ? 'text-red-600' : 'text-slate-400'],
        ].map(([l, v, c]) => (
          <div key={l} className="px-4 py-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">{l}</div>
            <div className={`text-lg font-bold leading-tight ${c}`}>{v}</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-2 shadow-sm">
        <div className="relative min-w-[200px] flex-1">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input className="h-8 w-full rounded-md border border-slate-200 bg-[#f7f9fc] pl-8 pr-3 text-xs focus:border-[#0e8a85] focus:outline-none focus:ring-1 focus:ring-[#0e8a85]" placeholder="Search name, destination, email…" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div className="w-48"><SearchableSelect compact value={destinationFilter} onChange={setDestinationFilter} options={destinations} placeholder="All destinations" /></div>
        <button type="button" onClick={() => setExpiredOnly(v => !v)} className={`h-8 rounded-md px-3 text-xs font-semibold ${expiredOnly ? 'bg-red-600 text-white' : 'border border-red-200 bg-red-50 text-red-600 hover:bg-red-100'}`}>
          Expired rates
        </button>
        <span className="ml-auto pr-1 text-[11px] text-slate-400">{filtered.length} shown</span>
      </div>

      {/* Content */}
      {filtered.length > 0 ? (
        <>
          {viewMode === 'cards' && (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 2xl:grid-cols-3">
              {filtered.map(hotel => (
                <HotelCard key={hotel.id} hotel={hotel} expiredRate={expiredHotelIds.has(hotel.id)} openMenuId={openMenuId} setOpenMenuId={setOpenMenuId}
                  onView={setViewing} onEdit={open} onDelete={setDeleting}
                  onRates={(h) => navigate(`/app/masters/hotels/${encodeURIComponent(h.id)}/rates`)} />
              ))}
            </div>
          )}

          {viewMode === 'rows' && (
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
              <table className="w-full min-w-[900px] border-collapse text-left">
                <thead>
                  <tr className="bg-[#eef3f9] text-[10px] font-bold uppercase tracking-wider text-[#475b7a]">
                    <th className="px-4 py-2.5">Hotel</th>
                    <th className="px-3 py-2.5">Destination</th>
                    <th className="px-3 py-2.5">Category</th>
                    <th className="px-3 py-2.5 text-center">Rooms</th>
                    <th className="px-3 py-2.5">Contact</th>
                    <th className="px-3 py-2.5">Status</th>
                    <th className="px-3 py-2.5 text-right">Rates</th>
                    <th className="w-8 px-2 py-2.5" />
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((hotel, i) => {
                    const active = String(hotel.status || '').toLowerCase() === 'active';
                    return (
                      <tr key={hotel.id} onClick={() => setViewing(hotel)} className={`hv-row group cursor-pointer border-t border-slate-100 transition-colors hover:bg-[#e9f6f5] ${i % 2 ? 'bg-[#f9fbfd]' : 'bg-white'}`}>
                        <td className="relative px-4 py-2">
                          <span className={`absolute inset-y-0 left-0 w-1 ${active ? 'bg-[#0e8a85]' : 'bg-slate-300'}`} />
                          <div className="flex items-center gap-2.5">
                            <HotelAvatar hotel={hotel} />
                            <div className="min-w-0">
                              <div className="truncate text-xs font-bold text-[#13234f]">{hotel.name}{expiredHotelIds.has(hotel.id) && <span className="ml-2 rounded bg-red-50 px-1.5 py-px text-[9px] font-bold text-red-600">EXPIRED</span>}</div>
                              <div className="truncate text-[10px] text-slate-500">{hotel.location || '—'}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-2 text-xs text-slate-700">{[hotel.destination, hotel.country].filter(Boolean).join(', ') || '—'}</td>
                        <td className="px-3 py-2 text-xs font-medium text-slate-700">{hotel.category || '—'}</td>
                        <td className="px-3 py-2 text-center text-xs font-semibold text-slate-700">{hotel.roomTypes?.length || 0}</td>
                        <td className="px-3 py-2">
                          <div className="max-w-[190px] truncate text-xs text-slate-600">{hotel.email || '—'}</div>
                          <div className="text-[10px] text-slate-500">{hotel.phone || hotel.mobile || '—'}</div>
                        </td>
                        <td className="px-3 py-2"><StatusBadge status={hotel.status} size="xs" /></td>
                        <td className="px-3 py-2 text-right">
                          <button type="button" onClick={(e) => { e.stopPropagation(); navigate(`/app/masters/hotels/${encodeURIComponent(hotel.id)}/rates`); }} className="inline-flex items-center gap-1 rounded-md border border-[#0e8a85]/40 bg-[#e9f6f5] px-2 py-1 text-[11px] font-semibold text-[#0e6f6b] hover:bg-[#d6efed]">
                            <ReceiptText className="h-3 w-3" /> Rates
                          </button>
                        </td>
                        <td className="px-2 py-2">
                          <HotelRowMenu hotel={hotel} openMenuId={openMenuId} setOpenMenuId={setOpenMenuId} onView={setViewing} onEdit={open} onDelete={setDeleting}
                            onRates={(h) => navigate(`/app/masters/hotels/${encodeURIComponent(h.id)}/rates`)} />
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
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-14 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-[#eef3f9]"><Hotel className="h-6 w-6 text-[#475b7a]" /></div>
          <p className="text-sm font-medium text-slate-500">{search || destinationFilter ? 'No hotels match the selected filters.' : 'No hotels registered yet.'}</p>
          {!search && !destinationFilter && (
            <button type="button" onClick={() => open()} className="btn-primary mx-auto mt-4"><Plus className="mr-1 h-3.5 w-3.5" /> Add first hotel</button>
          )}
        </div>
      )}

      {/* Add / Edit Modal */}
      <Modal
        isOpen={!!editing}
        onClose={close}
        title={editing?.id ? 'Edit Hotel' : 'Add Hotel'}
        size="2xl"
        footer={
          <>
            <button onClick={close} className="btn-secondary py-1 text-sm">Cancel</button>
            <button onClick={save} className="btn-primary py-1 text-sm">Save Hotel</button>
          </>
        }
      >
        <div className="bg-white divide-y divide-slate-100 -mx-5 -my-4">

          {/* Hotel Details - Combined Basic & Location & Contact */}
          <div className="bg-slate-50/50 px-4 py-3">
            <h3 className="text-[10px] font-semibold text-slate-600 uppercase tracking-wider mb-3">Hotel Details</h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <div className="md:col-span-2">
                {renderField('Hotel Name *', 'name')}
              </div>
              <label>
                <span className="form-label text-[10px] uppercase tracking-wider text-slate-500 mb-0.5 block">Category</span>
                <SearchableSelect compact value={form.category} onChange={v => set('category', v)} options={categories} />
              </label>
              <label>
                <span className="form-label text-[10px] uppercase tracking-wider text-slate-500 mb-0.5 block">Status</span>
                <SearchableSelect compact value={form.status} onChange={v => set('status', v)} options={['Active', 'Inactive']} />
              </label>
              
              <label>
                <span className="form-label text-[10px] uppercase tracking-wider text-slate-500 mb-0.5 block">Country</span>
                <SearchableSelect compact value={form.country} onChange={v => { set('country', v); set('state', ''); set('city', ''); }} options={countries.map(x => x.name)} placeholder="Country" />
              </label>
              <label>
                <span className="form-label text-[10px] uppercase tracking-wider text-slate-500 mb-0.5 block">State</span>
                <SearchableSelect compact value={form.state} onChange={v => { set('state', v); set('city', ''); }} options={states} isDisabled={!form.country} placeholder="State" />
              </label>
              <label>
                <span className="form-label text-[10px] uppercase tracking-wider text-slate-500 mb-0.5 block">City</span>
                <SearchableSelect compact value={form.city} onChange={v => set('city', v)} options={cities} isDisabled={!form.state} placeholder="City" />
              </label>
              <label>
                <span className="form-label text-[10px] uppercase tracking-wider text-slate-500 mb-0.5 block">Destination *</span>
                <SearchableSelect compact value={form.destination} onChange={v => setForm(current => ({ ...current, destination: v, location: '' }))} options={destinations} placeholder="Destination" />
              </label>

              <label>
                <span className="form-label text-[10px] uppercase tracking-wider text-slate-500 mb-0.5 block">Location</span>
                <SearchableSelect compact value={form.location} onChange={v => set('location', v)} options={locationOptions} isDisabled={!form.destination} placeholder={form.destination ? `Select ${form.destination} location` : 'Select destination first'} />
              </label>
              <label className="md:col-span-3">
                <span className="form-label text-[10px] uppercase tracking-wider text-slate-500 mb-0.5 block">Address</span>
                <input className="form-input-compact" value={form.address} onChange={e => set('address', e.target.value)} placeholder="Full street address..." />
              </label>

              {renderField('Contact Person', 'contactPerson')}
              {renderField('Reservation Email', 'email', 'email')}
              {renderField('TEL No.', 'phone')}
              {renderField('Mobile No.', 'mobile')}
            </div>
          </div>

          {/* Features & Policies */}
          <div className="px-4 py-3">
            <h3 className="text-[10px] font-semibold text-slate-600 uppercase tracking-wider mb-3">Features & Policies</h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <label className="md:col-span-2">
                <span className="form-label text-[10px] uppercase tracking-wider text-slate-500 mb-0.5 block">Room Types</span>
                <SearchableSelect compact isMulti value={form.roomTypes} onChange={v => set('roomTypes', v)} options={roomTypes} placeholder="Rooms" />
              </label>
              <label className="md:col-span-2">
                <span className="form-label text-[10px] uppercase tracking-wider text-slate-500 mb-0.5 block">Amenities</span>
                <SearchableSelect compact isMulti value={form.amenities} onChange={v => set('amenities', v)} options={amenities} placeholder="Amenities" />
              </label>
              
              <label>
                <span className="form-label text-[10px] uppercase tracking-wider text-slate-500 mb-0.5 block">Meal Plans</span>
                <SearchableSelect compact isMulti value={form.mealPlans} onChange={v => set('mealPlans', v)} options={mealPlans} placeholder="Meals" />
              </label>
              <label>
                <span className="form-label text-[10px] uppercase tracking-wider text-slate-500 mb-0.5 block">Weekends</span>
                <SearchableSelect compact isMulti value={form.weekends} onChange={(values) => set('weekends', values.includes('All') ? weekDays : values)} options={['All', ...weekDays]} placeholder="Select weekends or All" />
              </label>
              {renderField('Total Rooms', 'totalRooms', 'number')}
              <label>
                <span className="form-label text-[10px] capitalize tracking-wider text-slate-500 mb-0.5 block">Group Limit</span>
                <SearchableSelect compact isCreatable value={form.groupRoomLimit} onChange={v => set('groupRoomLimit', v)} options={['0', ...Array.from({ length: 20 }, (_, index) => String(index + 1))]} placeholder="Select or type group limit" />
              </label>

              {renderField('Child Age Above', 'childAgeAbove', 'number')}
              {renderField('Infant Age Below', 'infantAgeBelow', 'number')}
              <div className="flex items-end pb-0.5 md:col-span-2">
                <label className="flex items-center justify-center gap-2 cursor-pointer hover:bg-slate-100 px-3 h-8 rounded-xl transition-colors w-full border border-slate-200 bg-white">
                  <input type="checkbox" checked={form.supplierOwn} onChange={e => set('supplierOwn', e.target.checked)} className="rounded text-blue-600 focus:ring-blue-500 w-3 h-3" />
                  <span className="text-slate-700 font-medium text-[11px]">Supplier Own</span>
                </label>
              </div>
            </div>
            {form.supplierOwn && (
              <div className="mt-3 rounded-xl border border-slate-200 bg-slate-100 p-3">
                <div className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-600">Supplier bank details</div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {[
                    ['accountName', 'Account Name'], ['accountNumber', 'Account Number'], ['bankName', 'Bank Name'], ['branch', 'Branch'],
                    ['ifscCode', 'IFSC Code'], ['swiftCode', 'Swift Code'],
                  ].map(([key, label]) => <label key={key}><span className="form-label text-[10px] uppercase tracking-wider text-slate-500 mb-0.5 block">{label}</span><input value={form.supplierBankDetails?.[key] || ''} onChange={(event) => setSupplierBankDetail(key, event.target.value)} className="form-input-compact" /></label>)}
                </div>
              </div>
            )}
          </div>

          {/* Side by side: Notes & Attachments + Contacts */}
          <div className="bg-slate-50/50 px-4 py-3">
             <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
               {/* Left: Notes & Attachments */}
               <div>
                 <h3 className="text-[10px] font-semibold text-slate-600 uppercase tracking-wider mb-3">Notes & Attachments</h3>
                 <div className="grid grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1">
                      <span className="form-label text-[10px] uppercase tracking-wider text-slate-500 block">Hotel Image</span>
                      <FileField accept="image/*" existing={(typeof form.hotelImage === 'string' ? form.hotelImage : form.hotelImage?.url) ? { url: typeof form.hotelImage === 'string' ? form.hotelImage : form.hotelImage.url, name: 'Current image' } : null} onChange={e => setAttachments(v => ({ ...v, hotelImage: e.target.files?.[0] || null }))} />
                    </div>
                    <div className="flex flex-col gap-1">
                      <span className="form-label text-[10px] uppercase tracking-wider text-slate-500 block">Hotel Contract</span>
                      <FileField accept="image/*,application/pdf" existing={form.hotelContract?.url ? { url: form.hotelContract.url, name: 'Current contract' } : null} onChange={e => setAttachments(v => ({ ...v, hotelContract: e.target.files?.[0] || null }))} />
                    </div>
                    <label className="col-span-2">
                      <span className="form-label text-[10px] uppercase tracking-wider text-slate-500 mb-0.5 block">Important Notes</span>
                      <input className="form-input-compact" value={form.importantNotes} onChange={e => set('importantNotes', e.target.value)} />
                    </label>
                    <label className="col-span-2">
                      <span className="form-label text-[10px] uppercase tracking-wider text-slate-500 mb-0.5 block">Details <small className="normal-case font-normal">(PDF-ready rich text)</small></span>
                      <RichTextEditor value={form.details || ''} onChange={(value) => set('details', value)} />
                    </label>
                 </div>
               </div>

               {/* Right: Additional Contacts */}
               <div>
                  <h3 className="text-[10px] font-semibold text-slate-600 uppercase tracking-wider mb-3">
                    Additional Contacts
                    {form.contacts.length > 0 && <span className="ml-2 badge badge-blue text-[10px] py-0">{form.contacts.length}</span>}
                  </h3>
                  <div className="p-2 bg-slate-50 border border-slate-200 rounded-lg">
                    <div className="grid grid-cols-2 md:grid-cols-2 gap-1.5 mb-1.5">
                      <input className="form-input-compact text-[11px] bg-white" placeholder="Name" value={contact.name} onChange={e => setContact(v => ({ ...v, name: e.target.value }))} />
                      <input className="form-input-compact text-[11px] bg-white" placeholder="Designation" value={contact.designation} onChange={e => setContact(v => ({ ...v, designation: e.target.value }))} />
                      <input className="form-input-compact text-[11px] bg-white" placeholder="Email" value={contact.email} onChange={e => setContact(v => ({ ...v, email: e.target.value }))} />
                      <input className="form-input-compact text-[11px] bg-white" placeholder="Phone" value={contact.phone} onChange={e => setContact(v => ({ ...v, phone: e.target.value }))} />
                      <button type="button" onClick={addContact} className="btn-primary justify-center text-[11px] py-1 h-7 col-span-2">Add Contact</button>
                    </div>
                    {form.contacts.length > 0 && (
                      <div className="divide-y divide-slate-100 rounded-lg border border-slate-200 overflow-hidden mt-2 max-h-[120px] overflow-y-auto">
                        {form.contacts.map(c => (
                          <div key={c.id} className="flex items-center justify-between px-3 py-2 text-[11px] bg-white">
                            <span className="text-slate-700">{c.name} <span className="text-slate-400 mx-1">·</span> <span className="text-slate-500">{c.designation}</span> <span className="text-slate-400 mx-1">·</span> {c.email} <span className="text-slate-400 mx-1">·</span> {c.phone}</span>
                            <button type="button" onClick={() => set('contacts', form.contacts.filter(x => x.id !== c.id))} className="text-red-500 hover:text-red-700 font-medium ml-3 text-[10px]">Remove</button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
               </div>
             </div>
          </div>
        </div>
      </Modal>

      {/* View Modal */}
      {/* View Modal */}
      <Modal
        isOpen={!!viewing}
        onClose={() => setViewing(null)}
        title={viewing?.name || 'Hotel Details'}
        size="2xl"
        footer={
          <>
            <button onClick={() => setViewing(null)} className="btn-secondary py-1 text-sm">Close</button>
            <button onClick={() => { const h = viewing; setViewing(null); open(h); }} className="btn-primary py-1 text-sm">
              <Edit className="w-4 h-4" /> Edit Hotel
            </button>
          </>
        }
      >
        {viewing && (
          <div className="text-[11px] bg-white divide-y divide-slate-100 -mx-5 -my-4">
            {/* Header Block */}
            <div className="flex items-center gap-3 bg-slate-50/80 px-4 py-3">
              <div className="w-10 h-10 rounded-lg overflow-hidden bg-purple-100 flex items-center justify-center text-purple-700 text-lg font-bold flex-shrink-0 shadow-sm border border-purple-200">
                {viewing.hotelImage?.url
                  ? <img src={viewing.hotelImage.url} alt={viewing.name} className="w-full h-full object-cover" />
                  : viewing.name?.charAt(0)?.toUpperCase()}
              </div>
              <div>
                <div className="text-base font-bold text-slate-900 leading-tight">{viewing.name}</div>
                <div className="text-[10px] text-slate-500 mt-0.5 leading-tight">{[viewing.location, viewing.city, viewing.country].filter(Boolean).join(', ')}</div>
                <div className="mt-1.5 flex items-center gap-2">
                  <StatusBadge status={viewing.status} size="xs" />
                  {viewing.category && <span className="badge badge-yellow py-0 px-1.5 text-[9px]">{viewing.category}</span>}
                  {viewing.supplierOwn && <span className="badge badge-purple py-0 px-1.5 text-[9px]">Supplier Own</span>}
                </div>
              </div>
            </div>

            {/* Core Details */}
            <div className="px-4 py-3">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-3">
                <div><div className="text-[9px] text-slate-400 uppercase tracking-wider mb-0.5">Destination</div><div className="font-medium text-slate-800">{viewing.destination || '—'}</div></div>
                <div><div className="text-[9px] text-slate-400 uppercase tracking-wider mb-0.5">Country / State / City</div><div className="font-medium text-slate-800">{[viewing.country, viewing.state, viewing.city].filter(Boolean).join(', ') || '—'}</div></div>
                <div className="md:col-span-2"><div className="text-[9px] text-slate-400 uppercase tracking-wider mb-0.5">Address</div><div className="font-medium text-slate-800" title={viewing.address}>{viewing.address || '—'}</div></div>

                <div><div className="text-[9px] text-slate-400 uppercase tracking-wider mb-0.5">Contact Person</div><div className="font-medium text-slate-800">{viewing.contactPerson || '—'}</div></div>
                <div><div className="text-[9px] text-slate-400 uppercase tracking-wider mb-0.5">Email</div><div className="font-medium text-slate-800">{viewing.email || '—'}</div></div>
                <div><div className="text-[9px] text-slate-400 uppercase tracking-wider mb-0.5">Mobile</div><div className="font-medium text-slate-800">{viewing.mobile || '—'}</div></div>
                <div><div className="text-[9px] text-slate-400 uppercase tracking-wider mb-0.5">Phone</div><div className="font-medium text-slate-800">{viewing.phone || '—'}</div></div>
              </div>
            </div>

            {/* Features */}
            <div className="px-4 py-3 bg-slate-50/50">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-3">
                <div><div className="text-[9px] text-slate-400 uppercase tracking-wider mb-0.5">Room Types</div><div className="font-medium text-slate-800">{viewing.roomTypes?.join(', ') || '—'}</div></div>
                <div><div className="text-[9px] text-slate-400 uppercase tracking-wider mb-0.5">Meal Plans</div><div className="font-medium text-slate-800">{viewing.mealPlans?.join(', ') || '—'}</div></div>
                <div><div className="text-[9px] text-slate-400 uppercase tracking-wider mb-0.5">Amenities</div><div className="font-medium text-slate-800" title={viewing.amenities?.join(', ')}>{viewing.amenities?.join(', ') || '—'}</div></div>
                <div><div className="text-[9px] text-slate-400 uppercase tracking-wider mb-0.5">Weekends</div><div className="font-medium text-slate-800">{viewing.weekends?.join(', ') || '—'}</div></div>

                <div><div className="text-[9px] text-slate-400 uppercase tracking-wider mb-0.5">Child Age</div><div className="font-medium text-slate-800">&gt; {viewing.childAgeAbove || 0}</div></div>
                <div><div className="text-[9px] text-slate-400 uppercase tracking-wider mb-0.5">Infant Age</div><div className="font-medium text-slate-800">&lt; {viewing.infantAgeBelow || 0}</div></div>
                <div><div className="text-[9px] text-slate-400 uppercase tracking-wider mb-0.5">Group Limit</div><div className="font-medium text-slate-800">{viewing.groupRoomLimit || 'None'}</div></div>
                <div><div className="text-[9px] text-slate-400 uppercase tracking-wider mb-0.5">Total Rooms</div><div className="font-medium text-slate-800">{viewing.totalRooms ?? 0}</div></div>
              </div>
            </div>

            {/* Notes */}
            <div className="px-4 py-3">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div><div className="text-[9px] text-slate-400 uppercase tracking-wider mb-0.5">Important Notes</div><div className="font-medium text-slate-800">{viewing.importantNotes || '—'}</div></div>
                <div><div className="text-[9px] text-slate-400 uppercase tracking-wider mb-0.5">Details</div>{viewing.details ? <div className="font-medium text-slate-800 rich-text-content" dangerouslySetInnerHTML={{ __html: viewing.details }} /> : <div className="font-medium text-slate-800">—</div>}</div>
              </div>
            </div>

            {(viewing.hotelImage?.url || viewing.hotelContract?.url) && (
              <div className="px-4 py-3 bg-slate-50/50">
                <div className="text-[9px] text-slate-400 uppercase tracking-wider mb-2">Attachments</div>
                <div className="flex flex-wrap gap-2">
                  {viewing.hotelImage?.url && (
                    <a href={viewing.hotelImage.url} target="_blank" rel="noreferrer" className="block relative group rounded-lg overflow-hidden border border-slate-200 w-24 h-16 bg-slate-100 flex-shrink-0 shadow-sm">
                      <img src={viewing.hotelImage.url} alt="Hotel" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                      <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity duration-200 backdrop-blur-[1px]">
                        <span className="text-white text-[9px] font-semibold tracking-wider uppercase">View</span>
                      </div>
                    </a>
                  )}
                  {viewing.hotelContract?.url && (
                    <a href={viewing.hotelContract.url} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 transition-colors h-16 w-24 flex-col text-center group shadow-sm flex-shrink-0">
                      <div className="w-6 h-6 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                      </div>
                      <span className="text-[9px] font-medium text-slate-700 leading-tight">Contract</span>
                    </a>
                  )}
                </div>
              </div>
            )}

            {/* Extra Contacts */}
            {viewing.contacts && viewing.contacts.length > 0 && (
              <div className="px-4 py-3 bg-slate-50/50">
                <div className="text-[9px] text-slate-400 uppercase tracking-wider mb-2">Additional Contacts</div>
                <div className="border border-slate-200 rounded-lg overflow-hidden bg-white divide-y divide-slate-100">
                  {viewing.contacts.map(c => (
                    <div key={c.id} className="px-3 py-1.5 text-[11px] grid grid-cols-2 md:grid-cols-4 gap-2">
                      <div className="font-medium text-slate-800">{c.name}</div>
                      <div className="text-slate-600">{c.designation}</div>
                      <div className="text-slate-600 break-words">{c.email}</div>
                      <div className="text-slate-600">{c.phone}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={async () => {
          try { await deleteHotel(deleting); toast.success('Hotel deleted.'); }
          catch (err) { toast.error(err.message); }
        }}
        title="Delete Hotel"
        message="This hotel will be permanently removed from master data. This action cannot be undone."
      />

      {/* Close menu backdrop */}
      {openMenuId && <div className="fixed inset-0 z-40" onClick={() => setOpenMenuId(null)} />}
    </div>
  );
}
