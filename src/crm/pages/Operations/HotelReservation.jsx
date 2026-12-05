import React, { useMemo, useState } from "react";
import { ExternalLink, RefreshCw, Search, Bed, Download, LayoutDashboard, SlidersHorizontal, Plus, Eye, CheckCircle, Clock3, XCircle, Users, TrendingUp, MoreVertical, FileText, MapPin } from "lucide-react";
import toast from "react-hot-toast";
import { downloadExcelTable } from "../../lib/exportTable";
import { useNavigate } from "react-router-dom";
import { useApp } from "../../context/AppContext";
import {
  bookingInvoicePaymentState,
  bookingPaymentLines,
  linePaymentState,
} from "../../lib/bookingPayments";
import { formatDate } from "../../lib/date";
import DateInput from "../../components/ui/DateInput";
import StatTile from "../../components/ui/StatTile";
import MiniBars from "../../components/ui/MiniBars";

const RESERVATION_STATUSES = [
  "Pending",
  "Requested",
  "Confirmed",
  "On Hold",
  "Cancelled",
];
const COL_KEYS = ["check","query","guest","pax","hotel","stay","room","paxs","supplier","confirm","status","payment","voucher","profit","action"];
const COLUMN_OPTIONS = [
  ["query", "Query / Booking ID"], ["guest", "Guest Name"], ["pax", "Pax"], ["hotel", "Hotel / Details"],
  ["stay", "Stay Details"], ["room", "Room & Meal"], ["paxs", "Room Pax"], ["supplier", "Supplier"],
  ["confirm", "Confirmation"], ["status", "Booking Status"], ["payment", "Payment Status"],
  ["voucher", "Voucher"], ["profit", "Profit (THB)"], ["action", "Action"],
];
const EXPORTABLE = {
  query: ["Query ID", (r) => r.booking.queryId || r.booking.id],
  booking: ["Booking ID", (r) => r.booking.id],
  guest: ["Guest Name", (r) => r.booking.guestName || ""],
  pax: ["Pax", (r) => Number(r.booking.adults || 0) + Number(r.booking.children || 0)],
  hotel: ["Hotel", (r) => r.hotel.name || r.hotel.hotel || ""],
  stay: ["Check In - Check Out", (r) => `${r.checkIn} to ${r.checkOut} (${r.nights.length} nights)`],
  room: ["Room & Meal", (r) => `${r.hotel.roomType || ""} ${r.hotel.mealPlan || r.hotel.boardBasis || ""}`.trim()],
  paxs: ["Room Pax", (r) => roomLines(r.hotel, r.booking).join(" + ")],
  supplier: ["Supplier", (r) => r.hotel.supplierName || r.hotel.supplier || ""],
  confirm: ["Confirmation No", (r) => r.hotel.confirmationNo || r.hotel.confirmationNumber || ""],
  status: ["Booking Status", (r) => r.status],
  payment: ["Payment Status", (r) => (r.clientPayment.remaining > 0 ? (r.clientPayment.paid > 0 ? "Part Paid" : "Pending") : "Paid")],
  profit: ["Profit (THB)", (r) => Number(r.payment.grossProfit || 0)],
};
const inputClass =
  "h-8 min-w-28 rounded-lg border border-slate-300 bg-white px-2 text-xs outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100";
const dateOnly = (value) => String(value || "").slice(0, 10);
const attachmentUrl = (value) => {
  if (!value) return "";
  if (typeof value === "string") return value.trim();
  if (Array.isArray(value)) return value.map(attachmentUrl).find(Boolean) || "";
  return attachmentUrl(value.url || value.secureUrl || value.secure_url || value.imageUrl || value.src || value.path);
};
const hotelImageFor = (hotel = {}, hotelMasters = []) => {
  const id = hotel.hotelId || hotel.masterId || hotel.id;
  const name = String(hotel.name || hotel.hotel || hotel.hotelName || "").trim().toLowerCase();
  const master = hotelMasters.find((item) => String(item.id || item._id || "") === String(id || ""))
    || hotelMasters.find((item) => String(item.name || item.hotel || "").trim().toLowerCase() === name);
  return attachmentUrl([
    master?.hotelImage, master?.image, master?.imageUrl, master?.images,
    hotel.hotelImage, hotel.image, hotel.imageUrl, hotel.images,
  ]);
};
// Keep this aligned with paymentLineKey('hotel', hotel, index) so that a stay
// without a persisted id still resolves to its live supplier-payment ledger.
const hotelKey = (hotel, index) => hotel.id || String(index);
const roomText = (hotel, booking) => {
  const allocation =
    hotel.roomAllocation ||
    (hotel.rooms && typeof hotel.rooms === "object" ? hotel.rooms : {});
  const labels = [
    ["sgl", "SGL"],
    ["dbl", "DBL"],
    ["adultExtraBed", "Extra Bed"],
    ["cwb", "CWB"],
    ["cnb", "CNB"],
    ["inf", "Infant"],
  ];
  const parts = labels
    .filter(([field]) => Number(allocation?.[field] || 0) > 0)
    .map(([field, label]) => `${Number(allocation[field])} ${label}`);
  if (parts.length) return parts.join(" + ");
  const rooms = Number(
    hotel.roomsRequired || hotel.rooms || booking.rooms || 0,
  );
  return rooms > 0
    ? `${rooms} Room${rooms === 1 ? "" : "s"}`
    : "Room allocation on request";
};
const roomLines = (hotel = {}, booking = {}) => {
  const has = (a) => a && typeof a === "object" && Object.values(a).some((v) => Number(v || 0) > 0);
  const allocation = [hotel.roomAllocation, hotel.rooms, booking.roomAllocation].find(has) || {};
  const labels = [["sgl", "Single (s)"], ["dbl", "Double (s)"], ["adultExtraBed", "Extra Bed (s)"], ["cwb", "CWB"], ["cnb", "CNB"], ["inf", "Infant (s)"]];
  const lines = labels.filter(([f]) => Number(allocation[f] || 0) > 0).map(([f, l]) => `${Number(allocation[f])} ${l}`);
  if (lines.length) return lines;
  const n = Number(hotel.roomsRequired || (typeof hotel.rooms !== "object" && hotel.rooms) || booking.rooms || 0);
  return [n > 0 ? `${n} Room${n === 1 ? "" : "s"}` : "On request"];
};
const statusStyle = (status) =>
  status === "Confirmed"
    ? "bg-emerald-100 text-emerald-700"
    : status === "Cancelled"
      ? "bg-red-100 text-red-700"
      : status === "On Hold"
        ? "bg-violet-100 text-violet-700"
        : "bg-amber-100 text-amber-700";
const paymentStyle = (status) =>
  status === "Paid"
    ? "bg-emerald-100 text-emerald-700"
    : status === "Part Paid"
      ? "bg-blue-100 text-blue-700"
      : "bg-amber-100 text-amber-700";
const reservationStatusFor = (hotel = {}) => {
  const saved = hotel.reservationStatus || hotel.status || "Pending";
  return ({ Confirm: "Confirmed", Cancel: "Cancelled" })[saved] || saved;
};
const ORDINAL = (number) =>
  `${number}${number % 10 === 1 && number % 100 !== 11 ? "st" : number % 10 === 2 && number % 100 !== 12 ? "nd" : number % 10 === 3 && number % 100 !== 13 ? "rd" : "th"}`;
function nightsFor(checkIn, checkOut, fallback = 0) {
  const start = dateOnly(checkIn);
  const end = dateOnly(checkOut);
  const dates = [];
  if (start && end) {
    const cursor = new Date(`${start}T00:00:00`);
    const final = new Date(`${end}T00:00:00`);
    while (cursor < final && dates.length < 60) {
      dates.push(cursor.toISOString().slice(0, 10));
      cursor.setDate(cursor.getDate() + 1);
    }
  }
  if (!dates.length && start)
    return Array.from(
      { length: Math.max(1, Number(fallback || 1)) },
      (_, index) => {
        const date = new Date(`${start}T00:00:00`);
        date.setDate(date.getDate() + index);
        return date.toISOString().slice(0, 10);
      },
    );
  return dates;
}

export default function HotelReservation() {
  const navigate = useNavigate();
  const { bookings, hotels, updateBooking, refreshData } = useApp();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [colsOpen, setColsOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [addSearch, setAddSearch] = useState("");
  const [visibleCols, setVisibleCols] = useState(() => COLUMN_OPTIONS.map(([k]) => k));
  const toggleCol = (key) => setVisibleCols((cols) => (cols.includes(key) ? cols.filter((k) => k !== key) : [...cols, key]));
  const hiddenCss = COLUMN_OPTIONS.filter(([k]) => !visibleCols.includes(k)).map(([k]) => `[data-col="${k}"]`).join(",");
  const exportCsv = () => {
    const keys = COLUMN_OPTIONS.map(([k]) => k).filter((k) => visibleCols.includes(k) && EXPORTABLE[k]);
    if (visibleCols.includes("query")) keys.splice(keys.indexOf("query") + 1, 0, "booking");
    if (!keys.length) return toast.error("Select at least one column to export.");
    if (!rows.length) return toast.error("No hotel bookings to export.");
    downloadExcelTable({
      filename: `hotel-reservations-${new Date().toISOString().slice(0, 10)}`,
      head: keys.map((k) => EXPORTABLE[k][0]),
      rows: rows.map((r) => keys.map((k) => EXPORTABLE[k][1](r))),
    });
    toast.success(`Exported ${rows.length} rows.`);
  };
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [companyFilter, setCompanyFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [savingKey, setSavingKey] = useState("");
  const rows = useMemo(
    () =>
      bookings
        .flatMap((booking) => {
          const lines = bookingPaymentLines(booking);
          const clientPayment = bookingInvoicePaymentState(booking);
          return (booking.hotels || []).map((hotel, index) => {
            const key = hotelKey(hotel, index);
            const line = lines.find((item) => item.key === `hotel:${key}`);
            const payment = line
              ? linePaymentState(booking, line)
              : { supplierRemaining: 0, supplierPaid: 0, grossProfit: 0 };
            const checkIn = dateOnly(hotel.checkIn || booking.arrivalDate);
            const checkOut = dateOnly(hotel.checkOut || booking.departureDate);
            return {
              booking,
              hotel,
              index,
              key,
              payment,
              clientPayment,
              checkIn,
              checkOut,
              nights: nightsFor(checkIn, checkOut, hotel.nights),
              status: reservationStatusFor(hotel),
              imageUrl: hotelImageFor(hotel, hotels || []),
            };
          });
        })
        .filter((row) => {
          const haystack = [
            row.booking.id,
            row.booking.queryId,
            row.booking.guestName,
            row.hotel.name,
            row.hotel.hotel,
            row.hotel.supplier,
            row.hotel.supplierName,
          ]
            .join(" ")
            .toLowerCase();
          const company = row.booking.company || "TripNest";
          return (
            (!fromDate || row.checkIn >= fromDate) &&
            (!toDate || row.checkIn <= toDate) &&
            (!search || haystack.includes(search.toLowerCase())) &&
            (statusFilter === "All" || row.status === statusFilter) &&
            (companyFilter === "All" || company === companyFilter)
          );
        }),
    [bookings, hotels, fromDate, toDate, statusFilter, companyFilter, search],
  );
  const companies = useMemo(
    () => [
      ...new Set(bookings.map((booking) => booking.company).filter(Boolean)),
    ],
    [bookings],
  );
  const saveHotel = async (row, patch) => {
    const key = `${row.booking.id}:${row.key}`;
    setSavingKey(key);
    try {
      const hotels = (row.booking.hotels || []).map((hotel, index) =>
        index === row.index ? { ...hotel, ...patch } : hotel,
      );
      await updateBooking(row.booking.id, {
        ...row.booking,
        hotels,
        activityLog: [
          {
            date: new Date().toISOString(),
            action: `Hotel reservation updated: ${row.hotel.name || row.hotel.hotel || "Hotel"}`,
            user: "Operations",
          },
          ...(row.booking.activityLog || []),
        ],
      });
      toast.success("Hotel reservation saved.");
    } catch (error) {
      toast.error(error.message);
    } finally {
      setSavingKey("");
    }
  };
  const clearFilters = () => {
    setFromDate("");
    setToDate("");
    setStatusFilter("All");
    setCompanyFilter("All");
    setSearch("");
  };
  return (
    <div className="flex flex-col h-full overflow-y-auto lg:overflow-hidden bg-slate-50">
      {/* ── Page Header ── */}
      <div className="flex flex-col shrink-0 gap-2 px-3 sm:px-5 pt-3 sm:pt-4 pb-2.5 bg-white border-b border-slate-200">
        <div className="flex items-center sm:items-start justify-between gap-2 sm:gap-3">
          <div className="min-w-0 flex items-center gap-3">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-[#0e8a85]/10 border border-[#0e8a85]/25 text-[#0e8a85]"><Bed className="h-5 w-5" /></div>
            <div className="min-w-0">
              <h1 className="truncate text-[17px] font-extrabold leading-tight tracking-tight text-[#13234f]">Hotel Reservation</h1>
              <p className="hidden sm:block text-xs text-slate-500 mt-0.5">Manage hotel bookings, room allocation, confirmation, payment and operations.</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button type="button" onClick={() => setFiltersOpen(o => !o)} aria-expanded={filtersOpen} className={`flex items-center gap-1.5 h-8 px-2.5 rounded-lg border text-xs font-bold ${filtersOpen ? "bg-blue-50 border-blue-300 text-blue-700" : "bg-slate-50 border-slate-200 text-slate-700"}`}><SlidersHorizontal className="h-3.5 w-3.5" /></button>
            <button type="button" onClick={() => refreshData(["bookings"])} className="flex items-center gap-1.5 h-8 px-2.5 sm:px-3 rounded-lg bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold hover:bg-slate-100 transition-colors shadow-sm">
              <RefreshCw className="h-3.5 w-3.5" /> <span className="hidden min-[480px]:inline">Save</span>
            </button>
            <button type="button" onClick={exportCsv} className="flex items-center gap-1.5 h-8 px-2.5 sm:px-3 rounded-lg bg-slate-50 text-slate-700 text-xs font-bold border border-slate-200 hover:bg-slate-100 transition-colors shadow-sm">
              <Download className="h-3.5 w-3.5" /> <span className="hidden min-[480px]:inline">Export</span>
            </button>
            <div className="relative">
              <button type="button" onClick={() => setColsOpen((o) => !o)} aria-expanded={colsOpen} className="flex items-center gap-1.5 h-8 px-2.5 sm:px-3 rounded-lg bg-slate-50 text-slate-700 text-xs font-bold border border-slate-200 hover:bg-slate-100 transition-colors shadow-sm">
                <LayoutDashboard className="h-3.5 w-3.5" /> <span className="hidden min-[480px]:inline">Columns</span>
              </button>
              {colsOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setColsOpen(false)} />
                  <div className="absolute right-0 top-9 z-50 w-60 max-w-[calc(100vw-1.5rem)] rounded-xl border border-slate-300 bg-white p-2 shadow-xl">
                    <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-2">
                      <button type="button" onClick={() => setVisibleCols(COLUMN_OPTIONS.map(([k]) => k))} className="flex-1 h-7 rounded-lg bg-blue-600 text-white text-[11px] font-bold hover:bg-blue-700">Select all</button>
                      <button type="button" onClick={() => setVisibleCols([])} className="flex-1 h-7 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-bold hover:bg-slate-200">Clear all</button>
                    </div>
                    <div className="mt-1 max-h-72 overflow-y-auto">
                      {COLUMN_OPTIONS.map(([key, label]) => (
                        <label key={key} className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                          <input type="checkbox" checked={visibleCols.includes(key)} onChange={() => toggleCol(key)} className="rounded border-slate-300" />
                          {label}
                        </label>
                      ))}
                    </div>
                    <div className="mt-1 border-t border-slate-200 pt-1.5 text-[10px] text-slate-500">Selected columns show in the table and are used for Export.</div>
                  </div>
                </>
              )}
            </div>
            <button type="button" onClick={() => setAddOpen(true)} className="flex items-center gap-1.5 h-8 px-2.5 sm:px-3 rounded-lg bg-gradient-to-r from-[#173567] to-[#0e8a85] text-white text-xs font-extrabold shadow-sm hover:opacity-95">
              <Plus className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Add Hotel Booking</span><span className="sm:hidden">Add</span>
            </button>
          </div>
        </div>

        {/* ── Filter Bar ── */}
        <div className={`${filtersOpen ? "grid sm:flex" : "hidden"} grid-cols-2 sm:flex-wrap items-center gap-1.5 sm:rounded-xl sm:border sm:border-slate-300 sm:bg-slate-50 sm:p-2 [&>*]:min-w-0 max-sm:[&_input]:!w-full max-sm:[&_select]:!w-full`}>
          <div className="sm:w-[128px]"><DateInput ariaLabel="Start date" value={fromDate} onChange={setFromDate} className={`${inputClass} w-full`} compact /></div>
          <div className="sm:w-[128px]"><DateInput ariaLabel="End date" value={toDate} onChange={setToDate} className={`${inputClass} w-full`} compact /></div>
          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className={`${inputClass} w-[130px]`}>
            <option>All Status</option>
            {RESERVATION_STATUSES.map(status => <option key={status}>{status}</option>)}
          </select>
          <select value={companyFilter} onChange={e => setCompanyFilter(e.target.value)} className={`${inputClass} w-[130px]`}>
            <option>All Company</option>
            {companies.map(company => <option key={company}>{company}</option>)}
          </select>
          <select className={`${inputClass} w-[130px] max-sm:col-span-2`}>
             <option>All Hotels</option>
          </select>
          <label className="relative sm:min-w-64 sm:flex-1 col-span-2">
            <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search hotel, booking, guest, query..." className={`${inputClass} w-full pl-8`} />
          </label>
          <button type="button" onClick={() => refreshData(["bookings"])} className="h-7 px-4 rounded-lg bg-blue-600 max-sm:w-full text-white text-xs font-bold hover:bg-blue-700 transition-colors inline-flex items-center justify-center gap-1">
            <Search className="h-3 w-3" /> Search
          </button>
          <button type="button" onClick={clearFilters} className="h-7 px-4 rounded-lg bg-slate-100 max-sm:w-full text-slate-600 text-xs font-semibold hover:bg-slate-200 transition-colors">
            Reset
          </button>
        </div>
      </div>

      {/* ── Status tabs ── */}
      <div className="flex shrink-0 items-center gap-1 overflow-x-auto border-b border-slate-200 bg-white px-3 py-1.5 sm:px-5 [scrollbar-width:none]">
        {[['All Status', 'All', rows.length], ...RESERVATION_STATUSES.map((st) => [st, st, rows.filter(r => r.status === st).length])].map(([val, label, n]) => (
          <button key={val} type="button" onClick={() => setStatusFilter(val)} className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-bold ${statusFilter === val ? 'bg-[#13234f] text-white' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}>{label}<span className={`rounded-full px-1.5 text-[10px] ${statusFilter === val ? 'bg-white/20' : 'bg-white'}`}>{n}</span></button>
        ))}
        <span className="ml-auto hidden shrink-0 gap-3 pl-3 text-[11px] font-semibold text-slate-500 md:flex">
          <span>{rows.reduce((n, r) => n + Number(r.booking.adults || 0) + Number(r.booking.children || 0), 0)} guests</span>
          <span>Profit <b className="text-[#0e8a85]">THB {rows.reduce((n, r) => n + Number(r.payment.grossProfit || 0), 0).toLocaleString()}</b></span>
        </span>
      </div>

      {hiddenCss && <style>{`${hiddenCss}{display:none}`}</style>}
      {addOpen && (() => {
        const q = addSearch.toLowerCase();
        const matches = bookings.filter((b) => [b.id, b.queryId, b.guestName].join(" ").toLowerCase().includes(q));
        const initials = (name) => String(name || "G").replace(/^(mr|mrs|ms|miss|dr)\.?\s+/i, "").split(/\s+/).slice(0, 2).map((w) => w[0] || "").join("").toUpperCase();
        return (
        <div className="as-drawer fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-[4px] p-2 backdrop-blur-[4px]" onClick={() => setAddOpen(false)}>
          <div className="flex max-h-[min(72dvh,calc(100dvh-1rem))] w-[calc(100vw-1rem)] max-w-xl flex-col overflow-hidden rounded-2xl border border-slate-300 bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="shrink-0 bg-gradient-to-r from-[#13234f] to-[#173567] px-3 py-2.5 text-white">
              <div className="flex items-center gap-2.5">
                <div className="grid h-9 w-9 shrink-0 place-items-center rounded-2xl bg-[#0e8a85]/10 border border-[#0e8a85]/25 text-[#0e8a85]"><Bed className="h-[18px] w-[18px]" /></div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-extrabold leading-tight">Add Hotel Booking</div>
                  <div className="text-[10px] font-medium text-white/65">Select a booking to add a hotel stay</div>
                </div>
                <span className="shrink-0 rounded-full border border-slate-300 bg-white px-2 py-0.5 text-[10px] font-bold text-slate-600">{matches.length} bookings</span>
                <button type="button" onClick={() => setAddOpen(false)} aria-label="Close" className="grid h-7 w-7 shrink-0 place-items-center rounded-lg border border-slate-300 bg-white text-base font-bold leading-none text-slate-500 hover:bg-slate-100">×</button>
              </div>
              <label className="relative mt-2 block">
                <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
                <input autoFocus value={addSearch} onChange={(e) => setAddSearch(e.target.value)} placeholder="Search booking, guest, query..." className={`${inputClass} w-full pl-8`} />
              </label>
            </div>
            <div className="min-h-0 flex-1 overflow-auto">
              <table className="w-full text-xs">
                <thead className="sticky top-0 z-10 bg-[#eef3f9] text-[#475b7a] text-left text-[9px] font-extrabold uppercase tracking-wider">
                  <tr><th className="px-3 py-1.5">Guest</th><th className="px-2 py-1.5 whitespace-nowrap">Query ID</th><th className="px-2 py-1.5 whitespace-nowrap">Arrival</th><th className="px-3 py-1.5 text-right">Add</th></tr>
                </thead>
                <tbody className="[&>tr>td]:border-b [&>tr>td]:border-slate-200">
                  {matches.slice(0, 100).map((b, i) => (
                    <tr key={b.id} onClick={() => navigate(`/app/bookings/${b.id}?tab=Hotels`)} className={`group cursor-pointer hover:bg-blue-50 ${i % 2 ? "bg-slate-50" : "bg-white"}`}>
                      <td className="px-3 py-1.5">
                        <div className="flex items-center gap-2">
                          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-indigo-200 bg-indigo-50 text-[9px] font-extrabold text-indigo-700">{initials(b.guestName)}</span>
                          <span className="max-w-[170px] truncate font-bold text-slate-800">{b.guestName || "Guest"}</span>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-2 py-1.5"><span className="rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600">{b.queryId || b.id}</span></td>
                      <td className="whitespace-nowrap px-2 py-1.5 text-[11px] font-medium text-slate-600">{formatDate(b.arrivalDate)}</td>
                      <td className="px-3 py-1.5 text-right"><span className="ml-auto grid h-6 w-6 place-items-center rounded-full bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200 transition-colors group-hover:bg-emerald-600 group-hover:text-white"><Plus className="h-3.5 w-3.5" /></span></td>
                    </tr>
                  ))}
                  {!matches.length && <tr><td colSpan="4" className="p-8 text-center text-slate-400">No bookings found.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </div>
        );
      })()}

      {/* ── Reservations table ── */}
      <div className="flex-none p-3 sm:p-4 lg:flex-1 lg:overflow-auto">
        {rows.length > 0 ? (
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full min-w-[1500px] border-collapse text-left">
              <thead>
                <tr className="bg-[#eef3f9] text-[10px] font-bold uppercase tracking-wider text-[#475b7a]">
                  <th data-col="query" className="px-3 py-2.5">Query ID</th>
                  <th data-col="guest" className="px-3 py-2.5">Guest</th>
                  <th data-col="pax" className="px-2 py-2.5 text-center">Pax</th>
                  <th data-col="hotel" className="px-3 py-2.5">Hotel</th>
                  <th data-col="stay" className="px-3 py-2.5">Check-in → Out</th>
                  <th data-col="room" className="px-3 py-2.5">Room · Meal</th>
                  <th data-col="paxs" className="px-3 py-2.5">Room pax</th>
                  <th data-col="supplier" className="px-3 py-2.5">Supplier</th>
                  <th data-col="confirm" className="px-3 py-2.5">Conf. no</th>
                  <th data-col="status" className="px-2 py-2.5">Status</th>
                  <th data-col="payment" className="px-3 py-2.5">Payment</th>
                  <th data-col="profit" className="px-3 py-2.5 text-right">Profit</th>
                  <th data-col="action" className="px-2 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, ri) => {
                  const hotel = row.hotel;
                  const hotelName = hotel.name || hotel.hotel || "Hotel";
                  const bookingStatus = row.clientPayment.remaining > 0 ? (row.clientPayment.paid > 0 ? "Part Paid" : "Pending") : "Paid";
                  const supplierDone = row.payment.supplierRemaining <= 0;
                  const busy = savingKey === `${row.booking.id}:${row.key}`;
                  const pax = Number(row.booking.adults || 0) + Number(row.booking.children || 0);
                  const nights = row.nights.length;
                  return (
                    <tr key={`${row.booking.id}-${row.key}`} className={`hv-row border-t border-slate-100 align-middle hover:bg-[#e9f6f5] ${ri % 2 ? 'bg-[#f9fbfd]' : 'bg-white'} ${busy ? 'opacity-60' : ''}`}>
                      <td data-col="query" className="whitespace-nowrap px-3 py-1.5 font-mono text-[10.5px] font-bold text-[#0e8a85]">{row.booking.queryId || row.booking.id}</td>
                      <td data-col="guest" className="whitespace-nowrap px-3 py-1.5 text-[12px] font-bold text-[#13234f]">{row.booking.guestName || "Guest"}</td>
                      <td data-col="pax" className="px-2 py-1.5 text-center text-[11.5px] font-semibold text-slate-600">{pax}</td>
                      <td data-col="hotel" className="max-w-[240px] px-3 py-1.5">
                        <div className="flex items-center gap-2">
                          <div className="h-8 w-11 shrink-0 overflow-hidden rounded bg-slate-100">
                            {row.imageUrl ? <img src={row.imageUrl} className="h-full w-full object-cover" alt={hotelName} onError={(event) => { event.currentTarget.style.display = "none"; }} /> : <Bed className="m-auto mt-2 h-4 w-4 text-slate-300" />}
                          </div>
                          <div className="min-w-0">
                            <div className="truncate text-[12px] font-extrabold text-[#13234f]" title={hotelName}>{hotelName}</div>
                            <div className="flex items-center gap-1 truncate text-[10.5px] text-slate-500"><MapPin className="h-3 w-3 text-[#0e8a85]" />{hotel.city || hotel.itineraryDestination || row.booking.destination || '—'}</div>
                          </div>
                        </div>
                      </td>
                      <td data-col="stay" className="whitespace-nowrap px-3 py-1.5 text-[11.5px] font-bold text-[#13234f]">{formatDate(row.nights[0] || hotel.checkIn)} <span className="text-slate-300">→</span> {formatDate(hotel.checkOut)} <span className="ml-1 rounded bg-[#0e8a85]/10 px-1.5 text-[10px] text-[#0e8a85]">{nights || '—'}N</span></td>
                      <td data-col="room" className="px-3 py-1.5"><div className="max-w-[160px] truncate text-[11.5px] font-semibold text-slate-700">{hotel.roomType || "Room"}</div><div className="text-[10px] font-bold text-emerald-700">{hotel.mealPlan || hotel.boardBasis || "—"}</div></td>
                      <td data-col="paxs" className="max-w-[180px] truncate px-3 py-1.5 text-[11px] text-slate-500" title={roomLines(hotel, row.booking).join(' · ')}>{roomLines(hotel, row.booking).join(' · ') || '—'}</td>
                      <td data-col="supplier" className="max-w-[170px] truncate px-3 py-1.5 text-[11.5px] font-semibold text-slate-700">{hotel.supplier || hotel.supplierName || '—'}</td>
                      <td data-col="confirm" className="whitespace-nowrap px-3 py-1.5 text-[11.5px] font-bold text-slate-700">{hotel.confirmationNo || hotel.confirmationNumber || '—'}</td>
                      <td data-col="status" className="w-[120px] px-2 py-1.5">
                        <select value={row.status} onChange={(event) => saveHotel(row, { reservationStatus: event.target.value, reservationStatusManuallySet: true, status: event.target.value })} className={`h-7 w-full cursor-pointer rounded-md border border-slate-200 px-1.5 text-[11px] font-bold outline-none ${statusStyle(row.status)}`}>
                          {RESERVATION_STATUSES.map((status) => <option key={status}>{status}</option>)}
                        </select>
                      </td>
                      <td data-col="payment" className="px-3 py-1.5">
                        <div className="flex flex-col items-start gap-0.5">
                          <span className={`whitespace-nowrap rounded-full px-2 py-px text-[10px] font-bold ${paymentStyle(bookingStatus)}`}>Client: {bookingStatus}</span>
                          <span className={`whitespace-nowrap rounded-full px-2 py-px text-[10px] font-bold ${supplierDone ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>Supplier: {supplierDone ? 'Paid' : 'Due'}</span>
                        </div>
                      </td>
                      <td data-col="profit" className={`whitespace-nowrap px-3 py-1.5 text-right text-[12px] font-extrabold ${Number(row.payment.grossProfit || 0) >= 0 ? "text-emerald-600" : "text-red-600"}`}>฿{Number(row.payment.grossProfit || 0).toLocaleString()}</td>
                      <td data-col="action" className="px-2 py-1.5">
                        <div className="flex justify-end gap-1">
                          <button type="button" title="Voucher" onClick={() => navigate(`/app/bookings/${row.booking.id}/voucher`)} className="grid h-7 w-7 place-items-center rounded-md border border-slate-200 text-slate-500 hover:border-[#0e8a85] hover:text-[#0e8a85]"><FileText className="h-3.5 w-3.5" /></button>
                          <button type="button" title="Open booking" onClick={() => navigate(`/app/bookings/${row.booking.id}?tab=Hotels`)} className="grid h-7 w-7 place-items-center rounded-md border border-slate-200 text-slate-500 hover:border-[#0e8a85] hover:text-[#0e8a85]"><Eye className="h-3.5 w-3.5" /></button>
                          <button type="button" title="Payments" onClick={() => navigate(`/app/bookings/${row.booking.id}?tab=Payments`)} className="grid h-7 w-7 place-items-center rounded-md border border-slate-200 text-slate-500 hover:border-[#0e8a85] hover:text-[#0e8a85]"><MoreVertical className="h-3.5 w-3.5" /></button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm font-semibold text-slate-400">No live hotel stays match these filters.</div>
        )}
      </div>
    </div>
  );
}
