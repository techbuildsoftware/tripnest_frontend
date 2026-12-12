import { useEffect, useState } from "react";
import { LuPlus, LuPencil, LuRefreshCw, LuTrash2 } from "react-icons/lu";
import { apiClient } from "../../crm/lib/api.js";
import { Card, PageHead, Btn, Badge, DataTable, Chips, Modal, Field, Input, Select, Textarea, IconBtn, ask, toast } from "../ui.jsx";
import { thb } from "../store.js";

const TYPES = ["destination", "service", "package", "offer"];
const LABELS = { destination: "Destinations", service: "Services", package: "Packages", offer: "Offers" };
const blank = (type) => ({ type, title: "", slug: "", category: "", duration: "", description: "", subtitle: "", price: 0, was: 0, code: "", status: "draft", sortOrder: 0, routeText: "", tagsText: "", inclusionsText: "", highlightsText: "", imageUrl: "", tone: "" });
const split = (value) => String(value || "").split(",").map((entry) => entry.trim()).filter(Boolean);
const hasPrice = (type) => type === "package" || type === "offer" || type === "service";

function Editor({ item, type, onClose, onSaved }) {
  const [f, setF] = useState(item ? { ...blank(item.type), ...item, routeText: (item.route || []).join(", "), tagsText: (item.tags || []).join(", "), inclusionsText: (item.inclusions || []).join(", "), highlightsText: (item.highlights || []).join(", ") } : blank(type));
  const [busy, setBusy] = useState(false); const set = (key) => (event) => setF({ ...f, [key]: event.target.value });
  const save = async () => {
    if (!f.title.trim()) return toast("Add a title", "err");
    setBusy(true);
    try {
      const body = { ...f, price: Number(f.price || 0), was: Number(f.was || 0), sortOrder: Number(f.sortOrder || 0), route: split(f.routeText), tags: split(f.tagsText), inclusions: split(f.inclusionsText), highlights: split(f.highlightsText) };
      if (item) await apiClient.put(`/catalog/${item.id}`, body); else await apiClient.post("/catalog", body);
      toast(item ? "Homepage item updated" : "Homepage item created"); await onSaved(); onClose();
    } catch (e) { toast(e.message, "err"); } finally { setBusy(false); }
  };
  const isDestination = type === "destination"; const isService = type === "service"; const isPackage = type === "package"; const isOffer = type === "offer";
  return <Modal wide title={item ? `Edit ${LABELS[item.type].slice(0, -1)}` : `New ${LABELS[type].slice(0, -1)}`} onClose={onClose} footer={<><Btn onClick={onClose}>Cancel</Btn><Btn v="primary" disabled={busy} onClick={save}>{busy ? "Saving…" : "Save"}</Btn></>}><div className="grid gap-3 sm:grid-cols-2">
    <Field label={isDestination ? "Destination name" : isService ? "Service name" : "Title"} className="sm:col-span-2"><Input value={f.title} onChange={set("title")} placeholder={isDestination ? "e.g. Phuket" : isService ? "e.g. Yacht charter" : "e.g. Phuket Escape 5N/6D"} /></Field>
    <Field label="URL key"><Input value={f.slug || ""} onChange={set("slug")} placeholder="e.g. phuket or yacht-charter" /></Field>
    <Field label="Homepage order"><Input type="number" min="0" value={f.sortOrder} onChange={set("sortOrder")} /></Field>
    <Field label="Status"><Select value={f.status} onChange={set("status")}><option value="draft">Draft</option><option value="active">Active — visible on homepage</option><option value="inactive">Inactive — hidden</option></Select></Field>
    <Field label={isDestination ? "Region / area" : isService ? "Service category" : "Promo code"}><Input value={isDestination || isService ? f.category || "" : f.code || ""} onChange={set(isDestination || isService ? "category" : "code")} placeholder={isDestination ? "Andaman Sea" : isService ? "Sea, Sky, Travel…" : "SUMMER10"} /></Field>
    {isService && <Field label="Duration"><Input value={f.duration || ""} onChange={set("duration")} placeholder="Half day, 2 hours…" /></Field>}
    {hasPrice(type) && <><Field label="Selling price (THB)"><Input type="number" min="0" value={f.price} onChange={set("price")} /></Field>{!isService && <Field label="Original price (THB)"><Input type="number" min="0" value={f.was} onChange={set("was")} /></Field>}</>}
    {(isDestination || isService) && <Field label="Description" className="sm:col-span-2"><Textarea rows={3} value={f.description || ""} onChange={set("description")} placeholder="The text visitors see on the homepage" /></Field>}
    {(isPackage || isOffer) && <Field label="Subtitle" className="sm:col-span-2"><Input value={f.subtitle || ""} onChange={set("subtitle")} placeholder="Short homepage description" /></Field>}
    {isPackage && <><Field label="Route (comma separated)" className="sm:col-span-2"><Input value={f.routeText} onChange={set("routeText")} placeholder="Bangkok, Phuket, Krabi" /></Field><Field label="Tags (comma separated)"><Input value={f.tagsText} onChange={set("tagsText")} placeholder="Honeymoon, Beach" /></Field><Field label="Inclusions (comma separated)"><Input value={f.inclusionsText} onChange={set("inclusionsText")} placeholder="Breakfast, Transfers" /></Field></>}
    {isDestination && <Field label="Highlights (comma separated)" className="sm:col-span-2"><Input value={f.highlightsText} onChange={set("highlightsText")} placeholder="Railay beach, Island hopping, Kayaking" /></Field>}
    <Field label="Image URL" className="sm:col-span-2"><Input value={f.imageUrl || ""} onChange={set("imageUrl")} placeholder="https://…" /></Field>
    {isOffer && <Field label="Homepage image tone" className="sm:col-span-2"><Textarea rows={2} value={f.tone || ""} onChange={set("tone")} placeholder="Tailwind gradient classes, optional" /></Field>}
  </div></Modal>;
}

export default function CatalogManager() {
  const [items, setItems] = useState([]); const [type, setType] = useState("destination"); const [edit, setEdit] = useState(null); const [error, setError] = useState("");
  const load = async () => { setError(""); try { const result = await apiClient.get("/catalog/manage"); setItems(result.data || []); } catch (e) { setError(e.message); } };
  useEffect(() => { load(); }, []);
  const rows = items.filter((item) => item.type === type);
  const remove = async (item) => { if (!(await ask(`Delete “${item.title}”?`))) return; try { await apiClient.delete(`/catalog/${item.id}`); toast("Homepage item deleted"); load(); } catch (e) { toast(e.message, "err"); } };
  const cols = [
    { key: "title", label: type === "destination" ? "Destination" : type === "service" ? "Service" : type === "package" ? "Package" : "Offer", render: (item) => <span className="block max-w-[300px] truncate font-bold text-navy">{item.title}</span> },
    { key: "category", label: type === "destination" ? "Region" : type === "service" ? "Category" : "Code", render: (item) => item.category || item.code || "—" },
    ...(hasPrice(type) ? [{ key: "price", label: "Price", align: "right", render: (item) => item.price ? <span className="font-extrabold text-teal">{thb(item.price)}</span> : "—" }] : []),
    { key: "status", label: "Homepage", render: (item) => <Badge tone={item.status === "active" ? "green" : item.status === "draft" ? "amber" : "slate"}>{item.status}</Badge> },
    { key: "act", label: "", align: "right", render: (item) => <span className="flex justify-end"><IconBtn onClick={() => setEdit(item)} aria-label="Edit"><LuPencil size={14} /></IconBtn><IconBtn onClick={() => remove(item)} aria-label="Delete" className="hover:!text-rose-600"><LuTrash2 size={14} /></IconBtn></span> },
  ];
  return <div><PageHead title="Homepage content" sub="Manage destinations, services, packages and offers separately. Set an item to Active to show it to travellers."><Btn sm onClick={load}><LuRefreshCw size={13} />Refresh</Btn><Btn v="primary" onClick={() => setEdit("new")}><LuPlus size={14} />New {LABELS[type].slice(0, -1)}</Btn></PageHead>{error && <p className="mb-3 rounded-lg bg-rose-50 p-3 text-xs font-semibold text-rose-600">{error}</p>}<Chips options={TYPES} value={type} onChange={setType} /><Card pad={false} className="mt-3"><div className="border-b border-slate-100 px-4 py-2.5 text-xs font-semibold text-slate-500">{rows.length} {LABELS[type].toLowerCase()} · changes are published to the homepage immediately when Active</div><DataTable columns={cols} rows={rows} size={10} /></Card>{edit && <Editor item={edit === "new" ? null : edit} type={type} onClose={() => setEdit(null)} onSaved={load} />}</div>;
}
