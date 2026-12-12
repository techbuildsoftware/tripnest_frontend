import { useEffect, useMemo, useState } from "react";
import {
  LuLoaderCircle, LuSave, LuUserRound, LuMapPin, LuCalendarDays, LuUsers, LuWallet, LuPlaneTakeoff, LuTicket, LuGift, LuHeart, LuHouse, LuSparkles, LuCrown,
  LuCopy, LuCheck, LuArrowRight, LuPhone, LuMail, LuHeadset, LuShieldCheck, LuLogOut, LuCompass, LuFlame, LuClock, LuCircleCheck, LuCircleAlert, LuStar, LuPlus,
} from "react-icons/lu";
import { FaWhatsapp } from "react-icons/fa6";
import { Link, navigate } from "../router.jsx";
import { useAuth } from "../auth.jsx";
import { useQuote } from "../quote.jsx";
import { useWishlist, HeartButton } from "../wishlist.jsx";
import { catalogApi, customerBookings, customerMe, updateCustomerProfile } from "../publicApi.js";
import { baht, CONTACT, DESTINATIONS, PACKAGES } from "../data.js";
import { IMG } from "../images.js";
import Photo from "../components/Photo.jsx";
import { useSeo } from "../seo.js";
import { waLink } from "../leads.jsx";

/* ───────── helpers ───────── */
const parse = (value) => (value ? new Date(`${String(value).slice(0, 10)}T00:00:00`) : null);
const fmt = (value) => { const d = parse(value); return d && !isNaN(d) ? d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "To be confirmed"; };
const daysUntil = (value) => { const d = parse(value); if (!d || isNaN(d)) return null; const t = new Date(); t.setHours(0, 0, 0, 0); return Math.round((d - t) / 86400000); };
const state = (b) => String(b.status || "pending").toLowerCase();
const travelDate = (b) => b.arrivalDate || b.travelDate || b.startDate;
const greet = () => { const h = new Date().getHours(); return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening"; };

const TIERS = [
  { name: "Explorer", min: 0, grad: "from-slate-400 to-slate-500", perks: ["Member-only offers", "Priority WhatsApp support"] },
  { name: "Silver", min: 1, grad: "from-slate-300 to-slate-500", perks: ["Everything in Explorer", "Free airport-transfer upgrade on select trips", "Early access to seasonal deals"] },
  { name: "Gold", min: 50000, grad: "from-amber-400 to-orange-500", perks: ["Everything in Silver", "Dedicated travel manager", "Complimentary late checkout where available"] },
  { name: "Platinum", min: 150000, grad: "from-violet-500 to-fuchsia-600", perks: ["Everything in Gold", "Private-yacht discounts", "24×7 concierge line"] },
];
const tierFor = (spent, count) => { let t = TIERS[0]; TIERS.forEach((x, i) => { if (i === 1 ? count >= 1 : spent >= x.min && i > 1) t = x; }); return t; };

/** Fallback deals — same codes as the homepage — used until the live offers load (or if the catalogue has none). */
const FALLBACK_OFFERS = [
  { id: "o1", title: "Flat 10% off hotels", subtitle: "Island resorts & villas", code: "NEST10", img: IMG.hotel, badge: "10% OFF", tone: "from-navy/95 via-navy/70 to-navy/10" },
  { id: "o2", title: "Yacht party deal", subtitle: "Sunset cruise from ฿8,500", code: "SUNSET", img: IMG.yacht, badge: "฿500 OFF", tone: "from-teal/95 via-teal/70 to-teal/10" },
  { id: "o3", title: "Flights from ฿1,990", subtitle: "Domestic & international", code: "FLYNEST", img: IMG.flights, badge: "฿300 OFF", tone: "from-[#7c3aed]/95 via-[#7c3aed]/65 to-[#7c3aed]/10" },
  { id: "o4", title: "Adventure bundle −15%", subtitle: "Jet ski + parasailing", code: "THRILL15", img: IMG.jetski, badge: "15% OFF", tone: "from-[#d97706]/95 via-[#d97706]/65 to-[#d97706]/10" },
];
const TONES = FALLBACK_OFFERS.map((o) => o.tone);
const normaliseOffer = (o, i) => ({ id: o.id || `c${i}`, title: o.title, subtitle: o.subtitle || o.description || "", code: o.code, img: o.imageUrl || FALLBACK_OFFERS[i % FALLBACK_OFFERS.length].img, badge: o.was > o.price && o.price > 0 ? `${Math.round((1 - o.price / o.was) * 100)}% OFF` : o.price ? baht(o.price) : "DEAL", tone: TONES[i % TONES.length] });

/** A destination photo for a booking, matched on its destination / title text. */
function photoFor(booking) {
  const text = `${booking.destination || ""} ${booking.title || ""} ${booking.packageType || ""}`.toLowerCase();
  const hit = DESTINATIONS.find((d) => text.includes(d.name.toLowerCase()) || text.includes(d.id));
  return (hit && hit.img) || IMG.hero;
}

/* ───────── small pieces ───────── */
const Pill = ({ children, className = "" }) => <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-extrabold ${className}`}>{children}</span>;
const statusPill = (s) => (s === "cancelled" ? "bg-rose-50 text-rose-700" : s === "pending" ? "bg-amber-50 text-amber-700" : s === "completed" ? "bg-sky-50 text-sky-700" : "bg-emerald-50 text-emerald-700");
const SectionHead = ({ eyebrow, title, action }) => (
  <div className="mb-3 flex items-end justify-between gap-3"><div><p className="text-[11px] font-extrabold uppercase tracking-[.16em] text-teal">{eyebrow}</p><h2 className="text-xl font-extrabold sm:text-2xl">{title}</h2></div>{action}</div>
);

function CopyCode({ code, className = "" }) {
  const [done, setDone] = useState(false);
  const copy = (e) => { e.stopPropagation(); navigator.clipboard?.writeText(code).then(() => { setDone(true); setTimeout(() => setDone(false), 1800); }).catch(() => {}); };
  return <button type="button" onClick={copy} aria-label={`Copy code ${code}`} className={`inline-flex items-center gap-1.5 rounded-lg border border-dashed border-white/70 bg-white/15 px-2.5 py-1 text-[11px] font-extrabold tracking-widest text-white backdrop-blur transition hover:bg-white/25 ${className}`}>{done ? <><LuCheck size={12} />COPIED</> : <>{code}<LuCopy size={11} /></>}</button>;
}

function OfferCard({ offer, onClaim, tall }) {
  return (
    <article className={`group relative isolate overflow-hidden rounded-2xl text-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl ${tall ? "h-44" : "h-40"}`}>
      <Photo src={offer.img} alt="" className="absolute inset-0 -z-10" imgClassName="transition-transform duration-700 group-hover:scale-110" />
      <div className={`absolute inset-0 -z-10 bg-gradient-to-r ${offer.tone}`} />
      <div className="flex h-full flex-col justify-between p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0"><p className="text-[15px] font-extrabold leading-tight">{offer.title}</p>{offer.subtitle && <p className="mt-0.5 line-clamp-1 text-xs text-white/85">{offer.subtitle}</p>}</div>
          <span className="shrink-0 rounded-lg bg-sun px-2 py-1 text-[11px] font-extrabold text-navy shadow">{offer.badge}</span>
        </div>
        <div className="flex items-center justify-between gap-2">
          {offer.code ? <CopyCode code={offer.code} /> : <span />}
          <button type="button" onClick={() => onClaim(offer)} className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-[11px] font-extrabold text-navy shadow transition hover:bg-sun">Claim <LuArrowRight size={12} /></button>
        </div>
      </div>
    </article>
  );
}

function StatCard({ icon: I, label, value, sub, grad }) {
  return (
    <div className="card flex items-center gap-3 p-3.5 sm:p-4">
      <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br text-white shadow ${grad}`}><I size={20} /></span>
      <div className="min-w-0"><p className="truncate text-[11px] font-bold uppercase tracking-wider text-navy/50">{label}</p><p className="truncate text-xl font-extrabold leading-tight">{value}</p><p className="truncate text-[11px] text-navy/50">{sub}</p></div>
    </div>
  );
}

function BookingCard({ booking, compact }) {
  const s = state(booking);
  const left = daysUntil(travelDate(booking));
  const pax = Number(booking.adults || 0) + Number(booking.children || 0) || 1;
  const paid = String(booking.paymentStatus || "Pending");
  const paidOk = /^paid$/i.test(paid);
  return (
    <article className="card card-hover overflow-hidden sm:flex">
      <div className="relative h-36 shrink-0 sm:h-auto sm:w-48">
        <Photo src={photoFor(booking)} alt="" className="absolute inset-0" />
        <div className="absolute inset-0 bg-gradient-to-t from-navy/70 via-transparent to-transparent" />
        <Pill className={`absolute left-3 top-3 shadow ${statusPill(s)}`}>{booking.status || "Pending"}</Pill>
        {left !== null && left >= 0 && s !== "cancelled" && <span className="absolute bottom-2.5 left-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-extrabold text-navy shadow">{left === 0 ? "Today!" : `In ${left} day${left === 1 ? "" : "s"}`}</span>}
      </div>
      <div className="min-w-0 flex-1 p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0"><p className="text-[11px] font-extrabold tracking-wide text-teal">{booking.id}</p><h3 className="truncate text-base font-extrabold">{booking.title || booking.packageType || "TripNest booking"}</h3><p className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-navy/55"><LuMapPin size={13} className="text-teal" />{booking.destination || "Destination to be confirmed"}</p></div>
          <div className="text-right"><p className="text-[10px] font-bold uppercase text-navy/40">Trip total</p><p className="text-lg font-extrabold text-teal">{baht(booking.totalSelling || 0)}</p></div>
        </div>
        <div className={`mt-3 grid gap-2 border-t border-navy/10 pt-3 ${compact ? "grid-cols-3" : "grid-cols-2 sm:grid-cols-4"}`}>
          <div><p className="text-[10px] font-bold uppercase text-navy/40">Travel date</p><p className="mt-0.5 flex items-center gap-1 text-xs font-bold"><LuCalendarDays size={12} className="text-teal" />{fmt(travelDate(booking))}</p></div>
          <div><p className="text-[10px] font-bold uppercase text-navy/40">Travellers</p><p className="mt-0.5 flex items-center gap-1 text-xs font-bold"><LuUsers size={12} className="text-teal" />{pax}</p></div>
          <div><p className="text-[10px] font-bold uppercase text-navy/40">Payment</p><p className={`mt-0.5 flex items-center gap-1 text-xs font-bold ${paidOk ? "text-emerald-600" : "text-amber-600"}`}>{paidOk ? <LuCircleCheck size={12} /> : <LuCircleAlert size={12} />}{paid}</p></div>
          {!compact && <div className="flex items-end justify-end"><a href={waLink(`Hi TripNest, I need help with booking ${booking.id}`)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-full bg-[#25D366]/10 px-3 py-1.5 text-[11px] font-extrabold text-[#128c4a] transition hover:bg-[#25D366] hover:text-white"><FaWhatsapp size={13} />Need help?</a></div>}
        </div>
      </div>
    </article>
  );
}

function Empty({ icon: I, title, text, cta }) {
  return <div className="card grid min-h-56 place-items-center p-8 text-center"><div><span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-teal/10 text-teal"><I size={25} /></span><h3 className="mt-3 font-extrabold">{title}</h3><p className="mx-auto mt-1 max-w-sm text-sm text-navy/60">{text}</p>{cta}</div></div>;
}

function PackageCard({ pkg, onQuote }) {
  return (
    <article className="card card-hover group overflow-hidden">
      <div className="relative h-36 overflow-hidden">
        <Photo src={pkg.img} alt="" className="absolute inset-0" imgClassName="transition-transform duration-700 group-hover:scale-110" />
        <div className="absolute inset-0 bg-gradient-to-t from-navy/75 via-transparent to-transparent" />
        {pkg.off > 0 && <span className="absolute left-3 top-3 rounded-full bg-sun px-2 py-0.5 text-[10px] font-extrabold text-navy shadow">SAVE {pkg.off}%</span>}
        <HeartButton id={`pkg:${pkg.id}`} className="absolute right-2.5 top-2.5" size={15} />
        <p className="absolute bottom-2.5 left-3 right-3 line-clamp-2 text-sm font-extrabold leading-tight text-white drop-shadow">{pkg.title}</p>
      </div>
      <div className="flex items-end justify-between gap-2 p-3.5">
        <div><p className="flex items-center gap-1 text-[11px] font-bold text-navy/55"><LuStar size={12} className="fill-sun text-sun" />{pkg.rating} · {pkg.reviews} reviews</p><p className="mt-1 leading-none"><span className="text-lg font-extrabold text-teal">{baht(pkg.price)}</span> {pkg.was > pkg.price && <span className="text-[11px] text-navy/40 line-through">{baht(pkg.was)}</span>}</p></div>
        <button type="button" onClick={() => onQuote(pkg)} className="btn btn-primary !px-3.5 !py-2 !text-xs">Get quote</button>
      </div>
    </article>
  );
}

/* ───────── page ───────── */
const TABS = [["overview", "Overview", LuHouse], ["trips", "My trips", LuPlaneTakeoff], ["offers", "Offers & rewards", LuGift], ["saved", "Saved", LuHeart], ["profile", "Profile & support", LuUserRound]];

export default function CustomerAccount() {
  useSeo({ title: "My account | TripNest", noindex: true });
  const { user, loading, updateUser, logout } = useAuth();
  const { openQuote } = useQuote();
  const wish = useWishlist();
  const [tab, setTab] = useState("overview");
  const [customer, setCustomer] = useState(null); const [bookings, setBookings] = useState([]); const [offers, setOffers] = useState(FALLBACK_OFFERS);
  const [filter, setFilter] = useState("upcoming");
  const [editing, setEditing] = useState(false); const [saving, setSaving] = useState(false); const [message, setMessage] = useState(""); const [form, setForm] = useState({});

  const load = async () => {
    try { const [profile, result] = await Promise.all([customerMe(), customerBookings()]); setCustomer(profile.customer); setForm(profile.customer || {}); updateUser(profile.user); setBookings(result.data || []); }
    catch { navigate("/login"); }
  };
  useEffect(() => { if (!loading) { if (!user) navigate("/login"); else load(); } }, [loading, user]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    catalogApi("offer").then((res) => { const list = (res?.data || res?.items || (Array.isArray(res) ? res : [])).filter((o) => o && o.title && (!o.status || o.status === "active")); if (list.length) setOffers(list.map(normaliseOffer)); }).catch(() => {});
  }, []);

  const active = useMemo(() => bookings.filter((b) => !["cancelled", "completed"].includes(state(b))), [bookings]);
  const done = useMemo(() => bookings.filter((b) => state(b) === "completed"), [bookings]);
  const cancelled = useMemo(() => bookings.filter((b) => state(b) === "cancelled"), [bookings]);
  const nextTrip = useMemo(() => [...active].sort((a, b) => String(travelDate(a) || "9999").localeCompare(String(travelDate(b) || "9999")))[0], [active]);
  const spent = useMemo(() => bookings.filter((b) => state(b) !== "cancelled").reduce((n, b) => n + Number(b.totalSelling || 0), 0), [bookings]);
  const tier = tierFor(spent, bookings.length - cancelled.length);
  const tierIndex = TIERS.indexOf(tier); const nextTier = TIERS[tierIndex + 1];
  const points = Math.floor(spent / 100);
  const progress = nextTier ? Math.min(100, Math.round((spent / nextTier.min) * 100)) : 100;
  const profileFields = [customer?.name, customer?.email, customer?.phone, customer?.city, customer?.country, customer?.address];
  const complete = customer ? Math.round((profileFields.filter(Boolean).length / profileFields.length) * 100) : 0;
  const saved = [...wish.items.map((id) => { const [k, v] = String(id).split(":"); return k === "pkg" ? { id, kind: "pkg", data: PACKAGES.find((p) => String(p.id) === v) } : { id, kind: "dest", data: DESTINATIONS.find((d) => d.id === v) }; })].filter((s) => s.data);
  const claim = (offer) => openQuote({ service: `Offer ${offer.code || ""}: ${offer.title}`.trim() });
  const quotePkg = (pkg) => openQuote({ service: pkg.title });
  const shownTrips = filter === "upcoming" ? active : filter === "completed" ? done : filter === "cancelled" ? cancelled : bookings;

  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });
  const save = async (event) => { event.preventDefault(); setSaving(true); setMessage(""); try { const result = await updateCustomerProfile(form); setCustomer(result.data); setForm(result.data); updateUser(result.user); setEditing(false); setMessage("Your profile has been saved."); } catch (error) { setMessage(error.message); } finally { setSaving(false); } };

  if (loading || !user || !customer) return <section className="grid min-h-[70vh] place-items-center pt-24"><LuLoaderCircle className="animate-spin text-teal" size={30} /></section>;
  const first = customer.name?.split(" ")[0] || "Traveller";
  const left = nextTrip ? daysUntil(travelDate(nextTrip)) : null;

  return (
    <div className="bg-[#f4f7fb] pb-16">
      {/* ───── hero ───── */}
      <section className="relative isolate overflow-hidden px-4 pb-24 pt-28 text-white sm:px-6 lg:pt-32">
        <Photo src={IMG.hero} alt="" className="absolute inset-0 -z-20" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-br from-navy/95 via-[#173567]/90 to-teal/80" />
        <div className="pointer-events-none absolute -right-16 -top-20 -z-10 h-72 w-72 rounded-full bg-white/10 blur-sm" />
        <div className="pointer-events-none absolute bottom-0 left-1/3 -z-10 h-48 w-48 rounded-full bg-sun/20 blur-2xl" />
        <div className="wrap">
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div className="flex items-center gap-4">
              <span className={`grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-gradient-to-br text-2xl font-extrabold shadow-xl ring-2 ring-white/40 ${tier.grad}`}>{customer.name?.slice(0, 1).toUpperCase()}</span>
              <div>
                <p className="flex flex-wrap items-center gap-2 text-[11px] font-extrabold uppercase tracking-[.2em] text-sun">{greet()} <Pill className="bg-white/15 !text-white backdrop-blur"><LuCrown size={11} className="text-sun" />{tier.name} member</Pill></p>
                <h1 className="mt-1 text-3xl font-extrabold sm:text-4xl">Hello, {first}!</h1>
                <p className="mt-1 max-w-xl text-sm text-white/80">{nextTrip && left !== null && left >= 0 ? `Your ${nextTrip.destination || "trip"} adventure starts ${left === 0 ? "today" : `in ${left} day${left === 1 ? "" : "s"}`}.` : "Where to next? Exclusive member deals are waiting for you."}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => openQuote()} className="btn btn-sun"><LuPlus size={15} />Plan a new trip</button>
              <a href={waLink("Hi TripNest, I need help with my account")} target="_blank" rel="noreferrer" className="btn border border-white/35 text-white hover:bg-white hover:text-navy"><FaWhatsapp size={16} />Chat with us</a>
            </div>
          </div>
        </div>
      </section>

      {/* ───── KPI strip ───── */}
      <div className="wrap relative z-10 -mt-14 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard icon={LuPlaneTakeoff} label="Upcoming trips" value={active.length} sub={nextTrip ? `Next: ${fmt(travelDate(nextTrip))}` : "Plan your next escape"} grad="from-teal to-emerald-600" />
        <StatCard icon={LuTicket} label="Total bookings" value={bookings.length} sub={`${done.length} completed`} grad="from-navy to-[#2a4a8f]" />
        <StatCard icon={LuWallet} label="Total spent" value={baht(spent)} sub="Excl. cancelled" grad="from-amber-500 to-orange-600" />
        <StatCard icon={LuSparkles} label="Reward points" value={points.toLocaleString("en-US")} sub={nextTier ? `${baht(Math.max(0, nextTier.min - spent))} to ${nextTier.name}` : "Top tier unlocked"} grad="from-violet-500 to-fuchsia-600" />
      </div>

      {/* ───── tabs ───── */}
      <div className="sticky top-14 z-30 mt-5 border-y border-navy/10 bg-white/90 backdrop-blur lg:top-[84px]">
        <nav className="wrap no-scrollbar flex gap-1 overflow-x-auto py-1.5" aria-label="Account sections">
          {TABS.map(([k, l, I]) => (
            <button key={k} type="button" onClick={() => setTab(k)} aria-current={tab === k} className={`flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-bold transition ${tab === k ? "bg-navy text-white shadow" : "text-navy/70 hover:bg-navy/5 hover:text-navy"}`}>
              <I size={15} className={tab === k ? "text-sun" : "text-teal"} />{l}{k === "trips" && active.length > 0 && <span className={`rounded-full px-1.5 text-[10px] ${tab === k ? "bg-white/20" : "bg-teal/10 text-teal"}`}>{active.length}</span>}{k === "saved" && saved.length > 0 && <span className={`rounded-full px-1.5 text-[10px] ${tab === k ? "bg-white/20" : "bg-rose-50 text-rose-500"}`}>{saved.length}</span>}
            </button>
          ))}
        </nav>
      </div>

      <main className="wrap mt-6 space-y-8">
        {/* ═════ OVERVIEW ═════ */}
        {tab === "overview" && (
          <>
            <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
              {/* next trip */}
              <section>
                <SectionHead eyebrow="Coming up" title="Your next trip" action={bookings.length > 0 && <button type="button" onClick={() => setTab("trips")} className="flex items-center gap-1 text-xs font-extrabold text-teal hover:gap-2">All trips <LuArrowRight size={14} /></button>} />
                {nextTrip ? (
                  <article className="card relative isolate overflow-hidden text-white">
                    <Photo src={photoFor(nextTrip)} alt="" className="absolute inset-0 -z-20" />
                    <div className="absolute inset-0 -z-10 bg-gradient-to-t from-navy via-navy/60 to-navy/10" />
                    <div className="flex min-h-[19rem] flex-col justify-between p-5">
                      <div className="flex items-start justify-between gap-2"><Pill className={statusPill(state(nextTrip))}>{nextTrip.status || "Pending"}</Pill>{left !== null && left >= 0 && <div className="rounded-2xl bg-white/15 px-4 py-2 text-center backdrop-blur"><p className="text-3xl font-extrabold leading-none">{left}</p><p className="mt-0.5 text-[10px] font-bold uppercase tracking-widest text-white/80">{left === 1 ? "day to go" : "days to go"}</p></div>}</div>
                      <div>
                        <p className="text-[11px] font-extrabold tracking-wide text-sun">{nextTrip.id}</p>
                        <h3 className="text-2xl font-extrabold leading-tight">{nextTrip.title || nextTrip.packageType || "TripNest booking"}</h3>
                        <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs font-semibold text-white/85"><span className="flex items-center gap-1.5"><LuMapPin size={13} className="text-sun" />{nextTrip.destination || "Destination to be confirmed"}</span><span className="flex items-center gap-1.5"><LuCalendarDays size={13} className="text-sun" />{fmt(travelDate(nextTrip))}</span><span className="flex items-center gap-1.5"><LuUsers size={13} className="text-sun" />{Number(nextTrip.adults || 0) + Number(nextTrip.children || 0) || 1} travellers</span></div>
                        <div className="mt-4 flex flex-wrap items-center gap-2"><span className="rounded-full bg-white/15 px-3 py-1.5 text-xs font-extrabold backdrop-blur">Total {baht(nextTrip.totalSelling || 0)}</span><span className="rounded-full bg-white/15 px-3 py-1.5 text-xs font-extrabold backdrop-blur">Payment · {nextTrip.paymentStatus || "Pending"}</span><a href={waLink(`Hi TripNest, I need help with booking ${nextTrip.id}`)} target="_blank" rel="noreferrer" className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-extrabold text-navy transition hover:bg-sun"><FaWhatsapp size={14} className="text-[#128c4a]" />Talk to my planner</a></div>
                      </div>
                    </div>
                  </article>
                ) : (
                  <Empty icon={LuCompass} title="No upcoming trips yet" text="Tell us your dates and budget — we'll craft a personalised itinerary and send you a quote within hours." cta={<button type="button" onClick={() => openQuote()} className="btn btn-primary mt-4">Plan my first trip <LuArrowRight size={15} /></button>} />
                )}
              </section>

              {/* rewards + readiness */}
              <section className="space-y-4">
                <div className="card overflow-hidden">
                  <div className={`bg-gradient-to-br px-5 py-4 text-white ${tier.grad}`}><div className="flex items-center justify-between"><p className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[.16em]"><LuCrown size={14} />TripNest Rewards</p><span className="rounded-full bg-white/25 px-2.5 py-0.5 text-[11px] font-extrabold backdrop-blur">{tier.name}</span></div><p className="mt-2 text-3xl font-extrabold leading-none">{points.toLocaleString("en-US")}<span className="ml-1.5 text-xs font-bold text-white/80">points</span></p></div>
                  <div className="p-4">
                    {nextTier ? <><div className="flex items-center justify-between text-xs font-bold"><span>{tier.name}</span><span className="text-navy/50">{nextTier.name}</span></div><div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-navy/10"><div className="h-full rounded-full bg-gradient-to-r from-teal to-sun transition-all duration-700" style={{ width: `${progress}%` }} /></div><p className="mt-2 text-xs text-navy/60">Spend <b className="text-navy">{baht(Math.max(0, nextTier.min - spent))}</b> more to unlock <b className="text-navy">{nextTier.name}</b> perks.</p></> : <p className="text-sm font-semibold text-navy/70">You've reached our highest tier — enjoy every perk!</p>}
                    <button type="button" onClick={() => setTab("offers")} className="mt-3 flex items-center gap-1 text-xs font-extrabold text-teal hover:gap-2">See member perks <LuArrowRight size={13} /></button>
                  </div>
                </div>
                <div className="card p-4">
                  <div className="flex items-center justify-between"><h3 className="flex items-center gap-2 text-sm font-extrabold"><LuShieldCheck size={16} className="text-teal" />Profile strength</h3><span className="text-sm font-extrabold text-teal">{complete}%</span></div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-navy/10"><div className="h-full rounded-full bg-teal transition-all duration-700" style={{ width: `${complete}%` }} /></div>
                  <p className="mt-2 text-xs text-navy/60">{complete === 100 ? "Your profile is complete — checkout is lightning fast." : "Complete your profile so we can prepare vouchers and visa guidance faster."}</p>
                  {complete < 100 && <button type="button" onClick={() => { setTab("profile"); setEditing(true); }} className="mt-2 text-xs font-extrabold text-teal">Complete profile →</button>}
                </div>
              </section>
            </div>

            {/* offers */}
            <section>
              <SectionHead eyebrow="Member deals" title="Exclusive offers for you" action={<button type="button" onClick={() => setTab("offers")} className="flex items-center gap-1 text-xs font-extrabold text-teal hover:gap-2">View all <LuArrowRight size={14} /></button>} />
              <div className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-4">
                {offers.slice(0, 4).map((o) => <div key={o.id} className="w-[80%] shrink-0 snap-start sm:w-auto"><OfferCard offer={o} onClaim={claim} /></div>)}
              </div>
            </section>

            {/* recommended */}
            <section>
              <SectionHead eyebrow="Handpicked" title="Recommended for you" action={<Link to="/destinations" className="flex items-center gap-1 text-xs font-extrabold text-teal hover:gap-2">Explore all <LuArrowRight size={14} /></Link>} />
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{PACKAGES.slice(0, 4).map((p) => <PackageCard key={p.id} pkg={p} onQuote={quotePkg} />)}</div>
            </section>

            {/* quick help */}
            <section className="grid gap-3 sm:grid-cols-3">
              {[[LuHeadset, "24/7 trip support", "Real people on call during your trip", `tel:${CONTACT.tel}`, CONTACT.phone], [FaWhatsapp, "WhatsApp concierge", "Share documents & get instant answers", waLink("Hi TripNest, I need help"), "Chat now"], [LuMail, "Email us", "Itineraries, invoices & vouchers", `mailto:${CONTACT.email}`, CONTACT.email]].map(([I, t, s, href, cta]) => (
                <a key={t} href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noreferrer" className="card card-hover flex items-center gap-3 p-4"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-teal/10 text-teal"><I size={20} /></span><span className="min-w-0"><span className="block text-sm font-extrabold">{t}</span><span className="block truncate text-xs text-navy/55">{s}</span><span className="mt-0.5 block truncate text-xs font-extrabold text-teal">{cta}</span></span></a>
              ))}
            </section>
          </>
        )}

        {/* ═════ MY TRIPS ═════ */}
        {tab === "trips" && (
          <section>
            <SectionHead eyebrow="My travel" title="Bookings & trips" action={<button type="button" onClick={() => openQuote()} className="btn btn-sun !px-4 !py-2 text-xs">Book a trip</button>} />
            <div className="no-scrollbar mb-4 flex gap-1.5 overflow-x-auto">
              {[["upcoming", "Upcoming", active.length], ["completed", "Completed", done.length], ["cancelled", "Cancelled", cancelled.length], ["all", "All", bookings.length]].map(([k, l, n]) => <button key={k} type="button" onClick={() => setFilter(k)} className={`flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${filter === k ? "bg-teal text-white shadow" : "bg-white text-navy/70 ring-1 ring-navy/10 hover:text-teal"}`}>{l}<span className={`rounded-full px-1.5 text-[10px] ${filter === k ? "bg-white/25" : "bg-navy/5"}`}>{n}</span></button>)}
            </div>
            {shownTrips.length ? <div className="space-y-3">{shownTrips.map((b) => <BookingCard key={b.id} booking={b} />)}</div> : <Empty icon={LuCalendarDays} title={bookings.length ? "Nothing in this list" : "No bookings yet"} text={bookings.length ? "Try another filter to see your other trips." : "Your confirmed and pending trips will appear here."} cta={<button type="button" onClick={() => openQuote()} className="btn btn-primary mt-4">Find an experience</button>} />}
          </section>
        )}

        {/* ═════ OFFERS & REWARDS ═════ */}
        {tab === "offers" && (
          <>
            <section>
              <SectionHead eyebrow="Save more" title="Offers & promo codes" action={<Pill className="bg-sun/20 text-[#9a5b00]"><LuFlame size={12} />Limited time</Pill>} />
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{offers.map((o) => <OfferCard key={o.id} offer={o} onClaim={claim} tall />)}</div>
              <p className="mt-3 text-xs text-navy/50">Tap a code to copy it, then mention it when you request a quote or share it with your TripNest planner. Terms apply.</p>
            </section>
            <section>
              <SectionHead eyebrow="Member benefits" title="TripNest Rewards tiers" />
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                {TIERS.map((t, i) => (
                  <article key={t.name} className={`card relative overflow-hidden ${t.name === tier.name ? "ring-2 ring-teal" : ""}`}>
                    <div className={`bg-gradient-to-br px-4 py-3.5 text-white ${t.grad}`}><div className="flex items-center justify-between"><h3 className="flex items-center gap-1.5 text-base font-extrabold"><LuCrown size={16} />{t.name}</h3>{t.name === tier.name && <span className="rounded-full bg-white/25 px-2 py-0.5 text-[10px] font-extrabold">YOU ARE HERE</span>}</div><p className="mt-0.5 text-[11px] font-semibold text-white/85">{i === 0 ? "Everyone starts here" : i === 1 ? "After your first booking" : `Spend ${baht(t.min)}+`}</p></div>
                    <ul className="space-y-2 p-4 text-xs font-semibold text-navy/75">{t.perks.map((p) => <li key={p} className="flex items-start gap-2"><LuCircleCheck size={14} className="mt-px shrink-0 text-teal" />{p}</li>)}</ul>
                  </article>
                ))}
              </div>
            </section>
          </>
        )}

        {/* ═════ SAVED ═════ */}
        {tab === "saved" && (
          <section>
            <SectionHead eyebrow="Wishlist" title="Saved trips" action={<Link to="/destinations" className="flex items-center gap-1 text-xs font-extrabold text-teal hover:gap-2">Find more <LuArrowRight size={14} /></Link>} />
            {saved.length ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {saved.map((s) => s.kind === "pkg" ? <PackageCard key={s.id} pkg={s.data} onQuote={quotePkg} /> : (
                  <Link key={s.id} to={`/destinations/${s.data.id}`} className="card card-hover group relative block overflow-hidden"><div className="relative h-44"><Photo src={s.data.img} alt="" className="absolute inset-0" imgClassName="transition-transform duration-700 group-hover:scale-110" /><div className="absolute inset-0 bg-gradient-to-t from-navy/80 via-transparent to-transparent" /><HeartButton id={s.id} className="absolute right-2.5 top-2.5" size={15} /><div className="absolute bottom-3 left-3 text-white"><p className="text-lg font-extrabold leading-tight">{s.data.name}</p><p className="text-xs text-white/80">{s.data.sea}</p></div></div></Link>
                ))}
              </div>
            ) : <Empty icon={LuHeart} title="Nothing saved yet" text="Tap the heart on any package or destination to keep it here for later." cta={<Link to="/destinations" className="btn btn-primary mt-4">Browse destinations</Link>} />}
          </section>
        )}

        {/* ═════ PROFILE ═════ */}
        {tab === "profile" && (
          <div className="grid gap-5 lg:grid-cols-[1.1fr_.9fr]">
            <section className="card overflow-hidden">
              <div className="flex items-center justify-between bg-navy px-5 py-4 text-white">
                <div className="flex items-center gap-3"><span className={`grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br text-lg font-extrabold ${tier.grad}`}>{customer.name?.slice(0, 1).toUpperCase()}</span><div><h2 className="font-extrabold">{customer.name}</h2><p className="text-xs text-white/70">{customer.email}</p></div></div>
                <button type="button" onClick={() => { setEditing(!editing); setMessage(""); }} className="rounded-full border border-white/30 px-3.5 py-1.5 text-xs font-extrabold transition hover:bg-white hover:text-navy">{editing ? "Cancel" : "Edit profile"}</button>
              </div>
              <div className="p-5">
                {message && <p className="mb-3 rounded-lg bg-teal/10 px-3 py-2 text-xs font-semibold text-teal">{message}</p>}
                {editing ? (
                  <form onSubmit={save} className="grid gap-3 sm:grid-cols-2">
                    <label className="block text-xs font-bold text-navy/60 sm:col-span-2">Full name<input required value={form.name || ""} onChange={set("name")} className="input mt-1" /></label>
                    <label className="block text-xs font-bold text-navy/60">Phone<input value={form.phone || ""} onChange={set("phone")} className="input mt-1" /></label>
                    <label className="block text-xs font-bold text-navy/60">City<input value={form.city || ""} onChange={set("city")} className="input mt-1" /></label>
                    <label className="block text-xs font-bold text-navy/60 sm:col-span-2">Country<input value={form.country || ""} onChange={set("country")} className="input mt-1" /></label>
                    <label className="block text-xs font-bold text-navy/60 sm:col-span-2">Address<textarea value={form.address || ""} onChange={set("address")} className="input mt-1 min-h-20" /></label>
                    <button disabled={saving} className="btn btn-primary sm:col-span-2">{saving ? <LuLoaderCircle className="animate-spin" /> : <LuSave />}Save profile</button>
                  </form>
                ) : (
                  <dl className="grid gap-4 sm:grid-cols-2">
                    {[[LuPhone, "Phone", customer.phone, "Add your phone number"], [LuMapPin, "Location", [customer.city, customer.country].filter(Boolean).join(", "), "Add your location"], [LuMail, "Email", customer.email, ""], [LuMapPin, "Address", customer.address, "Add your address"]].map(([I, l, v, empty]) => <div key={l} className="flex items-start gap-3 rounded-xl bg-navy/[.03] p-3"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-teal/10 text-teal"><I size={15} /></span><div className="min-w-0"><dt className="text-[10px] font-bold uppercase tracking-wider text-navy/45">{l}</dt><dd className={`mt-0.5 break-words text-sm font-semibold ${v ? "" : "text-navy/40"}`}>{v || empty}</dd></div></div>)}
                  </dl>
                )}
              </div>
            </section>
            <section className="space-y-4">
              <div className="card p-5"><h3 className="flex items-center gap-2 font-extrabold"><LuHeadset size={17} className="text-teal" />Need a hand?</h3><p className="mt-1 text-sm text-navy/60">Our Pattaya team replies within minutes on WhatsApp.</p><div className="mt-3 grid gap-2"><a href={waLink("Hi TripNest, I need help")} target="_blank" rel="noreferrer" className="btn btn-primary"><FaWhatsapp size={16} />WhatsApp support</a><a href={`tel:${CONTACT.tel}`} className="btn btn-ghost"><LuPhone size={15} />{CONTACT.phone}</a><a href={`mailto:${CONTACT.email}`} className="btn btn-ghost"><LuMail size={15} />{CONTACT.email}</a></div></div>
              <div className="card p-5"><h3 className="flex items-center gap-2 font-extrabold"><LuClock size={17} className="text-teal" />Account</h3><p className="mt-1 text-sm text-navy/60">Signed in as <b className="text-navy">{customer.email}</b></p><button type="button" onClick={() => { logout(); navigate("/"); }} className="btn btn-ghost mt-3 w-full !text-rose-600 hover:!border-rose-300 hover:!text-rose-700"><LuLogOut size={15} />Log out</button></div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
