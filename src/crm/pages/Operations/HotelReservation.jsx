import React, { useMemo, useState } from "react";
import { ExternalLink, RefreshCw, Search, Bed, Download, LayoutDashboard, SlidersHorizontal, Plus, Eye, CheckCircle, Clock3, XCircle, Users, Wallet, FileText } from "lucide-react";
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
import PageHero, { StatCard, heroButton, heroPrimary } from "../../components/ui/PageHero";
import ExpandText from "../../components/ui/ExpandText";
import StatusMenu from "../../components/ui/StatusMenu";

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
// two-digit year keeps the two date columns narrow
const shortDate = (value) => formatDate(value).replace(/-\d{2}(\d{2})$/, "-$1");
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
const STATUS_OPTIONS = [
  { value: "Pending", color: "#d97706", text: "#b45309", icon: Clock3 },
  { value: "Requested", color: "#0284c7", text: "#0369a1", icon: ExternalLink },
  { value: "Confirmed", color: "#059669", text: "#047857", icon: CheckCircle },
  { value: "On Hold", color: "#7c3aed", text: "#6d28d9", icon: Users },
  { value: "Cancelled", color: "#e11d48", text: "#be123c", icon: XCircle },
];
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
  const [hotelFilter, setHotelFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [savingKey, setSavingKey] = useState("");
  const matchingRows = useMemo(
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
            (hotelFilter === "All" || String(row.hotel.name || row.hotel.hotel || "Hotel") === hotelFilter) &&
            (companyFilter === "All" || company === companyFilter)
          );
        }),
    [bookings, hotels, fromDate, toDate, hotelFilter, companyFilter, search],
  );
  // Status is applied last so every status card keeps showing its own count.
  const activeStatus = RESERVATION_STATUSES.includes(statusFilter) ? statusFilter : "All";
  const rows = activeStatus === "All" ? matchingRows : matchingRows.filter((row) => row.status === activeStatus);
  const hotelNames = useMemo(
    () => [...new Set(bookings.flatMap((booking) => (booking.hotels || []).map((hotel) => String(hotel.name || hotel.hotel || "Hotel"))))].sort(),
    [bookings],
  );
  const guestCount = rows.reduce((n, r) => n + Number(r.booking.adults || 0) + Number(r.booking.children || 0), 0);
  const totalProfit = rows.reduce((n, r) => n + Number(r.payment.grossProfit || 0), 0);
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
    setHotelFilter("All");
    setSearch("");
  };
  const statusCards = [
    ["All", "All stays", Bed, "navy"], ["Pending", "Pending", Clock3, "amber"], ["Requested", "Requested", ExternalLink, "sky"],
    ["Confirmed", "Confirmed", CheckCircle, "green"], ["On Hold", "On hold", Users, "violet"], ["Cancelled", "Cancelled", XCircle, "rose"],
  ];
  return (
    <div className="min-h-full space-y-2.5 bg-gradient-to-b from-[#eaf3f8] to-[#f6f8fc] p-3 sm:px-4">
      <PageHero icon={Bed} title="Hotel Reservation" subtitle={<>Rooms, confirmations and payments · <b>{guestCount}</b> guests · <b>THB {totalProfit.toLocaleString()}</b> profit</>}>
        <div className="relative min-w-[180px] flex-1 sm:w-64 sm:flex-none">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search hotel, booking, guest…" className="h-9 w-full rounded-xl border-0 bg-white pl-9 pr-3 text-xs font-medium text-slate-700 outline-none placeholder:text-slate-400 focus:ring-2 focus:ring-teal-300" />
        </div>
        <button type="button" onClick={() => setFiltersOpen(o => !o)} aria-expanded={filtersOpen} className={heroButton}><SlidersHorizontal className="h-3.5 w-3.5" /> Filters</button>
        <button type="button" onClick={() => refreshData(["bookings"])} title="Reload the latest bookings" className={heroButton}><RefreshCw className="h-3.5 w-3.5" /> Refresh</button>
        <button type="button" onClick={exportCsv} className={heroButton}><Download className="h-3.5 w-3.5" /> Export</button>
        <div className="relative">
          <button type="button" onClick={() => setColsOpen((o) => !o)} aria-expanded={colsOpen} className={heroButton}><LayoutDashboard className="h-3.5 w-3.5" /> Columns</button>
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
        <button type="button" onClick={() => setAddOpen(true)} className={heroPrimary}><Plus className="h-3.5 w-3.5" /> Add hotel booking</button>
      </PageHero>

      {filtersOpen && (
        <div className="grid grid-cols-2 gap-2 rounded-2xl border border-slate-200/70 bg-white p-2 shadow-sm sm:flex sm:flex-wrap sm:items-center [&>*]:min-w-0">
          <div className="sm:w-[140px]"><DateInput ariaLabel="Check-in from" value={fromDate} onChange={setFromDate} className={`${inputClass} w-full`} compact /></div>
          <div className="sm:w-[140px]"><DateInput ariaLabel="Check-in to" value={toDate} onChange={setToDate} className={`${inputClass} w-full`} compact /></div>
          <select aria-label="Company" value={companyFilter} onChange={e => setCompanyFilter(e.target.value)} className={`${inputClass} sm:w-[160px]`}>
            <option value="All">All companies</option>
            {companies.map(company => <option key={company}>{company}</option>)}
          </select>
          <select aria-label="Hotel" value={hotelFilter} onChange={e => setHotelFilter(e.target.value)} className={`${inputClass} sm:w-[220px]`}>
            <option value="All">All hotels</option>
            {hotelNames.map(name => <option key={name}>{name}</option>)}
          </select>
          <button type="button" onClick={clearFilters} className="h-8 rounded-lg bg-slate-100 px-4 text-xs font-bold text-slate-600 hover:bg-slate-200">Reset</button>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
        {statusCards.map(([value, label, icon, tone]) => {
          const count = value === "All" ? matchingRows.length : matchingRows.filter((r) => r.status === value).length;
          const share = matchingRows.length ? Math.round((count / matchingRows.length) * 100) : 0;
          return <StatCard key={value} label={label} value={count} note={value === "All" ? "hotel bookings" : `${share}% of all`} icon={icon} tone={tone} share={value === "All" ? undefined : share} active={activeStatus === value} onClick={() => setStatusFilter(value)} />;
        })}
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
      {rows.length > 0 ? (
        <div className="overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-[0_10px_28px_-20px_rgba(19,35,79,.4)]">
          <div className="overflow-x-auto">
            <table className="tn-grid tn-tight w-full min-w-[1470px]">
              <thead>
                <tr>
                  <th data-col="query">Query ID</th>
                  <th data-col="guest">Guest</th>
                  <th data-col="pax">Pax</th>
                  <th data-col="hotel" className="tn-flex" style={{ width: "16%" }}>Hotel</th>
                  <th data-col="hotel">City</th>
                  <th data-col="stay">Check-in</th>
                  <th data-col="stay">Check-out</th>
                  <th data-col="stay">Nts</th>
                  <th data-col="room">Room</th>
                  <th data-col="room">Meal</th>
                  <th data-col="paxs" className="tn-flex" style={{ width: "10%" }}>Room pax</th>
                  <th data-col="supplier" className="tn-flex" style={{ width: "13%" }}>Supplier</th>
                  <th data-col="confirm">Conf. no</th>
                  <th data-col="status">Status</th>
                  <th data-col="payment">Client</th>
                  <th data-col="payment">Supp.</th>
                  <th data-col="profit" className="!text-right">Profit</th>
                  <th data-col="action" className="sticky right-0 z-[1] !text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const hotel = row.hotel;
                  const hotelName = hotel.name || hotel.hotel || "Hotel";
                  const bookingStatus = row.clientPayment.remaining > 0 ? (row.clientPayment.paid > 0 ? "Part Paid" : "Pending") : "Paid";
                  const supplierDone = row.payment.supplierRemaining <= 0;
                  const busy = savingKey === `${row.booking.id}:${row.key}`;
                  const pax = Number(row.booking.adults || 0) + Number(row.booking.children || 0);
                  const nights = row.nights.length;
                  const city = hotel.city || hotel.itineraryDestination || row.booking.destination || '—';
                  const profit = Number(row.payment.grossProfit || 0);
                  return (
                    <tr key={`${row.booking.id}-${row.key}`} className={`hv-row bg-white ${busy ? 'opacity-60' : ''}`}>
                      <td data-col="query" className="font-mono !text-[11px] font-bold text-[#0e8a85]">{row.booking.queryId || row.booking.id}</td>
                      <td data-col="guest"><ExpandText text={row.booking.guestName || "Guest"} title="Guest" width={114} className="font-extrabold text-[#13234f]" /></td>
                      <td data-col="pax"><span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10.5px] font-extrabold text-slate-600">{pax}</span></td>
                      <td data-col="hotel" className="tn-flex">
                        <span className="flex w-full min-w-0 items-center gap-1.5">
                          <span className="grid h-6 w-6 shrink-0 place-items-center overflow-hidden rounded bg-slate-100">
                            {row.imageUrl ? <img src={row.imageUrl} className="h-full w-full object-cover" alt="" onError={(event) => { event.currentTarget.style.display = "none"; }} /> : <Bed className="h-3.5 w-3.5 text-slate-300" />}
                          </span>
                          <ExpandText text={hotelName} title="Hotel" width="fill" className="font-bold text-[#13234f]" />
                        </span>
                      </td>
                      <td data-col="hotel"><ExpandText text={city} title="City" width={90} className="text-slate-600" /></td>
                      <td data-col="stay" className="font-semibold text-slate-700">{shortDate(row.nights[0] || hotel.checkIn)}</td>
                      <td data-col="stay" className="font-semibold text-slate-700">{shortDate(hotel.checkOut)}</td>
                      <td data-col="stay"><span className="rounded-md bg-teal-50 px-1.5 py-0.5 text-[10.5px] font-extrabold text-[#0b6f6b]">{nights || '—'}N</span></td>
                      <td data-col="room"><ExpandText text={hotel.roomType || "Room"} title="Room type" width={110} className="text-slate-700" /></td>
                      <td data-col="room" className="font-extrabold text-emerald-700">{hotel.mealPlan || hotel.boardBasis || "—"}</td>
                      <td data-col="paxs" className="tn-flex"><ExpandText items={roomLines(hotel, row.booking)} title="Room pax" width="fill" className="text-slate-500" /></td>
                      <td data-col="supplier" className="tn-flex"><ExpandText text={hotel.supplier || hotel.supplierName} title="Supplier" width="fill" className="font-semibold text-slate-700" /></td>
                      <td data-col="confirm" className="font-mono !text-[11px] font-semibold text-slate-600">{hotel.confirmationNo || hotel.confirmationNumber || '—'}</td>
                      <td data-col="status">
                        <StatusMenu label="Booking status" value={row.status} options={STATUS_OPTIONS} disabled={busy} onChange={(status) => saveHotel(row, { reservationStatus: status, reservationStatusManuallySet: true, status })} />
                      </td>
                      <td data-col="payment"><span className={`rounded-full px-1.5 py-0.5 text-[10.5px] font-bold ${paymentStyle(bookingStatus)}`}>{bookingStatus}</span></td>
                      <td data-col="payment"><span className={`rounded-full px-1.5 py-0.5 text-[10.5px] font-bold ${supplierDone ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>{supplierDone ? 'Paid' : 'Due'}</span></td>
                      <td data-col="profit" className={`!text-right font-extrabold tabular-nums ${profit >= 0 ? "text-emerald-600" : "text-rose-600"}`}>฿{profit.toLocaleString()}</td>
                      <td data-col="action" className="sticky right-0 bg-inherit shadow-[-8px_0_10px_-10px_rgba(19,35,79,.35)]">
                        <span className="flex justify-end gap-0.5">
                          <button data-col="voucher" type="button" title="Voucher" onClick={() => navigate(`/app/bookings/${row.booking.id}/voucher`)} className="grid h-6 w-6 place-items-center rounded-full bg-violet-50 text-violet-600 hover:bg-violet-600 hover:text-white"><FileText className="h-3.5 w-3.5" /></button>
                          <button type="button" title="Open booking" onClick={() => navigate(`/app/bookings/${row.booking.id}?tab=Hotels`)} className="grid h-6 w-6 place-items-center rounded-full bg-teal-50 text-[#0e8a85] hover:bg-[#0e8a85] hover:text-white"><Eye className="h-3.5 w-3.5" /></button>
                          <button type="button" title="Payments" onClick={() => navigate(`/app/bookings/${row.booking.id}?tab=Payments`)} className="grid h-6 w-6 place-items-center rounded-full bg-amber-50 text-amber-600 hover:bg-amber-500 hover:text-white"><Wallet className="h-3.5 w-3.5" /></button>
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="border-t border-slate-100 bg-slate-50 px-3 py-1.5 text-[11px] font-semibold text-slate-500">Showing {rows.length} hotel booking{rows.length === 1 ? '' : 's'}</div>
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm font-semibold text-slate-400">No live hotel stays match these filters.</div>
      )}
    </div>
  );
}
