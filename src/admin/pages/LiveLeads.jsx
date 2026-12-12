import { useEffect, useState } from "react";
import { LuRefreshCw } from "react-icons/lu";
import { apiClient } from "../../crm/lib/api.js";
import { Card, PageHead, Btn, DataTable, Badge, SearchBox } from "../ui.jsx";
import { dShort } from "../store.js";

export default function LiveLeads() {
  const [leads, setLeads] = useState([]); const [q, setQ] = useState(""); const [error, setError] = useState("");
  const load = async () => { setError(""); try { const result = await apiClient.get("/queries?limit=100&summary=false&sortBy=createdAt&sortDir=desc"); setLeads((result.data || []).filter((lead) => String(lead.leadSource || "").toLowerCase() === "website")); } catch (e) { setError(e.message); } };
  useEffect(() => { load(); }, []);
  const rows = leads.filter((lead) => !q || [lead.id, lead.contactPerson, lead.contactEmail, lead.queryTitle].some((value) => String(value || "").toLowerCase().includes(q.toLowerCase())));
  const cols = [
    { key: "id", label: "Lead", render: (lead) => <span className="font-extrabold text-teal">{lead.id}</span> }, { key: "contactPerson", label: "Customer", render: (lead) => <span className="font-bold">{lead.contactPerson}</span> },
    { key: "contactEmail", label: "Email", render: (lead) => <span className="text-slate-500">{lead.contactEmail}</span> }, { key: "queryTitle", label: "Request", render: (lead) => <span className="text-slate-600">{lead.queryTitle}</span> },
    { key: "queryDate", label: "Date", render: (lead) => lead.queryDate ? dShort(lead.queryDate) : "—" }, { key: "status", label: "Status", render: (lead) => <Badge tone={lead.status === "New" ? "amber" : "green"}>{lead.status}</Badge> },
  ];
  return <div><PageHead title="Website enquiries" sub="Quote and contact submissions from the public website."><Btn sm onClick={load}><LuRefreshCw size={13} />Refresh</Btn></PageHead>{error && <p className="mb-3 rounded-lg bg-rose-50 p-3 text-xs font-semibold text-rose-600">{error}</p>}<Card pad={false}><div className="border-b border-slate-100 px-4 py-2.5"><SearchBox value={q} onChange={setQ} placeholder="Search leads…" className="w-full sm:w-72" /></div><DataTable columns={cols} rows={rows} size={12} /></Card></div>;
}
