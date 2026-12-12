import { useEffect, useState } from "react";
import { LuRefreshCw } from "react-icons/lu";
import { apiClient } from "../../crm/lib/api.js";
import { Card, PageHead, Btn, DataTable, Badge, SearchBox } from "../ui.jsx";
import { thb, dShort } from "../store.js";

export default function LiveBookings() {
  const [bookings, setBookings] = useState([]); const [q, setQ] = useState(""); const [loading, setLoading] = useState(true); const [error, setError] = useState("");
  const load = async () => { setLoading(true); setError(""); try { const result = await apiClient.get("/bookings?limit=100&summary=false&sortBy=updatedAt&sortDir=desc"); setBookings(result.data || []); } catch (e) { setError(e.message); } finally { setLoading(false); } };
  useEffect(() => { load(); }, []);
  const rows = bookings.filter((b) => !q || [b.id, b.guestName, b.b2cName, b.contactEmail, b.title].some((value) => String(value || "").toLowerCase().includes(q.toLowerCase())));
  const cols = [
    { key: "id", label: "Reference", render: (b) => <span className="font-extrabold text-teal">{b.id}</span> },
    { key: "guestName", label: "Customer", render: (b) => <span className="font-bold">{b.b2cName || b.guestName || "—"}</span> },
    { key: "title", label: "Trip", render: (b) => <span className="block max-w-[300px] truncate text-slate-600">{b.title || b.packageType || b.destination || "—"}</span> },
    { key: "arrivalDate", label: "Travel", render: (b) => b.arrivalDate ? dShort(b.arrivalDate) : "—" },
    { key: "totalSelling", label: "Total", align: "right", render: (b) => <span className="font-extrabold">{thb(b.totalSelling)}</span> },
    { key: "status", label: "Status", render: (b) => <Badge tone={String(b.status).toLowerCase() === "pending" ? "amber" : "green"}>{b.status}</Badge> },
  ];
  return <div><PageHead title="Bookings" sub="Direct website bookings and CRM reservations share this operational list."><Btn sm onClick={load}><LuRefreshCw size={13} />Refresh</Btn></PageHead>{error && <p className="mb-3 rounded-lg bg-rose-50 p-3 text-xs font-semibold text-rose-600">{error}</p>}<Card pad={false}><div className="border-b border-slate-100 px-4 py-2.5"><SearchBox value={q} onChange={setQ} placeholder="Search booking or customer…" className="w-full sm:w-72" /></div>{loading ? <p className="p-8 text-center text-xs text-slate-400">Loading bookings…</p> : <DataTable columns={cols} rows={rows} size={10} />}</Card></div>;
}
