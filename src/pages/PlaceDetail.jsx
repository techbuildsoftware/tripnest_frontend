import { useEffect, useMemo, useState } from "react";
import {
  LuArrowRight, LuMapPin, LuClock, LuSun, LuWallet, LuSparkles, LuChevronRight, LuChevronDown, LuShare2, LuNavigation, LuExternalLink,
  LuLightbulb, LuCamera, LuCheck, LuBookOpen,
} from "react-icons/lu";
import { Link } from "../router.jsx";
import { useQuote } from "../quote.jsx";
import { useSeo, SITE } from "../seo.js";
import { HeartButton } from "../wishlist.jsx";
import { waLink } from "../leads.jsx";
import { track } from "../analytics.jsx";
import { CTA } from "./Home.jsx";
import { Pic, useWikiImages } from "../components/WorldExplorer.jsx";
import { findPlace, placePath } from "../worldData.js";

/* ───────── Wikipedia: one call for full article text + big photo + coordinates ───────── */
const cache = new Map();
const SKIP = /^(references?|external links?|see also|notes?|further reading|gallery|bibliography|sources?|footnotes?|citations?|in popular culture|in media)$/i;

function parseSections(text) {
  const lines = (text || "").split("\n");
  const intro = [], secs = [];
  let cur = null;
  for (const raw of lines) {
    const m = raw.match(/^(={2,})\s*(.+?)\s*\1\s*$/);
    if (m) {
      if (m[1].length === 2) { cur = { title: m[2], body: [] }; secs.push(cur); }
      continue; // deeper headings are folded into their parent section
    }
    const t = raw.trim();
    if (!t) continue;
    (cur ? cur.body : intro).push(t);
  }
  const clip = (arr, max) => { let out = "", n = 0; for (const p of arr) { if (n >= 2 || out.length > max) break; out += (out ? "\n\n" : "") + p; n++; } return out.length > max + 200 ? out.slice(0, out.lastIndexOf(". ", max + 150) + 1) || out.slice(0, max) : out; };
  return {
    intro: intro.slice(0, 4),
    sections: secs.filter((s) => !SKIP.test(s.title) && s.body.join("").length > 80).slice(0, 5).map((s) => ({ title: s.title, text: clip(s.body, 650) })),
  };
}

async function loadPage(title) {
  if (cache.has(title)) return cache.get(title);
  const api = "https://en.wikipedia.org/w/api.php?format=json&origin=*&redirects=1&titles=" + encodeURIComponent(title);
  const [a, m] = await Promise.all([
    fetch(api + "&action=query&prop=extracts|pageimages|coordinates&explaintext=1&exsectionformat=wiki&pithumbsize=1600").then((r) => r.json()),
    fetch("https://en.wikipedia.org/api/rest_v1/page/media-list/" + encodeURIComponent(title.replace(/ /g, "_")) + "?redirect=true").then((r) => (r.ok ? r.json() : { items: [] })).catch(() => ({ items: [] })),
  ]);
  const pg = Object.values(a.query?.pages || {})[0] || {};
  const { intro, sections } = parseSections(pg.extract);
  const BAD = /\.svg|logo|icon|flag_of|commons-|wikidata|question_book|symbol|map|locator|coat_of_arms|\.ogg|\.webm/i;
  const gallery = (m.items || []).filter((i) => i.type === "image" && i.srcset?.length && !BAD.test(i.title || "")).map((i) => { const s = i.srcset[i.srcset.length - 1].src; return s.startsWith("//") ? "https:" + s : s; });
  const out = { intro, sections, hero: pg.thumbnail?.source || "", gallery: [...new Set(gallery)].slice(0, 9), link: pg.title ? "https://en.wikipedia.org/wiki/" + encodeURIComponent(pg.title.replace(/ /g, "_")) : "" };
  cache.set(title, out);
  return out;
}

function usePage(title, enabled) {
  const [data, setData] = useState(cache.get(title) || null);
  const [state, setState] = useState(cache.has(title) ? "ok" : enabled ? "loading" : "none");
  useEffect(() => {
    if (!enabled) { setData(null); setState("none"); return; }
    if (cache.has(title)) { setData(cache.get(title)); setState("ok"); return; }
    let live = true; setData(null); setState("loading");
    loadPage(title).then((d) => { if (live) { setData(d); setState("ok"); } }).catch(() => live && setState("fail"));
    return () => { live = false; };
  }, [title, enabled]);
  return [data, state];
}

/* small hero-only image for places whose own article is unavailable */
function useHeroOnly(title, enabled) {
  const [src, setSrc] = useState("");
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    loadPage(title).then((d) => live && setSrc(d.hero)).catch(() => {});
    return () => { live = false; };
  }, [title, enabled]);
  return src;
}

const SECTIONS = [["overview", "Overview"], ["about", "Highlights"], ["gallery", "Gallery"], ["map", "Map"], ["nearby", "Nearby"], ["plan", "1-day plan"], ["tips", "Tips"], ["faq", "FAQ"]];
function goTo(id) {
  const el = document.getElementById(id); if (!el) return;
  const offset = window.innerWidth >= 1024 ? 140 : 112;
  window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - offset, behavior: "smooth" });
}
function Head({ id, eyebrow, title, sub }) {
  return (
    <div id={id} className="scroll-mt-32 lg:scroll-mt-36">
      <span className="text-[11px] font-bold uppercase tracking-widest text-teal">{eyebrow}</span>
      <h2 className="mt-0.5 text-xl font-extrabold leading-tight sm:text-2xl">{title}</h2>
      {sub && <p className="mt-1 max-w-2xl text-sm text-navy/60">{sub}</p>}
    </div>
  );
}

export default function PlaceDetail({ countryId, cityId, placeSlug }) {
  const found = findPlace(countryId, cityId, placeSlug);
  const { openQuote } = useQuote();
  const [active, setActive] = useState("overview");
  const [faq, setFaq] = useState(0);
  const [copied, setCopied] = useState(false);
  const [lightbox, setLightbox] = useState("");

  const place = found?.place, city = found?.city, country = found?.country;
  const [page, state] = usePage(place?.wiki, !!place && !place.photoOnly);
  const heroOnly = useHeroOnly(place?.wiki, !!place && place.photoOnly);
  const fb = useWikiImages(found ? [place.wiki, city.places[0].wiki, country.hero] : []);
  const hero = page?.hero || heroOnly || fb(place?.wiki) || fb(city?.places[0].wiki) || fb(country?.hero);
  const path = place ? placePath(country.id, city.id, place) : "";

  useSeo(found ? {
    title: `${place.name}, ${city.name} – travel guide, photos & map | TripNest`,
    description: `${place.desc} Plan your trip to ${place.name} in ${city.name}, ${country.name} with TripNest.`,
    image: hero || undefined,
    jsonLd: [
      { "@context": "https://schema.org", "@type": "TouristAttraction", name: place.name, description: place.desc, url: `${SITE}${path}`, ...(hero ? { image: hero } : {}), containedInPlace: { "@type": "City", name: city.name } },
      { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` },
        { "@type": "ListItem", position: 2, name: "Destinations", item: `${SITE}/destinations` },
        { "@type": "ListItem", position: 3, name: country.name, item: `${SITE}/destinations?c=${country.id}` },
        { "@type": "ListItem", position: 4, name: place.name, item: `${SITE}${path}` },
      ] },
    ],
  } : { title: "Place not found | TripNest", noindex: true });

  useEffect(() => {
    if (!found) return;
    const els = SECTIONS.map(([s]) => document.getElementById(s)).filter(Boolean);
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && setActive(e.target.id)), { rootMargin: "-140px 0px -65% 0px" });
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [path, state]); // eslint-disable-line react-hooks/exhaustive-deps

  const share = async () => {
    const url = window.location.href; track("share", { item: path });
    try {
      if (navigator.share) { await navigator.share({ title: `${place.name} – TripNest`, text: place.desc, url }); return; }
      await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000);
    } catch { window.open(waLink(`Check out ${place.name} on TripNest: ${url}`), "_blank"); }
  };

  const nearby = useMemo(() => (found ? city.places.filter((p) => p.name !== place.name) : []), [found]); // eslint-disable-line react-hooks/exhaustive-deps
  const moreCities = useMemo(() => (found ? country.cities.filter((c) => c.id !== city.id) : []), [found]); // eslint-disable-line react-hooks/exhaustive-deps
  const photoTitles = useMemo(() => [...nearby.map((p) => p.wiki), ...moreCities.map((c) => c.places[0].wiki)], [nearby, moreCities]);
  const [thumbs, setThumbs] = useState({});
  useEffect(() => {
    if (!photoTitles.length) return; let live = true;
    (async () => {
      try {
        const url = "https://en.wikipedia.org/w/api.php?action=query&prop=pageimages&pithumbsize=700&redirects=1&format=json&origin=*&titles=" + encodeURIComponent(photoTitles.join("|"));
        const j = await (await fetch(url)).json(); const q = j.query || {}; const al = {};
        (q.normalized || []).forEach((n) => { al[n.from] = n.to; }); (q.redirects || []).forEach((r) => { al[r.from] = r.to; });
        const by = {}; Object.values(q.pages || {}).forEach((p) => { by[p.title] = p.thumbnail?.source || ""; });
        const out = {}; photoTitles.forEach((t) => { let k = t; for (let n = 0; n < 3 && al[k]; n++) k = al[k]; out[t] = by[k] || ""; });
        if (live) setThumbs(out);
      } catch { /* gradient fallback */ }
    })();
    return () => { live = false; };
  }, [photoTitles.join("|")]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!found) {
    return (
      <section className="grid min-h-[60vh] place-items-center px-5 pt-24 text-center">
        <div><p className="text-6xl font-extrabold text-teal">404</p><p className="mt-2 font-bold">We couldn't find that place.</p><Link to="/destinations" className="btn btn-primary mt-5">All destinations</Link></div>
      </section>
    );
  }

  const q = encodeURIComponent(`${place.name}, ${city.name}, ${country.name}`);
  const facts = [
    [LuMapPin, "Location", `${city.name}, ${country.name}`], [LuSun, "Best time", country.facts.best], [LuClock, "Ideal stay", country.facts.stay],
    [LuWallet, "Currency", country.facts.currency], [LuSparkles, "Known for", country.facts.vibe],
  ];
  const intro = page?.intro?.length ? page.intro : [];
  const slots = ["Morning", "Late morning", "Afternoon", "Evening"];
  const plan = [place, ...nearby].slice(0, 4);
  const faqs = [
    [`What is the best time to visit ${place.name}?`, `The best months for ${country.name} are generally ${country.facts.best}. Mornings and weekdays are usually quieter at popular sights like ${place.name}.`],
    [`How many days do I need in ${city.name}?`, `Most travellers spend ${country.facts.stay} on a trip to ${country.name}. ${city.name} itself works well as a 1–3 day stop, depending on how many of its ${city.places.length} top places you want to see.`],
    [`What currency is used in ${country.name}?`, `${country.facts.currency}. Carry a card for larger spends and a little cash for markets, taxis and small entrance fees.`],
    [`Can TripNest plan a trip to ${place.name}?`, `Yes — tell us your dates and group size and we'll put together flights, hotels, transfers and tours for ${city.name}. Request a free quote in one working day.`],
  ];
  const tips = [
    `Go early in the morning to beat crowds and heat at ${place.name}.`,
    "Check opening hours and any dress code before you go – many landmarks close on certain days or ask for modest clothing.",
    "Book tickets and popular tours in advance during peak season.",
    `Keep ${country.facts.currency.split("(")[0].trim()} handy and confirm local entry rules, visas and travel insurance well before departure.`,
  ];

  return (
    <>
      {/* Hero */}
      <section className="relative isolate overflow-hidden pt-14 text-white lg:pt-[86px]">
        <Pic src={hero} alt={place.name} className="!absolute inset-0 -z-20 !rounded-none" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-navy/90 via-navy/65 to-navy/15" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-navy/60 via-transparent to-navy/85" />
        <div className="wrap pb-8 pt-8 sm:pt-12 lg:pb-10">
          <nav className="flex flex-wrap items-center gap-1 text-[12px] font-semibold text-white/75" aria-label="Breadcrumb">
            <Link to="/" className="hover:text-white">Home</Link><LuChevronRight size={12} />
            <Link to="/destinations" className="hover:text-white">Destinations</Link><LuChevronRight size={12} />
            <Link to={`/destinations?c=${country.id}`} className="hover:text-white">{country.name}</Link><LuChevronRight size={12} />
            <span className="text-white">{place.name}</span>
          </nav>
          <p className="mt-4 text-xs font-bold uppercase tracking-widest text-sun">{country.flag} {city.name} · {country.name}</p>
          <h1 className="mt-1 max-w-3xl text-4xl font-extrabold leading-none tracking-tight drop-shadow-lg sm:text-6xl">{place.name}</h1>
          <p className="mt-3 max-w-2xl text-base text-white drop-shadow sm:text-lg">{place.desc}</p>
          <div className="mt-5 flex flex-wrap gap-2">
            <button onClick={() => openQuote({ type: "package", service: `${place.name}, ${city.name}` })} className="btn btn-sun">Plan my trip <LuArrowRight size={14} /></button>
            <a href={`https://www.google.com/maps/search/?api=1&query=${q}`} target="_blank" rel="noreferrer" className="btn border border-white/50 text-white hover:bg-white hover:text-navy"><LuNavigation size={14} /> Directions</a>
            <button type="button" onClick={share} className="btn border border-white/50 text-white hover:bg-white hover:text-navy"><LuShare2 size={14} />{copied ? "Link copied!" : "Share"}</button>
            <HeartButton id={`place:${country.id}/${city.id}/${placeSlug}`} className="!h-10 !w-10" size={18} />
          </div>
        </div>
      </section>

      {/* Sticky nav */}
      <div className="sticky top-14 z-30 border-b border-navy/10 bg-white/95 backdrop-blur lg:top-[86px]">
        <nav className="wrap no-scrollbar flex gap-1 overflow-x-auto py-1.5" aria-label="Sections">
          {SECTIONS.filter(([s]) => (s !== "about" || page?.sections?.length) && (s !== "gallery" || page?.gallery?.length)).map(([s, l]) => (
            <button key={s} type="button" onClick={() => { setActive(s); goTo(s); }} className={`shrink-0 rounded-full px-3.5 py-1.5 text-[12px] font-bold transition ${active === s ? "bg-navy text-white" : "text-navy/70 hover:bg-navy/5 hover:text-navy"}`}>{l}</button>
          ))}
        </nav>
      </div>

      <div className="wrap space-y-10 py-8 sm:space-y-12 sm:py-10">
        {/* Quick facts */}
        <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-5">
          {facts.map(([I, l, v]) => (
            <div key={l} className="card flex items-start gap-2.5 p-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-teal/10 text-teal"><I size={18} /></span>
              <div className="min-w-0"><p className="text-[10px] font-bold uppercase tracking-widest text-navy/45">{l}</p><p className="mt-0.5 text-[13px] font-bold leading-snug">{v}</p></div>
            </div>
          ))}
        </div>

        {/* Overview */}
        <section className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
          <div>
            <Head id="overview" eyebrow="Overview" title={`About ${place.name}`} />
            <p className="mt-3 text-[15px] font-semibold leading-relaxed text-navy">{place.desc}</p>
            {state === "loading" && <div className="mt-3 space-y-2">{[1, 2, 3, 4, 5].map((i) => <div key={i} className="h-3 animate-pulse rounded bg-navy/10" style={{ width: `${100 - i * 7}%` }} />)}</div>}
            <div className="mt-3 space-y-3 text-[15px] leading-relaxed text-navy/75">{intro.map((t, i) => <p key={i}>{t}</p>)}</div>
            {state === "fail" && <p className="mt-3 text-xs text-navy/50">More details couldn't be loaded right now — please check your connection and refresh.</p>}
            <ul className="mt-4 grid gap-2 sm:grid-cols-2">
              {[`Located in ${city.name}, ${country.name}`, `Best visited ${country.facts.best}`, `Pairs well with ${nearby[0]?.name || city.name}`, `Ideal for ${country.facts.vibe.toLowerCase()} travellers`].map((w) => <li key={w} className="flex items-center gap-2 rounded-xl bg-teal/[.07] px-3 py-2 text-[13px] font-bold"><LuCheck className="shrink-0 text-teal" size={16} />{w}</li>)}
            </ul>
          </div>
          <div className="grid grid-cols-2 gap-2.5 self-start">
            <Pic src={hero} alt={place.name} className="col-span-2 aspect-[16/10] rounded-2xl" />
            {(page?.gallery || []).slice(0, 2).map((g) => <Pic key={g} src={g} alt="" className="aspect-[4/3] rounded-2xl" />)}
          </div>
        </section>

        {/* Wikipedia sections */}
        {page?.sections?.length > 0 && (
          <section>
            <Head id="about" eyebrow="Highlights" title={`More about ${place.name}`} sub="Good to know before you go." />
            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
              {page.sections.map((s) => (
                <article key={s.title} className="card p-4">
                  <h3 className="flex items-center gap-2 text-[15px] font-extrabold"><span className="grid h-7 w-7 place-items-center rounded-lg bg-teal/10 text-teal"><LuBookOpen size={14} /></span>{s.title}</h3>
                  <div className="mt-2 space-y-2 text-[13px] leading-relaxed text-navy/70">{s.text.split("\n\n").map((t, i) => <p key={i}>{t}</p>)}</div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* Gallery */}
        {page?.gallery?.length > 0 && (
          <section>
            <Head id="gallery" eyebrow="Gallery" title={`${place.name} in pictures`} />
            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
              {page.gallery.map((g, i) => (
                <button key={g} type="button" onClick={() => setLightbox(g)} aria-label={`Open photo ${i + 1}`} className={`group overflow-hidden rounded-2xl ${i === 0 ? "col-span-2 row-span-2" : ""}`}>
                  <Pic src={g} alt={`${place.name} photo ${i + 1}`} className={i === 0 ? "aspect-square h-full w-full" : "aspect-[4/3]"} />
                </button>
              ))}
            </div>
            <p className="mt-2 flex items-center gap-1 text-[11px] text-navy/45"><LuCamera size={12} /> Photos from Wikimedia Commons, used under their respective free licences.</p>
          </section>
        )}

        {/* Map */}
        <section>
          <Head id="map" eyebrow="Map" title={`Where is ${place.name}?`} />
          <div className="mt-4 overflow-hidden rounded-2xl border border-navy/10">
            <iframe title={`Map of ${place.name}`} loading="lazy" className="h-72 w-full sm:h-96" src={`https://www.google.com/maps?q=${q}&output=embed`} />
          </div>
          <a href={`https://www.google.com/maps/search/?api=1&query=${q}`} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-navy/15 px-4 py-2 text-xs font-extrabold text-navy transition hover:border-teal hover:text-teal"><LuNavigation size={13} /> Get directions <LuExternalLink size={11} /></a>
        </section>

        {/* Nearby */}
        {nearby.length > 0 && (
          <section>
            <Head id="nearby" eyebrow="Nearby" title={`More places in ${city.name}`} sub="Combine these on the same trip." />
            <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
              {nearby.map((p) => (
                <Link key={p.name} to={placePath(country.id, city.id, p)} className="group card card-hover block overflow-hidden">
                  <Pic src={thumbs[p.wiki]} alt={p.name} className="aspect-[4/3]" />
                  <div className="p-3"><h3 className="text-sm font-extrabold">{p.name}</h3><p className="mt-1 line-clamp-2 text-xs text-navy/65">{p.desc}</p><span className="mt-2 inline-flex items-center gap-1 text-[11px] font-extrabold text-teal transition group-hover:gap-2">View details <LuArrowRight size={12} /></span></div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* 1-day plan */}
        <section>
          <Head id="plan" eyebrow="Suggested plan" title={`A 1-day plan in ${city.name}`} sub="A simple starting point — we'll tailor timings, transfers and tickets for you." />
          <ol className="mt-4 space-y-2.5">
            {plan.map((p, i) => (
              <li key={p.name} className="card flex items-start gap-3 p-3.5">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-navy text-sm font-extrabold text-white">{i + 1}</span>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-widest text-teal">{slots[i]}</p>
                  <Link to={placePath(country.id, city.id, p)} className="text-[15px] font-extrabold hover:text-teal">{p.name}</Link>
                  <p className="mt-0.5 text-[13px] text-navy/65">{p.desc}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* Tips */}
        <section>
          <Head id="tips" eyebrow="Tips" title="Travel tips" />
          <ul className="mt-4 grid gap-2.5 md:grid-cols-2">
            {tips.map((t) => <li key={t} className="card flex items-start gap-2.5 p-3.5 text-[13px] leading-relaxed text-navy/75"><LuLightbulb size={16} className="mt-0.5 shrink-0 text-sun" />{t}</li>)}
          </ul>
        </section>

        {/* FAQ */}
        <section>
          <Head id="faq" eyebrow="FAQ" title={`${place.name} – common questions`} />
          <div className="mt-4 space-y-2">
            {faqs.map(([qq, a], i) => (
              <div key={qq} className="card overflow-hidden">
                <button type="button" onClick={() => setFaq(faq === i ? -1 : i)} className="flex w-full items-center justify-between gap-3 p-3.5 text-left text-sm font-extrabold" aria-expanded={faq === i}>{qq}<LuChevronDown size={16} className={`shrink-0 transition ${faq === i ? "rotate-180" : ""}`} /></button>
                {faq === i && <p className="px-3.5 pb-3.5 text-[13px] leading-relaxed text-navy/70">{a}</p>}
              </div>
            ))}
          </div>
        </section>

        {/* More cities */}
        {moreCities.length > 0 && (
          <section>
            <Head eyebrow={`More in ${country.name}`} title={`Explore other cities in ${country.name}`} />
            <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
              {moreCities.map((c) => (
                <Link key={c.id} to={placePath(country.id, c.id, c.places[0])} className="group card card-hover block overflow-hidden">
                  <Pic src={thumbs[c.places[0].wiki]} alt={c.name} className="aspect-[4/3]">
                    <div className="absolute inset-0 bg-gradient-to-t from-navy/80 via-transparent to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 p-3 text-white"><p className="text-base font-extrabold leading-tight">{c.name}</p><p className="text-[11px] text-white/80">{c.places.length} places</p></div>
                  </Pic>
                </Link>
              ))}
            </div>
          </section>
        )}

        <p className="text-[11px] leading-relaxed text-navy/45">
          Descriptions are summarised from Wikipedia{page?.link && <> (<a href={page.link} target="_blank" rel="noreferrer" className="underline hover:text-teal">source article</a>, CC BY-SA)</>}. Facts such as best time and currency are indicative — please confirm before you travel.
        </p>
      </div>

      <CTA />

      {lightbox && (
        <div className="fixed inset-0 z-[95] grid place-items-center bg-navy/90 p-4" onClick={() => setLightbox("")} role="dialog" aria-modal="true">
          <img src={lightbox} alt={place.name} className="max-h-[90vh] max-w-full rounded-xl object-contain" />
          <button type="button" aria-label="Close" className="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-full bg-white text-navy">✕</button>
        </div>
      )}
    </>
  );
}
