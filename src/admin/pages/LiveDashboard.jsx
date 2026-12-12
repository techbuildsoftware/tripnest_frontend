import { useEffect, useState } from "react";
import { LuCalendarCheck, LuCircleDollarSign, LuClipboardList, LuRefreshCw, LuUsers } from "react-icons/lu";
import { apiClient } from "../../crm/lib/api.js";
import { Card, PageHead, Btn } from "../ui.jsx";
import { thb } from "../store.js";

const metrics = [
  ["confirmedBookings", "Bookings", LuCalendarCheck, "teal"], ["totalQueries", "Enquiries", LuClipboardList, "sky"],
  ["totalPax", "Travellers", LuUsers, "amber"], ["revenue", "Revenue", LuCircleDollarSign, "violet"],
];

export default function LiveDashboard() {
  const [data, setData] = useState(null); const [error, setError] = useState("");
  const load = async () => { setError(""); try { setData((await apiClient.get("/dashboard")).data); } catch (e) { setError(e.message); } };
  useEffect(() => { load(); }, []);
  const summary = data?.summary || {};
  return <div><PageHead title="Dashboard" sub="Live operational data from bookings, customer enquiries and payments."><Btn sm onClick={load}><LuRefreshCw size={13} />Refresh</Btn></PageHead>{error && <p className="mb-3 rounded-lg bg-rose-50 p-3 text-xs font-semibold text-rose-600">{error}</p>}{!data ? <Card><p className="py-12 text-center text-xs text-slate-400">Loading live dashboard…</p></Card> : <><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{metrics.map(([key, label, Icon, tone]) => <Card key={key} className="relative overflow-hidden"><span className={`absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-xl bg-${tone}-50 text-${tone}-600`}><Icon size={18} /></span><p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{label}</p><p className="mt-2 text-2xl font-extrabold text-navy">{key === "revenue" ? thb(summary[key]) : Number(summary[key] || 0).toLocaleString("en-US")}</p>{key === "revenue" && <p className="mt-1 text-[11px] font-semibold text-slate-400">Paid {thb(summary.amountPaid)} · Due {thb(summary.amountLeft)}</p>}</Card>)}</div><div className="mt-3 grid gap-3 lg:grid-cols-2"><Card><h2 className="text-sm font-extrabold">Booking status</h2><div className="mt-4 space-y-2">{Object.entries(summary.bookingStatusCounts || {}).map(([status, count]) => <div key={status} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs"><span className="font-semibold text-slate-600">{status}</span><span className="font-extrabold text-navy">{count}</span></div>)}</div></Card><Card><h2 className="text-sm font-extrabold">Top direct customers</h2><div className="mt-4 space-y-2">{(data.topB2C || []).slice(0, 5).map((customer) => <div key={customer.name} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs"><span className="font-semibold text-slate-600">{customer.name}</span><span className="font-extrabold text-teal">{thb(customer.revenue)}</span></div>)}{!(data.topB2C || []).length && <p className="py-5 text-center text-xs text-slate-400">No direct customer bookings yet.</p>}</div></Card></div></>}</div>;
}
