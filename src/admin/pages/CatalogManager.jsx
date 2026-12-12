import { useEffect, useMemo, useState } from "react";
import { LuPlus, LuPencil, LuRefreshCw, LuTrash2, LuMapPin, LuConciergeBell, LuPackage, LuBadgePercent, LuSearch, LuLayoutGrid, LuList, LuEye, LuCopy, LuClock, LuSparkles, LuImageOff, LuTag, LuHouse } from "react-icons/lu";
import { apiClient } from "../../crm/lib/api.js";
import { Badge, DataTable, Modal, Field, Input, Select, Textarea, IconBtn, Toggle, Btn, ask, toast } from "../ui.jsx";
import { thb } from "../store.js";
import TopBar from "../TopBar.jsx";
import { DESTINATIONS, SERVICES, PACKAGES } from "../../data.js";

const TYPES = ["destination", "service", "package", "offer"];
const LABELS = { destination: "Destinations", service: "Services", package: "Packages", offer: "Offers" };
const META = {
  destination: { icon: LuMapPin, hint: "Places shown in the homepage mosaic", grad: "bg-slate-100 text-slate-600" },
  service: { icon: LuConciergeBell, hint: "Experiences & add-on services", grad: "bg-slate-100 text-slate-600" },
  package: { icon: LuPackage, hint: "Ready-made tour packages", grad: "bg-slate-100 text-slate-600" },
  offer: { icon: LuBadgePercent, hint: "Deals & promo codes for travellers", grad: "bg-slate-100 text-slate-600" },
};
const STATUS = {
  active: { label: "Live", tone: "green", dot: "bg-emerald-500" },
  draft: { label: "Draft", tone: "amber", dot: "bg-amber-500" },
  inactive: { label: "Hidden", tone: "slate", dot: "bg-slate-400" },
};

const TICKET = ["from-teal to-emerald-600", "from-amber-400 to-orange-500", "from-violet-500 to-indigo-500", "from-rose-400 to-pink-500", "from-sky-500 to-blue-600"];
const TAB_TONE = { destination: "bg-sky-100 text-sky-700", service: "bg-violet-100 text-violet-700", package: "bg-amber-100 text-amber-700", offer: "bg-rose-100 text-rose-600" };
const blank = (type) => ({ type, title: "", slug: "", category: "", duration: "", description: "", subtitle: "", price: 0, was: 0, code: "", status: "draft", sortOrder: 0, routeText: "", tagsText: "", inclusionsText: "", highlightsText: "", imageUrl: "", tone: "" });
const split = (value) => String(value || "").split(",").map((entry) => entry.trim()).filter(Boolean);
const hasPrice = (type) => type === "package" || type === "offer" || type === "service";
const singular = (type) => LABELS[type].slice(0, -1);

/** Admin-entered image first; otherwise a matching photo from the website's own data so cards are never blank. */
function pictureFor(item) {
  if (item.imageUrl) return item.imageUrl;
  const key = String(item.slug || "").toLowerCase();
  const name = String(item.title || "").toLowerCase();
  if (item.type === "destination") return (DESTINATIONS.find((d) => d.id === key || d.name.toLowerCase() === name) || {}).img || "";
  if (item.type === "service") return (SERVICES.find((s) => s.id === key || s.title.toLowerCase() === name) || {}).img || "";
  if (item.type === "package") return (PACKAGES.find((p) => String(p.id) === key || p.title.toLowerCase() === name) || {}).img || "";
  return "";
}

function Thumb({ item, className = "" }) {
  const [bad, setBad] = useState(false);
  const src = pictureFor(item);
  if (!src || bad) return <div className={`grid place-items-center bg-gradient-to-br from-slate-100 to-slate-200 text-slate-300 ${className}`}><LuImageOff size={22} /></div>;
  return <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setBad(true)} className={`object-cover ${className}`} />;
}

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
  const discount = f.was > f.price && f.price > 0 ? Math.round((1 - f.price / f.was) * 100) : 0;
  return <Modal side title={item ? `Edit ${singular(item.type)}` : `New ${singular(type)}`} sub="Changes go live on the website as soon as the status is Active." onClose={onClose} footer={<><Btn onClick={onClose}>Cancel</Btn><Btn v="primary" disabled={busy} onClick={save}>{busy ? "Saving…" : "Save"}</Btn></>}><div className="grid gap-3 sm:grid-cols-2">
    <Field label={isDestination ? "Destination name" : isService ? "Service name" : "Title"} className="sm:col-span-2"><Input value={f.title} onChange={set("title")} placeholder={isDestination ? "e.g. Phuket" : isService ? "e.g. Yacht charter" : "e.g. Phuket Escape 5N/6D"} /></Field>
    <Field label="URL key"><Input value={f.slug || ""} onChange={set("slug")} placeholder="e.g. phuket or yacht-charter" /></Field>
    <Field label="Homepage order"><Input type="number" min="0" value={f.sortOrder} onChange={set("sortOrder")} /></Field>
    <Field label="Status"><Select value={f.status} onChange={set("status")}><option value="draft">Draft</option><option value="active">Active — visible on homepage</option><option value="inactive">Inactive — hidden</option></Select></Field>
    <Field label={isDestination ? "Region / area" : isService ? "Service category" : "Promo code"}><Input value={isDestination || isService ? f.category || "" : f.code || ""} onChange={set(isDestination || isService ? "category" : "code")} placeholder={isDestination ? "Andaman Sea" : isService ? "Sea, Sky, Travel…" : "SUMMER10"} /></Field>
    {isService && <Field label="Duration"><Input value={f.duration || ""} onChange={set("duration")} placeholder="Half day, 2 hours…" /></Field>}
    {hasPrice(type) && <><Field label="Selling price (THB)"><Input type="number" min="0" value={f.price} onChange={set("price")} /></Field>{!isService && <Field label="Original price (THB)" hint={discount ? `Customers see ${discount}% off` : undefined}><Input type="number" min="0" value={f.was} onChange={set("was")} /></Field>}</>}
    {(isDestination || isService) && <Field label="Description" className="sm:col-span-2"><Textarea rows={3} value={f.description || ""} onChange={set("description")} placeholder="The text visitors see on the homepage" /></Field>}
    {(isPackage || isOffer) && <Field label="Subtitle" className="sm:col-span-2"><Input value={f.subtitle || ""} onChange={set("subtitle")} placeholder="Short homepage description" /></Field>}
    {isPackage && <><Field label="Route (comma separated)" className="sm:col-span-2"><Input value={f.routeText} onChange={set("routeText")} placeholder="Bangkok, Phuket, Krabi" /></Field><Field label="Tags (comma separated)"><Input value={f.tagsText} onChange={set("tagsText")} placeholder="Honeymoon, Beach" /></Field><Field label="Inclusions (comma separated)"><Input value={f.inclusionsText} onChange={set("inclusionsText")} placeholder="Breakfast, Transfers" /></Field></>}
    {isDestination && <Field label="Highlights (comma separated)" className="sm:col-span-2"><Input value={f.highlightsText} onChange={set("highlightsText")} placeholder="Railay beach, Island hopping, Kayaking" /></Field>}
    <Field label="Image URL" className="sm:col-span-2"><div className="flex items-center gap-3"><Thumb item={{ ...f }} className="h-14 w-20 shrink-0 rounded-lg" /><Input value={f.imageUrl || ""} onChange={set("imageUrl")} placeholder="https://…  (leave empty to use the default photo)" /></div></Field>
    {isOffer && <Field label="Homepage image tone" className="sm:col-span-2"><Textarea rows={2} value={f.tone || ""} onChange={set("tone")} placeholder="Tailwind gradient classes, optional" /></Field>}
  </div></Modal>;
}

/* ───────── one catalogue card ───────── */
function ItemCard({ item, index, onEdit, onDelete, onToggle }) {
  const st = STATUS[item.status] || STATUS.draft;
  const live = item.status === "active";
  const off = item.was > item.price && item.price > 0 ? Math.round((1 - item.price / item.was) * 100) : 0;
  const copy = () => { navigator.clipboard?.writeText(item.code || "").then(() => toast(`Code ${item.code} copied`)).catch(() => {}); };

  if (item.type === "offer") {
    const tone = TICKET[index % TICKET.length];
    return (
      <article className={`group relative flex min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_2px_10px_rgba(19,35,79,.05)] transition hover:-translate-y-0.5 hover:shadow-lg ${live ? "" : "opacity-75 saturate-50"}`}>
        <div className={`relative flex items-center justify-between gap-2 border-b-2 border-dashed border-white/60 bg-gradient-to-br px-3.5 pb-3 pt-2.5 text-white ${tone}`}>
          <div className="min-w-0 leading-none">
            {off > 0 ? <><p className="text-[28px] font-black leading-none">{off}%</p><p className="mt-0.5 text-[10px] font-bold uppercase tracking-wider opacity-90">off</p></> : item.price ? <><p className="text-[9.5px] font-bold uppercase tracking-wider opacity-90">from</p><p className="mt-0.5 text-[22px] font-black leading-none">{thb(item.price)}</p></> : <p className="text-sm font-black uppercase tracking-widest">Offer</p>}
          </div>
          <div className="flex flex-col items-end gap-1.5"><span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2 py-0.5 text-[10px] font-extrabold text-navy"><span className={`h-1.5 w-1.5 rounded-full ${st.dot}`} />{st.label}</span><LuBadgePercent size={22} className="opacity-60" /></div>
          <span className="absolute -bottom-2 -left-2 h-4 w-4 rounded-full bg-slate-50 ring-1 ring-slate-200" /><span className="absolute -bottom-2 -right-2 h-4 w-4 rounded-full bg-slate-50 ring-1 ring-slate-200" />
        </div>
        <div className="flex flex-1 flex-col p-3 pt-3.5">
          <h3 className="truncate text-[13.5px] font-extrabold leading-tight text-navy">{item.title}</h3>
          <p className="mt-0.5 truncate text-[11.5px] text-slate-500">{item.subtitle || " "}</p>
          <div className="mb-2.5 mt-2 flex items-center justify-between gap-2">
            {item.code ? <button type="button" onClick={copy} title="Copy code" className="inline-flex items-center gap-1.5 rounded-md border border-dashed border-teal/50 bg-teal/5 px-2 py-1 text-[11px] font-extrabold tracking-widest text-teal transition hover:bg-teal hover:text-white">{item.code}<LuCopy size={11} /></button> : <span className="text-[11px] text-slate-400">No code</span>}
            {item.price ? <div className="text-right leading-none">{item.was > item.price && <p className="text-[10px] text-slate-400 line-through">{thb(item.was)}</p>}<p className="text-[13px] font-extrabold text-navy">{thb(item.price)}</p></div> : null}
          </div>
          <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-2">
            <label className="flex cursor-pointer items-center gap-2 text-[11px] font-bold text-slate-600"><Toggle on={live} onChange={onToggle} label="Show on homepage" />{live ? "Showing" : "Hidden"}</label>
            <span className="flex"><IconBtn onClick={onEdit} aria-label="Edit"><LuPencil size={14} /></IconBtn><IconBtn onClick={onDelete} aria-label="Delete" className="hover:!text-rose-600"><LuTrash2 size={14} /></IconBtn></span>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className={`group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-teal/40 hover:shadow-lg ${live ? "" : "opacity-90"}`}>
      <div className="relative h-32 overflow-hidden bg-slate-100">
        <Thumb item={item} className="h-full w-full transition duration-500 group-hover:scale-105" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
        <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2 py-0.5 text-[10px] font-extrabold text-navy shadow-sm"><span className={`h-1.5 w-1.5 rounded-full ${st.dot}`} />{st.label}</span>
        {off > 0 && <span className="absolute right-2.5 top-2.5 rounded-full bg-white/95 px-2 py-0.5 text-[10px] font-extrabold text-navy shadow-sm">{off}% off</span>}
        <div className="absolute inset-x-3 bottom-2.5 flex items-end justify-between gap-2 text-white">
          <h3 className="line-clamp-1 text-[15px] font-extrabold drop-shadow">{item.title}</h3>
          {item.price ? <span className="shrink-0 rounded-md bg-white/95 px-2 py-0.5 text-xs font-extrabold text-navy shadow-sm">{thb(item.price)}</span> : null}
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-3">
        <p className="line-clamp-2 min-h-[2rem] text-[11.5px] leading-snug text-slate-500">{item.description || item.subtitle || "No description yet — add one so travellers know what to expect."}</p>
        <div className="flex flex-wrap gap-1">
          {item.category && <Badge tone="slate">{item.category}</Badge>}
          {item.duration && <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-1.5 py-0.5 text-[10.5px] font-bold text-slate-600"><LuClock size={10} />{item.duration}</span>}
          {(item.route || []).slice(0, 3).map((r) => <Badge key={r} tone="slate">{r}</Badge>)}
          {(item.highlights || []).slice(0, 2).map((r) => <Badge key={r} tone="slate">{r}</Badge>)}
        </div>
        <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-2.5">
          <label className="flex cursor-pointer items-center gap-2 text-[11px] font-bold text-slate-600"><Toggle on={live} onChange={onToggle} label="Show on homepage" />{live ? "Showing" : "Hidden"}</label>
          <span className="flex"><IconBtn onClick={onEdit} aria-label="Edit"><LuPencil size={14} /></IconBtn><IconBtn onClick={onDelete} aria-label="Delete" className="hover:!text-rose-600"><LuTrash2 size={14} /></IconBtn></span>
        </div>
      </div>
    </article>
  );
}

export default function CatalogManager({ lead }) {
  const [items, setItems] = useState([]); const [type, setType] = useState("destination"); const [edit, setEdit] = useState(null); const [error, setError] = useState("");
  const [q, setQ] = useState(""); const [status, setStatus] = useState("all"); const [view, setView] = useState("grid"); const [loading, setLoading] = useState(true);
  const load = async () => { setError(""); try { const result = await apiClient.get("/catalog/manage"); setItems(result.data || []); } catch (e) { setError(e.message); } finally { setLoading(false); } };
  useEffect(() => { load(); }, []);

  const counts = useMemo(() => Object.fromEntries(TYPES.map((t) => { const list = items.filter((i) => i.type === t); return [t, { total: list.length, live: list.filter((i) => i.status === "active").length }]; })), [items]);
  const rows = useMemo(() => items.filter((i) => i.type === type)
    .filter((i) => status === "all" || i.status === status)
    .filter((i) => !q || [i.title, i.category, i.code, i.subtitle, i.slug].some((v) => String(v || "").toLowerCase().includes(q.toLowerCase())))
    .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0)), [items, type, status, q]);
  const allLive = TYPES.reduce((n, t) => n + counts[t].live, 0);

  const remove = async (item) => { if (!(await ask(`Delete “${item.title}”?`))) return; try { await apiClient.delete(`/catalog/${item.id}`); toast("Homepage item deleted"); load(); } catch (e) { toast(e.message, "err"); } };
  const toggle = async (item) => {
    const next = item.status === "active" ? "inactive" : "active";
    setItems((list) => list.map((i) => (i.id === item.id ? { ...i, status: next } : i)));
    try { await apiClient.put(`/catalog/${item.id}`, { ...item, status: next }); toast(next === "active" ? `“${item.title}” is now live` : `“${item.title}” hidden from homepage`); }
    catch (e) { toast(e.message, "err"); load(); }
  };

  const cols = [
    { key: "title", label: singular(type), render: (item) => <span className="flex items-center gap-2.5"><Thumb item={item} className="h-9 w-12 shrink-0 rounded-md" /><span className="block max-w-[280px] truncate font-bold text-navy">{item.title}</span></span> },
    { key: "category", label: type === "destination" ? "Region" : type === "service" ? "Category" : "Code", render: (item) => item.category || item.code || "—" },
    ...(hasPrice(type) ? [{ key: "price", label: "Price", align: "right", render: (item) => item.price ? <span className="font-extrabold text-teal">{thb(item.price)}</span> : "—" }] : []),
    { key: "status", label: "Homepage", render: (item) => <Badge tone={STATUS[item.status]?.tone || "slate"}>{item.status}</Badge> },
    { key: "act", label: "", align: "right", render: (item) => <span className="flex justify-end"><IconBtn onClick={() => setEdit(item)} aria-label="Edit"><LuPencil size={14} /></IconBtn><IconBtn onClick={() => remove(item)} aria-label="Delete" className="hover:!text-rose-600"><LuTrash2 size={14} /></IconBtn></span> },
  ];

  return (
    <div className="space-y-2.5">
      <TopBar icon={LuHouse} title="Homepage content" sub="Choose what travellers see. Set Live to publish." lead={lead}>
        <span className="hidden items-center gap-1.5 rounded-full bg-teal/10 px-2.5 py-1 text-[11px] font-bold text-teal sm:inline-flex"><span className="h-1.5 w-1.5 rounded-full bg-teal" />{allLive} live items</span>
        <Btn sm onClick={load}><LuRefreshCw size={13} className={loading ? "animate-spin" : ""} />Refresh</Btn>
        <Btn v="primary" sm onClick={() => setEdit("new")}><LuPlus size={13} />New {singular(type)}</Btn>
      </TopBar>

      {error && <p className="rounded-lg bg-rose-50 p-3 text-xs font-semibold text-rose-600">{error}</p>}

      {/* type tabs */}
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        {TYPES.map((t) => { const M = META[t]; const on = type === t; const c = counts[t]; const pct = c.total ? Math.round((c.live / c.total) * 100) : 0; return (
          <button key={t} type="button" onClick={() => { setType(t); setStatus("all"); setQ(""); }} className={`group rounded-2xl border bg-white p-2.5 text-left transition ${on ? "border-teal shadow-[0_0_0_3px_rgba(14,138,133,.12)]" : "border-slate-200 hover:border-teal/40 hover:shadow-sm"}`}>
            <span className="flex items-center gap-2.5">
              <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${TAB_TONE[t]}`}><M.icon size={17} /></span>
              <span className="min-w-0 flex-1 leading-tight"><span className="block truncate text-[13px] font-extrabold text-navy">{LABELS[t]}</span><span className="block truncate text-[10.5px] text-slate-400">{M.hint}</span></span>
              <span className={`text-lg font-black leading-none ${on ? "text-teal" : "text-navy"}`}>{c.total}</span>
            </span>
            <span className="mt-2 flex items-center gap-2"><span className="h-1 flex-1 overflow-hidden rounded-full bg-slate-100"><span className="block h-full rounded-full bg-teal transition-all" style={{ width: `${pct}%` }} /></span><span className="text-[10px] font-bold text-slate-400">{c.live} live</span></span>
          </button>); })}
      </div>

      {/* toolbar */}
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white px-2 py-1.5">
        <div className="relative w-full sm:w-72"><LuSearch className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" size={14} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${LABELS[type].toLowerCase()}…`} aria-label="Search" className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs text-navy outline-none transition placeholder:text-slate-400 focus:border-slate-400 focus:bg-white" /></div>
        <div className="flex gap-1">
          {[["all", "All"], ["active", "Live"], ["draft", "Draft"], ["inactive", "Hidden"]].map(([k, l]) => <button key={k} type="button" onClick={() => setStatus(k)} className={`rounded-md px-2.5 py-1 text-[11px] font-bold transition ${status === k ? "bg-teal text-white" : "text-slate-600 hover:bg-slate-100"}`}>{l}</button>)}
        </div>
        <div className="ml-auto flex items-center gap-2">
          <span className="text-[11px] font-semibold text-slate-400">{rows.length} shown</span>
          <div className="flex overflow-hidden rounded-lg border border-slate-200">
            <button type="button" aria-label="Card view" onClick={() => setView("grid")} className={`grid h-7 w-8 place-items-center transition ${view === "grid" ? "bg-teal text-white" : "bg-white text-slate-500 hover:text-teal"}`}><LuLayoutGrid size={14} /></button>
            <button type="button" aria-label="List view" onClick={() => setView("list")} className={`grid h-7 w-8 place-items-center transition ${view === "list" ? "bg-teal text-white" : "bg-white text-slate-500 hover:text-teal"}`}><LuList size={14} /></button>
          </div>
        </div>
      </div>

      {/* content */}
      {loading ? <p className="rounded-xl border border-slate-200 bg-white p-10 text-center text-xs text-slate-400">Loading homepage content…</p>
        : rows.length === 0 ? (
          <div className="grid place-items-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
            <span className="grid h-12 w-12 place-items-center rounded-xl bg-slate-100 text-slate-500">{(() => { const I = META[type].icon; return <I size={26} />; })()}</span>
            <h3 className="mt-3 text-sm font-extrabold text-navy">{q || status !== "all" ? "Nothing matches your filters" : `No ${LABELS[type].toLowerCase()} yet`}</h3>
            <p className="mt-1 text-xs text-slate-500">{q || status !== "all" ? "Try clearing the search or status filter." : `Add your first ${singular(type).toLowerCase()} to show it on the homepage.`}</p>
            <button type="button" onClick={() => setEdit("new")} className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-3.5 py-2 text-xs font-extrabold text-white transition hover:bg-navy"><LuPlus size={14} />New {singular(type)}</button>
          </div>
        ) : view === "grid" ? (
          <div className={`grid gap-2.5 sm:grid-cols-2 ${type === "offer" ? "lg:grid-cols-3 xl:grid-cols-5" : "xl:grid-cols-4"}`}>
            {rows.map((item, i) => <ItemCard key={item.id} item={item} index={i} onEdit={() => setEdit(item)} onDelete={() => remove(item)} onToggle={() => toggle(item)} />)}
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white"><div className="flex items-center gap-1.5 border-b border-slate-100 px-4 py-2.5 text-xs font-semibold text-slate-500"><LuEye size={13} className="text-emerald-600" />{rows.length} {LABELS[type].toLowerCase()} · changes are published to the homepage immediately when Active</div><DataTable columns={cols} rows={rows} size={10} /></div>
        )}

      {edit && <Editor item={edit === "new" ? null : edit} type={type} onClose={() => setEdit(null)} onSaved={load} />}
    </div>
  );
}
