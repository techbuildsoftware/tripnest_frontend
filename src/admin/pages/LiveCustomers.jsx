import { useEffect, useMemo, useState } from "react";
import { LuEye, LuRefreshCw, LuSearch, LuMail, LuPhone, LuMapPin, LuCalendarDays, LuMessageCircle, LuInbox, LuClock, LuUsers, LuUserCheck, LuPlaneTakeoff, LuRepeat, LuWallet, LuDownload, LuArrowUp, LuArrowDown, LuX } from "react-icons/lu";
import { apiClient } from "../../crm/lib/api.js";
import { Badge, Btn, usePaged, Pager } from "../ui.jsx";
import { dShort, thb } from "../store.js";

const value = (item) => item || "—";
const initials = (name) => String(name || "C").split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join("").toUpperCase() || "C";
const isCancelled = (b) => String(b.status || "").toLowerCase() === "cancelled";
const stat = (list) => ({ count: list.filter((b) => !isCancelled(b)).length, spent: list.filter((b) => !isCancelled(b)).reduce((sum, b) => sum + Number(b.totalSelling || 0), 0) });
const tier = (spent, count) => (spent >= 150000 || count >= 5 ? ["Platinum", "slate"] : spent >= 50000 || count >= 3 ? ["Gold", "slate"] : count >= 1 ? ["Silver", "slate"] : ["New", "slate"]);

const SOFT = ["bg-teal/10 text-teal", "bg-sky-100 text-sky-700", "bg-amber-100 text-amber-700", "bg-violet-100 text-violet-700", "bg-rose-100 text-rose-600", "bg-emerald-100 text-emerald-700"];
const soft = (id) => SOFT[[...String(id || "x")].reduce((n, ch) => n + ch.charCodeAt(0), 0) % SOFT.length];
function Avatar({ customer, size = "h-9 w-9 text-[11.5px]" }) {
  return <span className={`grid shrink-0 place-items-center rounded-full font-extrabold ${size} ${soft(customer.id)}`}>{initials(customer.name)}</span>;
}

const MINI = { navy: "bg-navy/10 text-navy", teal: "bg-teal/10 text-teal", sky: "bg-sky-100 text-sky-700", violet: "bg-violet-100 text-violet-700", sun: "bg-amber-100 text-amber-700", rose: "bg-rose-100 text-rose-600" };
function Mini({ icon: I, tone, label, value, sub }) {
  return (
    <div className="flex min-w-0 items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-[0_1px_4px_rgba(19,35,79,.04)]">
      <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${MINI[tone]}`}><I size={15} /></span>
      <div className="min-w-0 leading-tight"><p className="truncate text-[10px] font-bold uppercase tracking-wider text-slate-400">{label}</p><p className="truncate text-[15px] font-extrabold text-navy">{value}</p>{sub && <p className="truncate text-[10px] text-slate-400">{sub}</p>}</div>
    </div>
  );
}

function InfoCard({ icon: I, tone, title, rows, className = "" }) {
  return (
    <section className={`min-w-0 rounded-xl border border-slate-200 bg-white ${className}`}>
      <h3 className="flex items-center gap-2 border-b border-slate-100 px-3 py-1.5 text-[10.5px] font-extrabold uppercase tracking-wider text-slate-500"><span className={`grid h-5 w-5 place-items-center rounded-md ${MINI[tone]}`}><I size={11} /></span>{title}</h3>
      <dl className="divide-y divide-slate-50 px-3">
        {rows.map(([label, content]) => <div key={label} className="flex items-baseline justify-between gap-3 py-1.5 text-[12px]"><dt className="shrink-0 font-semibold text-slate-400">{label}</dt><dd className="min-w-0 break-words text-right font-bold text-navy">{content || "—"}</dd></div>)}
      </dl>
    </section>
  );
}

function CustomerDetail({ customer, account, bookings, onClose }) {
  useEffect(() => {
    const k = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", k); document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", k); document.body.style.overflow = ""; };
  }, [onClose]);
  const { count, spent } = stat(bookings);
  const [tierName] = tier(spent, count);
  const sorted = [...bookings].sort((a, b) => String(b.arrivalDate || b.createdAt || "").localeCompare(String(a.arrivalDate || a.createdAt || "")));
  const phone = String(customer.phone || "").replace(/[^\d]/g, "");
  const act = "inline-flex h-8 items-center justify-center rounded-full bg-white/15 text-white ring-1 ring-white/25 transition hover:bg-white hover:text-navy";
  const active = customer.status !== "Inactive";
  return (
    <div className="fixed inset-0 z-[90] flex justify-end bg-navy/50 backdrop-blur-[2px]" onMouseDown={(e) => e.target === e.currentTarget && onClose()} role="dialog" aria-modal="true" aria-label={`Customer profile ${customer.name}`}>
      <aside className="flex h-full w-full max-w-[440px] animate-[slidein_.25s_ease] flex-col bg-slate-50 shadow-2xl">
        <header className="relative shrink-0 overflow-hidden bg-gradient-to-br from-navy via-[#173567] to-teal px-5 pb-4 pt-3 text-white">
          <div className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full bg-white/10" />
          <div className="relative flex items-center justify-between"><span className="text-[10.5px] font-bold uppercase tracking-[.18em] text-white/70">Customer profile</span><button type="button" onClick={onClose} aria-label="Close" className="grid h-7 w-7 place-items-center rounded-full text-white/80 transition hover:bg-white/15 hover:text-white"><LuX size={16} /></button></div>
          <div className="relative mt-2.5 flex items-center gap-3">
            <Avatar customer={customer} size="h-14 w-14 text-lg ring-4 ring-white/25" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-lg font-extrabold leading-tight">{customer.name}</p>
              <p className="text-[11px] text-white/70">{customer.id}{customer.city ? ` · ${customer.city}` : ""}</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold ring-1 ring-white/20">{account ? "Website account" : "CRM customer"}</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold ring-1 ring-white/20"><span className={`h-1.5 w-1.5 rounded-full ${active ? "bg-emerald-300" : "bg-slate-300"}`} />{customer.status || "Active"}</span>
                <span className="rounded-full bg-amber-300/90 px-2 py-0.5 text-[10px] font-extrabold text-navy">{tierName}</span>
              </div>
            </div>
          </div>
          <div className="relative mt-3 flex gap-2">
            {customer.email && <a href={`mailto:${customer.email}`} className={`${act} gap-1.5 px-3.5 text-[11px] font-bold`}><LuMail size={13} />Email</a>}
            {customer.phone && <a href={`tel:${customer.phone}`} className={`${act} gap-1.5 px-3.5 text-[11px] font-bold`}><LuPhone size={13} />Call</a>}
            {phone && <a href={`https://wa.me/${phone}`} target="_blank" rel="noreferrer" className={`${act} gap-1.5 px-3.5 text-[11px] font-bold`}><LuMessageCircle size={13} />WhatsApp</a>}
          </div>
        </header>

        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
          <div className="grid grid-cols-2 gap-2">
            <Mini icon={LuPlaneTakeoff} tone="sky" label="Bookings" value={count} sub={`${bookings.length} total`} />
            <Mini icon={LuWallet} tone="sun" label="Lifetime value" value={thb(spent)} sub="Excl. cancelled" />
          </div>

          <InfoCard icon={LuMail} tone="teal" title="Contact" rows={[["Email", customer.email], ["Phone", customer.phone]]} />
          <div className="grid grid-cols-2 gap-2">
            <InfoCard icon={LuMapPin} tone="sky" title="Location" rows={[["City", customer.city], ["Country", customer.country]]} />
            <InfoCard icon={LuUsers} tone="violet" title="Account" rows={[["Sales", customer.salesPerson], ["Sign-in", account?.lastLoginAt ? dShort(account.lastLoginAt) : "Never"]]} />
          </div>
          {customer.address && <InfoCard icon={LuMapPin} tone="navy" title="Address" rows={[["Address", customer.address]]} />}

          <section>
            <div className="mb-1.5 flex items-center justify-between"><h3 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">Booking history</h3><span className="rounded-full bg-white px-2 py-0.5 text-[10.5px] font-bold text-slate-500 ring-1 ring-slate-200">{bookings.length} total</span></div>
            {sorted.length ? (
              <div className="space-y-2">
                {sorted.map((booking) => {
                  const pending = String(booking.status).toLowerCase() === "pending";
                  return (
                    <div key={booking.id} className={`rounded-xl border border-slate-200 border-l-4 bg-white px-3 py-2 ${isCancelled(booking) ? "border-l-rose-400" : pending ? "border-l-amber-400" : "border-l-teal"}`}>
                      <div className="flex items-center justify-between gap-2"><p className="truncate text-[12.5px] font-extrabold text-navy">{booking.title || booking.packageType || booking.destination || "Booking"}</p><Badge tone={isCancelled(booking) ? "red" : pending ? "amber" : "green"}>{booking.status || "Pending"}</Badge></div>
                      <div className="mt-0.5 flex items-center justify-between text-[11px] text-slate-500"><span className="inline-flex items-center gap-1"><LuCalendarDays size={11} />{booking.arrivalDate ? dShort(booking.arrivalDate) : "Date TBC"} · {booking.id}</span><span className="text-[12px] font-extrabold text-navy">{thb(booking.totalSelling)}</span></div>
                    </div>
                  );
                })}
              </div>
            ) : <div className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-white py-5 text-slate-400"><LuInbox size={18} /><p className="text-xs font-semibold">No bookings yet.</p></div>}
          </section>
        </div>
      </aside>
    </div>
  );
}

export default function LiveCustomers() {
  const [customers, setCustomers] = useState([]); const [accounts, setAccounts] = useState([]); const [bookings, setBookings] = useState([]); const [q, setQ] = useState(""); const [filter, setFilter] = useState("all"); const [selected, setSelected] = useState(null); const [loading, setLoading] = useState(true); const [error, setError] = useState("");
  const load = async () => { setLoading(true); setError(""); try { const [b2c, users, bookingList] = await Promise.all([apiClient.get("/b2c?limit=100&summary=false"), apiClient.get("/users"), apiClient.get("/bookings?limit=100&summary=false&sortBy=updatedAt&sortDir=desc")]); setCustomers(b2c.data || []); setAccounts((users.data || []).filter((user) => user.role === "Customer")); setBookings(bookingList.data || []); } catch (e) { setError(e.message); } finally { setLoading(false); } };
  useEffect(() => { load(); }, []);

  const accountByCustomer = useMemo(() => new Map(accounts.map((account) => [account.customerId, account])), [accounts]);
  const bookingsByCustomer = useMemo(() => { const map = new Map(); bookings.forEach((b) => { if (!b.b2cId) return; map.set(b.b2cId, [...(map.get(b.b2cId) || []), b]); }); return map; }, [bookings]);
  const summaryOf = (c) => stat(bookingsByCustomer.get(c.id) || []);

  const totals = useMemo(() => {
    const per = customers.map((c) => summaryOf(c));
    return { all: customers.length, registered: customers.filter((c) => accountByCustomer.has(c.id)).length, travelling: per.filter((s) => s.count > 0).length, repeat: per.filter((s) => s.count > 1).length, value: per.reduce((n, s) => n + s.spent, 0) };
  }, [customers, accountByCustomer, bookingsByCustomer]); // eslint-disable-line react-hooks/exhaustive-deps

  const rows = customers
    .filter((c) => !q || [c.name, c.email, c.phone, c.city, c.id].some((item) => String(item || "").toLowerCase().includes(q.toLowerCase())))
    .filter((c) => filter === "all" || (filter === "registered" && accountByCustomer.has(c.id)) || (filter === "crm" && !accountByCustomer.has(c.id)) || (filter === "booked" && summaryOf(c).count > 0));
  const selectedBookings = selected ? bookingsByCustomer.get(selected.id) || [] : [];

  const [sort, setSort] = useState({ key: "name", dir: 1 });
  const sorters = { name: (c) => String(c.name || "").toLowerCase(), bookings: (c) => summaryOf(c).count, value: (c) => summaryOf(c).spent };
  const sorted = [...rows].sort((x, y) => { const f = sorters[sort.key]; if (!f) return 0; const a = f(x), b = f(y); return (a > b ? 1 : a < b ? -1 : 0) * sort.dir; });
  const pg = usePaged(sorted, 10);
  const toggleSort = (key) => setSort((cur) => (cur.key === key ? { key, dir: -cur.dir } : { key, dir: key === "name" ? 1 : -1 }));
  const exportCsv = () => {
    const head = ["ID", "Name", "Email", "Phone", "City", "Country", "Status", "Bookings", "Lifetime value"];
    const lines = [head, ...sorted.map((c) => { const s2 = summaryOf(c); return [c.id, c.name, c.email, c.phone, c.city, c.country, c.status || "Active", s2.count, s2.spent]; })];
    const csv = lines.map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a"); a.href = url; a.download = "customers.csv"; a.click(); URL.revokeObjectURL(url);
  };
  const cols = [
    { key: "name", label: "Customer", sort: "name" }, { key: "email", label: "Email" }, { key: "phone", label: "Phone" }, { key: "city", label: "City" }, { key: "country", label: "Country" },
    { key: "account", label: "Account" }, { key: "bookings", label: "Bookings", sort: "bookings", right: true }, { key: "value", label: "Lifetime value", sort: "value", right: true }, { key: "status", label: "Status" }, { key: "act", label: "" },
  ];
  const cell = "px-3 py-1.5 align-middle";

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-extrabold leading-tight text-navy">Customer master <span className="rounded-full bg-teal/10 px-2.5 py-0.5 text-xs font-bold text-teal">{totals.all}</span></h1>
          <p className="mt-0.5 text-xs text-slate-500">Everyone you've quoted or booked — contact details, website account and booking history in one place.</p>
        </div>
        <div className="flex items-center gap-2">
          <Btn onClick={exportCsv}><LuDownload size={13} />Export CSV</Btn>
          <Btn v="primary" onClick={load}><LuRefreshCw size={13} className={loading ? "animate-spin" : ""} />Refresh</Btn>
        </div>
      </div>

      {error && <p className="rounded-lg bg-rose-50 p-3 text-xs font-semibold text-rose-600">{error}</p>}

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-5">
        <Mini icon={LuUsers} tone="navy" label="Customers" value={totals.all} sub={"In customer master"} />
        <Mini icon={LuUserCheck} tone="teal" label="Website accounts" value={totals.registered} sub={totals.all ? `${Math.round((totals.registered / totals.all) * 100)}% registered online` : "—"} />
        <Mini icon={LuPlaneTakeoff} tone="sky" label="With bookings" value={totals.travelling} sub={"At least 1 trip"} />
        <Mini icon={LuRepeat} tone="violet" label="Repeat guests" value={totals.repeat} sub={"2 or more trips"} />
        <Mini icon={LuWallet} tone="sun" label="Lifetime value" value={thb(totals.value)} sub={"Excluding cancelled"} />
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_2px_10px_rgba(19,35,79,.05)]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
          <div className="relative w-full sm:w-80"><LuSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, email, phone or ID…" aria-label="Search customers" className="w-full rounded-full border border-slate-200 bg-slate-50 py-2 pl-9 pr-4 text-xs text-navy outline-none transition placeholder:text-slate-400 focus:border-teal focus:bg-white focus:ring-4 focus:ring-teal/10" /></div>
          <div className="flex flex-wrap gap-1.5">
            {[["all", "All", totals.all], ["registered", "Registered", totals.registered], ["crm", "CRM only", totals.all - totals.registered], ["booked", "With bookings", totals.travelling]].map(([k, l, n]) => <button key={k} type="button" onClick={() => setFilter(k)} className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11.5px] font-bold transition ${filter === k ? "bg-teal text-white shadow-sm" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>{l}<span className={`rounded-full px-1.5 text-[10px] ${filter === k ? "bg-white/25" : "bg-white text-slate-500"}`}>{n}</span></button>)}
          </div>
        </div>

        {loading ? <p className="p-12 text-center text-xs text-slate-400">Loading customers…</p> : (
          <div className="overflow-x-auto">
            <table data-sortable="false" className="w-full min-w-[980px] border-collapse text-left text-[12.5px]">
              <thead>
                <tr className="bg-slate-50 text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                  {cols.map((c) => (
                    <th key={c.key} className={`whitespace-nowrap px-3 py-2.5 first:pl-5 last:pr-5 ${c.right ? "text-right" : ""}`}>
                      {c.sort ? <button type="button" onClick={() => toggleSort(c.sort)} className={`inline-flex items-center gap-1 uppercase transition hover:text-navy ${sort.key === c.sort ? "text-navy" : ""}`}>{c.label}{sort.key === c.sort && (sort.dir === 1 ? <LuArrowUp size={11} /> : <LuArrowDown size={11} />)}</button> : c.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pg.slice.map((c) => {
                  const s2 = summaryOf(c); const reg = accountByCustomer.has(c.id); const active = c.status === "Active" || !c.status;
                  return (
                    <tr key={c.id} onClick={() => setSelected(c)} className="group cursor-pointer transition hover:bg-teal/[.04]">
                      <td className={`${cell} pl-5`}><span className="flex items-center gap-3"><Avatar customer={c} size="h-8 w-8 text-[11px]" /><span className="min-w-0"><span className="block max-w-[180px] truncate font-bold text-navy">{c.name}</span><span className="block text-[10.5px] font-semibold text-slate-400">{c.id}</span></span></span></td>
                      <td className={cell}><span className="block max-w-[210px] truncate text-slate-600">{value(c.email)}</span></td>
                      <td className={`${cell} whitespace-nowrap text-slate-600`}>{value(c.phone)}</td>
                      <td className={`${cell} text-slate-600`}>{value(c.city)}</td>
                      <td className={`${cell} text-slate-600`}>{value(c.country)}</td>
                      <td className={cell}><span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${reg ? "bg-teal/10 text-teal" : "bg-slate-100 text-slate-500"}`}>{reg ? "Registered" : "CRM customer"}</span></td>
                      <td className={`${cell} text-right`}>{s2.count ? <span className="inline-grid min-w-[26px] place-items-center rounded-full bg-sky-50 px-2 py-0.5 text-[11.5px] font-extrabold text-sky-700">{s2.count}</span> : <span className="text-slate-300">0</span>}</td>
                      <td className={`${cell} text-right`}>{s2.spent ? <span className="font-extrabold text-navy">{thb(s2.spent)}</span> : <span className="text-slate-300">—</span>}</td>
                      <td className={cell}><span className={`inline-flex items-center gap-1.5 text-[11.5px] font-bold ${active ? "text-emerald-700" : "text-slate-500"}`}><span className={`h-1.5 w-1.5 rounded-full ${active ? "bg-emerald-500" : "bg-slate-400"}`} />{c.status || "Active"}</span></td>
                      <td className={`${cell} pr-5 text-right`}><span className="inline-grid h-7 w-7 place-items-center rounded-full border border-slate-200 text-slate-500 transition group-hover:border-teal group-hover:bg-teal group-hover:text-white"><LuEye size={14} /></span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {!rows.length && <div className="grid place-items-center gap-1 py-14 text-slate-400"><LuInbox size={28} /><p className="text-xs font-semibold">No customers match your search</p></div>}
          </div>
        )}
        <Pager pg={pg} />
      </section>

      {selected && <CustomerDetail customer={selected} account={accountByCustomer.get(selected.id)} bookings={selectedBookings} onClose={() => setSelected(null)} />}
    </div>
  );
}
