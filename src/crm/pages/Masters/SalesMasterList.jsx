import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Edit, Plus, Search, Tag, Trash2, ArrowLeft, Eye, Calendar, Hash } from "lucide-react";
import toast from "react-hot-toast";
import Modal from '../../components/ui/Drawer';
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import { apiClient } from "../../lib/api";
import SearchableSelect from "../../components/ui/SearchableSelect";
import useSystemMaster from "../../hooks/useSystemMaster";
import { formatDate } from "../../lib/date";
import PageLoader from "../../components/ui/PageLoader";

const LABELS = {
  markets: "Market",
  "lead-sources": "Lead Source",
  "query-types": "Query Type",
  "hotel-categories": "Hotel Category",
  "room-types": "Room Type",
  "room-categories": "Room Category",
  "meal-plans": "Meal Plan",
  amenities: "Amenity",
  "markup-categories": "Markup Category",
  destinations: "Destination",
  locations: "Location",
};

const HINTS = {
  markets: "Geographic markets used across agents and queries",
  "lead-sources": "Marketing and referral channels for incoming queries",
  "query-types": "Category types assigned to customer queries",
  "hotel-categories": "Star ratings and hotel classification levels",
  "room-types": "Room configurations available across hotels",
  "room-categories": "Room classifications used when creating hotel rate contracts",
  "meal-plans": "Meal plan options: BB, HB, FB, AI, etc.",
  amenities: "Hotel facilities and amenities list",
  "markup-categories": "Reusable agent markup percentages",
  destinations: "Destinations used by hotels, transfers and operations",
  locations: "Specific locations and landmarks within destinations",
};

const TYPE_COLORS = {
  markets: "bg-blue-100 text-blue-600",
  "lead-sources": "bg-orange-100 text-orange-600",
  "query-types": "bg-purple-100 text-purple-600",
  "hotel-categories": "bg-amber-100 text-amber-600",
  "room-types": "bg-green-100 text-green-600",
  "room-categories": "bg-emerald-100 text-emerald-600",
  "meal-plans": "bg-rose-100 text-rose-600",
  amenities: "bg-teal-100 text-teal-600",
  "markup-categories": "bg-indigo-100 text-indigo-600",
  destinations: "bg-sky-100 text-sky-600",
  locations: "bg-cyan-100 text-cyan-600",
};

function Field({ label, value }) {
  if (!value && value !== 0) return null;
  return (
    <div>
      <div className="text-[9px] text-slate-400 font-semibold uppercase tracking-wide mb-0.5">{label}</div>
      <div className="text-xs font-medium text-slate-800 leading-snug">{value}</div>
    </div>
  );
}

export default function SalesMasterList({ type }) {
  const navigate = useNavigate();
  const title = LABELS[type] || type;
  const hint = HINTS[type] || "Manage master data";
  const chipColor = TYPE_COLORS[type] || "bg-slate-100 text-slate-600";

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [viewing, setViewing] = useState(null);
  const [editing, setEditing] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const emptyForm = () => ({ name: "", status: "Active", ...(type === "query-types" ? { feedbackTypes: [] } : {}), ...(type === "room-types" ? { size: "" } : {}), ...(type === "markup-categories" ? { markupPercent: "" } : {}) });
  const [form, setForm] = useState(emptyForm);
  const feedbackTypes = useSystemMaster("feedback-types");

  const load = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get(`/sales-masters/${type}`);
      setItems(res.data);
    } catch (err) {
      toast.error(err.message);
    } finally { setLoading(false); }
  };

  useEffect(() => {
    setItems([]);
    setSearch("");
    load();
  }, [type]);

  const open = (item = null) => {
    setEditing(item);
    setForm(item
      ? { ...item, ...(type === "query-types" ? { feedbackTypes: item.feedbackTypes || [] } : {}), ...(type === "room-types" ? { size: item.size || "" } : {}), ...(type === "markup-categories" ? { markupPercent: item.markupPercent ?? "" } : {}) }
      : emptyForm()
    );
    setIsOpen(true);
  };

  const close = () => { setEditing(null); setIsOpen(false); };

  const save = async () => {
    if (!form.name.trim()) return toast.error(`${title} name is required.`);
    try {
      const payload = type === "query-types"
        ? form
        : { name: form.name, status: form.status, ...(type === "room-types" ? { size: form.size } : {}), ...(type === "markup-categories" ? { markupPercent: Number(form.markupPercent) } : {}) };
      const res = editing
        ? await apiClient.put(`/sales-masters/${type}/${editing.id}`, payload)
        : await apiClient.post(`/sales-masters/${type}`, payload);
      setItems(all => editing ? all.map(x => (x.id === editing.id ? res.data : x)) : [...all, res.data]);
      close();
      toast.success(`${title} saved.`);
    } catch (err) { toast.error(err.message); }
  };

  const handleDelete = async () => {
    try {
      await apiClient.delete(`/sales-masters/${type}/${deleteId}`);
      setItems(all => all.filter(x => x.id !== deleteId));
      toast.success(`${title} deleted.`);
    } catch (err) { toast.error(err.message); }
  };

  const filtered = items.filter(x => x.name.toLowerCase().includes(search.toLowerCase()));

  const extraOf = (item) => (type === "room-types" ? item.size : type === "markup-categories" ? (item.markupPercent !== undefined ? `${item.markupPercent}%` : '') : type === "query-types" ? (item.feedbackTypes || []).join(", ") : "");
  const extraLabel = type === "room-types" ? "Size" : type === "markup-categories" ? "Markup" : type === "query-types" ? "Feedback" : "";
  const activeCount = items.filter(x => x.status === "Active").length;

  return (
    <div className="space-y-3 p-3 sm:p-5">
      <div className="flex flex-wrap items-center gap-2.5">
        <button onClick={() => navigate("/app/masters")} className="grid h-9 w-9 place-items-center rounded-xl border border-slate-200 bg-white text-slate-500 hover:border-[#173567] hover:bg-[#173567] hover:text-white" title="Back to masters"><ArrowLeft className="h-4 w-4" /></button>
        <div className="mr-auto min-w-0">
          <h1 className="text-[19px] font-extrabold leading-tight tracking-tight text-[#13234f]">{title}</h1>
          <p className="truncate text-[12px] font-medium text-slate-500">{loading ? "Loading…" : `${items.length} total · ${activeCount} active`} · {hint}</p>
        </div>
        <div className="relative min-w-[180px] flex-1 sm:w-64 sm:flex-none">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input className="h-9 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-xs font-medium outline-none focus:border-[#0e8a85] focus:ring-2 focus:ring-[#0e8a85]/20" placeholder={`Search ${title.toLowerCase()}…`} value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <button onClick={() => open()} className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#173567] to-[#0e8a85] px-4 text-xs font-extrabold text-white shadow-sm hover:opacity-95"><Plus className="h-4 w-4" /> Add {title}</button>
      </div>

      {loading ? <PageLoader label={`Loading ${title.toLowerCase()} records...`} /> : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-14 text-center">
          <div className="mx-auto grid h-11 w-11 place-items-center rounded-xl bg-slate-100 text-slate-400"><Tag className="h-5 w-5" /></div>
          <p className="mt-2 text-sm font-extrabold text-[#13234f]">{search ? `No ${title.toLowerCase()} matches "${search}"` : `No ${title.toLowerCase()} yet`}</p>
          {!search && <button onClick={() => open()} className="btn-primary mx-auto mt-3"><Plus className="mr-1 h-3.5 w-3.5" /> Add first {title}</button>}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {filtered.map(item => {
            const extra = extraOf(item);
            const on = item.status === "Active";
            return (
              <div key={item.id} onClick={() => setViewing(item)} className="group relative cursor-pointer overflow-hidden rounded-xl border border-slate-200 bg-white p-3 transition hover:border-[#0e8a85]/50 hover:shadow-md">
                <span className={`absolute inset-y-0 left-0 w-1 ${on ? 'bg-[#0e8a85]' : 'bg-slate-300'}`} />
                <div className="flex items-start gap-2.5 pl-1.5">
                  <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg text-sm font-extrabold ${chipColor}`}>{item.name?.charAt(0)?.toUpperCase()}</span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13px] font-extrabold text-[#13234f]" title={item.name}>{item.name}</div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[10.5px] text-slate-400">
                      <span className={`inline-flex items-center gap-1 font-bold ${on ? 'text-emerald-600' : 'text-rose-500'}`}><i className={`h-1.5 w-1.5 rounded-full ${on ? 'bg-emerald-500' : 'bg-rose-400'}`} />{item.status}</span>
                      <span>{formatDate(item.createdAt)}</span>
                    </div>
                    {extra && <div className="mt-1.5 truncate rounded-md bg-slate-50 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600" title={extra}><span className="text-slate-400">{extraLabel}: </span>{extra}</div>}
                  </div>
                  <div className="flex shrink-0 flex-col gap-0.5 opacity-0 transition group-hover:opacity-100 max-sm:opacity-100" onClick={(e) => e.stopPropagation()}>
                    <button onClick={() => open(item)} title="Edit" className="grid h-6 w-6 place-items-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-[#173567]"><Edit className="h-3.5 w-3.5" /></button>
                    <button onClick={() => setDeleteId(item.id)} title="Delete" className="grid h-6 w-6 place-items-center rounded-md text-slate-400 hover:bg-rose-50 hover:text-rose-600"><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal isOpen={!!viewing} onClose={() => setViewing(null)} title={viewing?.name || `${title} Details`} subtitle={`${title} · ${hint}`} size="md"
        footer={<><button onClick={() => setViewing(null)} className="btn-secondary">Close</button><button onClick={() => { const v = viewing; setViewing(null); open(v); }} className="btn-primary">Edit</button></>}>
        {viewing && (
          <div className="space-y-2.5">
            <div className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-xl bg-slate-50 p-3.5">
              <Field label="Name" value={viewing.name} />
              <Field label="Status" value={viewing.status} />
              {type === "room-types" && <Field label="Room size" value={viewing.size} />}
              {type === "markup-categories" && <Field label="Markup %" value={viewing.markupPercent !== undefined ? `${viewing.markupPercent}%` : undefined} />}
              {type === "query-types" && (
                <div className="col-span-2">
                  <div className="mb-1 text-[9px] font-semibold uppercase tracking-wide text-slate-400">Feedback types</div>
                  {viewing.feedbackTypes?.length ? <div className="flex flex-wrap gap-1">{viewing.feedbackTypes.map(ft => <span key={ft} className="rounded-full bg-[#173567]/10 px-2 py-0.5 text-[11px] font-semibold text-[#173567]">{ft}</span>)}</div> : <div className="text-xs text-slate-400">—</div>}
                </div>
              )}
            </div>
            <div className="flex flex-wrap gap-x-5 gap-y-1 px-1 text-[11px] text-slate-400"><span>Created {formatDate(viewing.createdAt)}</span><span>Updated {formatDate(viewing.updatedAt)}</span><span className="font-mono">{viewing.id}</span></div>
          </div>
        )}
      </Modal>

      <Modal isOpen={isOpen} onClose={close} title={`${editing ? "Edit" : "Add"} ${title}`} size={type === "query-types" ? "lg" : "md"}
        footer={<><button className="btn-secondary py-1 text-sm" onClick={close}>Cancel</button><button className="btn-primary py-1 text-sm flex-shrink-0" onClick={save}>Save {title}</button></>}>
        <div className="bg-white -mx-4 -my-3.5 p-4">
          <div className={`grid gap-3 grid-cols-1 ${["query-types","room-types","markup-categories"].includes(type) ? "md:grid-cols-3" : "md:grid-cols-2"}`}>
            <label>
              <span className="form-label text-[10px]">Name *</span>
              <input className="form-input text-xs py-1.5" value={form.name} onChange={e => setForm(v => ({ ...v, name: e.target.value }))} placeholder={`Enter ${title.toLowerCase()} name`} />
            </label>
            {type === "query-types" && (
              <label>
                <span className="form-label text-[10px]">Feedback Types</span>
                <SearchableSelect compact isMulti options={feedbackTypes} value={form.feedbackTypes} onChange={value => setForm(v => ({ ...v, feedbackTypes: value }))} placeholder="Select feedback types" />
                <p className="text-[10px] text-slate-400 mt-1">Managed from the Feedback Types system master.</p>
              </label>
            )}
            {type === "room-types" && <label><span className="form-label text-[10px]">Room Size</span><input className="form-input text-xs py-1.5" value={form.size || ""} onChange={e => setForm(v => ({ ...v, size: e.target.value }))} placeholder="e.g. 35 sq m" /></label>}
            {type === "markup-categories" && <label><span className="form-label text-[10px]">Markup % *</span><input type="number" min="0" max="100" step="0.01" className="form-input text-xs py-1.5" value={form.markupPercent} onChange={e => setForm(v => ({ ...v, markupPercent: e.target.value }))} placeholder="e.g. 15" /></label>}
            <label>
              <span className="form-label text-[10px]">Status</span>
              <SearchableSelect compact value={form.status} onChange={value => setForm(v => ({ ...v, status: value }))} options={["Active","Inactive"]} />
            </label>
          </div>
        </div>
      </Modal>

      <ConfirmDialog isOpen={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={handleDelete} title={`Delete ${title}`} message={`Are you sure you want to delete this ${title.toLowerCase()}? This action cannot be undone.`} />
    </div>
  );
}
