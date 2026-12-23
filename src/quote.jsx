import { createContext, useContext, useEffect, useState } from "react";
import { LuX, LuArrowRight, LuUsers, LuBriefcase } from "react-icons/lu";
import { IMG } from "./images.js";
import Photo from "./components/Photo.jsx";
import { submitLead, LeadSuccess } from "./leads.jsx";
import { useAuth } from "./auth.jsx";
import { createCustomerBooking } from "./publicApi.js";
import { Link } from "./router.jsx";

const Ctx = createContext(null);
export const useQuote = () => useContext(Ctx);

export function QuoteProvider({ children }) {
  const [open, setOpen] = useState(false);
  const [preset, setPreset] = useState({});
  const openQuote = (p = {}) => { setPreset(p); setOpen(true); };
  return (
    <Ctx.Provider value={{ openQuote }}>
      {children}
      {open && <QuoteModal preset={preset} onClose={() => setOpen(false)} />}
    </Ctx.Provider>
  );
}

const today = () => new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD in the visitor's own time zone
const field = "input mt-1 font-normal !text-base sm:!text-sm"; // 16px on phones stops iOS zooming in on focus

function Field({ label, required, className = "", children }) {
  return (
    <label className={`block text-xs font-bold text-navy/70 ${className}`}>
      {label}{required && <span className="text-rose-600" aria-hidden> *</span>}
      {children}
    </label>
  );
}

// Destination to pre-fill when the form is opened from a destination or place page.
const presetDestination = ({ type, service }) =>
  type === "package" ? service : service?.match(/(?:trip to|hotel in) (.+)$/i)?.[1] || "";

function QuoteModal({ preset, onClose }) {
  const [type, setType] = useState(preset.type || "traveller");
  const [sent, setSent] = useState(false);
  const [booked, setBooked] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { user } = useAuth();
  useEffect(() => {
    const k = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", k);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", k); document.body.style.overflow = ""; };
  }, [onClose]);

  const submit = async (event) => {
    event.preventDefault();
    if (preset.catalogId && !user) { setError("Please sign in or create an account before booking this trip."); return; }
    const fields = {};
    for (const [key, value] of new FormData(event.currentTarget)) if (value.trim()) fields[key] = value.trim();
    // One readable summary, so every detail reaches the team even if the server only stores the message.
    const summary = [
      preset.service && `Interested in: ${preset.service}`,
      fields.company && `Company: ${fields.company}`,
      `Destination: ${fields.destination}`,
      `Adults: ${fields.adults}, Kids: ${fields.kids}`,
      fields.travelDate && `Travelling date: ${fields.travelDate}`,
      fields.nights && `Nights: ${fields.nights}`,
      fields.departureCity && `Departure city: ${fields.departureCity}`,
      fields.flightsBooked && `Flights already booked: ${fields.flightsBooked}`,
    ].filter(Boolean).join("\n");
    setBusy(true); setError("");
    try {
      if (preset.catalogId) {
        const result = await createCustomerBooking({
          catalogId: preset.catalogId,
          travelDate: fields.travelDate,
          travellers: String(Number(fields.adults) + Number(fields.kids)),
          specialRequests: `Name: ${fields.name}\nEmail: ${fields.email}\nPhone: ${fields.phone}\n${summary}`,
        });
        setBooked(result.data);
      } else {
        const interest = preset.service ? { interestedIn: preset.service } : {};
        setSent(await submitLead("Quote", { ...fields, ...interest, audience: type }, { message: summary }));
      }
    } catch (requestError) { setError(requestError.message || "Unable to submit your request."); }
    finally { setBusy(false); }
  };

  return (
    <div className="fixed inset-0 z-[100] grid place-items-center bg-navy/70 p-3 sm:p-4 backdrop-blur-sm animate-[fadein_.25s_ease]" onMouseDown={(e) => e.target === e.currentTarget && onClose()} role="dialog" aria-modal="true" aria-label="Get free quote">
      <div className="relative flex max-h-[calc(100dvh-1.5rem)] w-full max-w-xl flex-col animate-[pop_.35s_cubic-bezier(.2,.8,.2,1)] overflow-hidden rounded-3xl bg-white shadow-2xl">
        <button onClick={onClose} aria-label="Close" className="absolute right-2.5 top-2.5 z-10 grid h-8 w-8 place-items-center rounded-full bg-white text-navy shadow-lg transition hover:bg-teal hover:text-white"><LuX size={16} /></button>
        <div className="relative h-16 shrink-0 sm:h-24">
          <Photo src={IMG.hero} alt="" className="absolute inset-0" />
          <div className="absolute inset-0 bg-gradient-to-t from-navy/80 to-navy/10" />
          <p className="absolute bottom-3 left-5 text-xl font-extrabold text-white sm:text-2xl">Special Offers</p>
        </div>

        {booked ? (
          <div className="grid place-items-center p-8 text-center">
            <span className="grid h-14 w-14 place-items-center rounded-full bg-teal text-white"><LuArrowRight size={26} /></span>
            <h3 className="mt-4 text-xl font-extrabold">Booking request received</h3>
            <p className="mt-1.5 max-w-sm text-sm text-navy/65">Your reference is <strong>{booked.id}</strong>. Our reservations team will confirm availability and payment details shortly.</p>
            <button onClick={onClose} className="btn btn-primary mt-5">Done</button>
          </div>
        ) : sent ? (
          <LeadSuccess result={sent} onClose={onClose} className="p-8" />
        ) : (
          <form onSubmit={submit} className="flex min-h-0 flex-col">
            <div className="grid min-h-0 grid-cols-2 content-start gap-3 overflow-y-auto p-4 sm:p-5">
              <div className="col-span-2 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-lg font-extrabold">{preset.catalogId ? "Book this trip" : "Get a Free Quote"}</h3>
                <div className="inline-flex rounded-full bg-navy/[.06] p-1 text-xs font-bold">
                  {[["traveller", "Traveller", LuUsers], ["business", "Business", LuBriefcase]].map(([k, l, I]) => {
                    const active = k === "business" ? type === k : type !== "business";
                    return <button type="button" key={k} onClick={() => setType(k)} aria-pressed={active} className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 transition ${active ? "bg-navy text-white" : "text-navy/70"}`}><I size={14} />{l}</button>;
                  })}
                </div>
              </div>

              <Field label="Name" required className="col-span-2 sm:col-span-1"><input required name="name" autoComplete="name" defaultValue={user?.name || ""} className={field} placeholder="Your full name" /></Field>
              <Field label="Email Address" required className="col-span-2 sm:col-span-1"><input required name="email" type="email" autoComplete="email" defaultValue={user?.email || ""} className={field} placeholder="you@example.com" /></Field>
              <Field label="Contact Number" required className="col-span-2 sm:col-span-1"><input required name="phone" type="tel" autoComplete="tel" pattern={"[0-9+\\(\\)\\- ]{7,20}"} title="Enter a valid phone number (at least 7 digits)" className={field} placeholder="With country code" /></Field>
              <Field label="Destination" required className="col-span-2 sm:col-span-1"><input required name="destination" defaultValue={presetDestination(preset)} className={field} placeholder="Where do you want to go?" /></Field>
              {type === "business" && <Field label="Company Name" required className="col-span-2"><input required name="company" autoComplete="organization" className={field} /></Field>}

              <Field label="Number of Adults" required><input required name="adults" type="number" inputMode="numeric" min="1" max="500" step="1" className={field} placeholder="2" /></Field>
              <Field label="Number of Kids" required><input required name="kids" type="number" inputMode="numeric" min="0" max="500" step="1" className={field} placeholder="0" /></Field>
              <Field label="Travelling Date" required={Boolean(preset.catalogId)}><input required={Boolean(preset.catalogId)} name="travelDate" type="date" min={today()} className={`${field} min-h-[46px] sm:min-h-[42px]`} /></Field>
              <Field label="Number of Nights"><input name="nights" type="number" inputMode="numeric" min="0" max="365" step="1" className={field} placeholder="4" /></Field>
              <Field label="Departure City" className="col-span-2"><input name="departureCity" className={field} placeholder="City you are flying from" /></Field>

              <fieldset className="col-span-2">
                <legend className="text-xs font-bold text-navy/70">Are your flights already booked?</legend>
                <div className="mt-1 grid grid-cols-2 gap-3">
                  {["Yes", "No"].map((v) => (
                    <label key={v} className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-navy/15 py-2.5 text-sm font-bold transition has-[:checked]:border-teal has-[:checked]:bg-teal/10 has-[:checked]:text-teal">
                      <input type="radio" name="flightsBooked" value={v} className="accent-teal" />{v}
                    </label>
                  ))}
                </div>
              </fieldset>
            </div>

            <div className="shrink-0 border-t border-navy/10 p-4 sm:px-5">
              {error && <p role="alert" className="mb-2 rounded-lg bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-600">{error} {!user && preset.catalogId && <Link to="/login" onClick={onClose} className="underline">Log in</Link>}</p>}
              <button disabled={busy} className="btn btn-primary w-full !py-3.5 !text-base disabled:opacity-60">{busy ? "Submitting…" : preset.catalogId ? "Request booking" : "Submit"} <LuArrowRight /></button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
