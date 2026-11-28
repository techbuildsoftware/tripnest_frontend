import { useEffect, useMemo, useState } from "react";
import { LuArrowRight, LuCalendarDays, LuWallet, LuClock, LuSparkles, LuMapPin, LuGlobe } from "react-icons/lu";
import { Link } from "../router.jsx";
import { useQuote } from "../quote.jsx";
import SectionTitle from "./SectionTitle.jsx";
import { COUNTRIES, WORLD_STATS, placePath } from "../worldData.js";

/* ── Wikipedia lead-photo loader (batched, cached in sessionStorage) ── */
const mem = new Map();
const KEY = "tn-wiki-img-v1";
try { Object.entries(JSON.parse(sessionStorage.getItem(KEY) || "{}")).forEach(([k, v]) => mem.set(k, v)); } catch { /* ignore */ }
const persist = () => { try { sessionStorage.setItem(KEY, JSON.stringify(Object.fromEntries(mem))); } catch { /* ignore */ } };

async function loadImages(titles) {
  const need = [...new Set(titles)].filter((t) => !mem.has(t));
  for (let i = 0; i < need.length; i += 40) {
    const chunk = need.slice(i, i + 40);
    try {
      const url = "https://en.wikipedia.org/w/api.php?action=query&prop=pageimages&pithumbsize=900&redirects=1&format=json&origin=*&titles=" + encodeURIComponent(chunk.join("|"));
      const j = await (await fetch(url)).json();
      const q = j.query || {};
      const alias = {};
      (q.normalized || []).forEach((n) => { alias[n.from] = n.to; });
      (q.redirects || []).forEach((r) => { alias[r.from] = r.to; });
      const byTitle = {};
      Object.values(q.pages || {}).forEach((p) => { byTitle[p.title] = p.thumbnail?.source || ""; });
      chunk.forEach((t) => {
        let k = t; for (let n = 0; n < 3 && alias[k]; n++) k = alias[k];
        mem.set(t, byTitle[k] || "");
      });
    } catch { /* offline – leave unset so cards show the gradient fallback */ }
  }
  persist();
}

export function useWikiImages(titles) {
  const sig = titles.join("|");
  const [, tick] = useState(0);
  useEffect(() => {
    let live = true;
    loadImages(titles).then(() => live && tick((n) => n + 1));
    return () => { live = false; };
  }, [sig]); // eslint-disable-line react-hooks/exhaustive-deps
  return (t) => mem.get(t) || "";
}

export function Pic({ src, alt, className = "", children }) {
  const [bad, setBad] = useState(false);
  return (
    <div className={`relative overflow-hidden bg-gradient-to-br from-navy via-[#1d4a7a] to-teal ${className}`}>
      {src && !bad && <img src={src} alt={alt} loading="lazy" onError={() => setBad(true)} className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-110" />}
      {(!src || bad) && <LuMapPin className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-white/30" size={34} />}
      {children}
    </div>
  );
}


export default function WorldExplorer() {
  const { openQuote } = useQuote();
  const [cid, setCid] = useState("thailand");
  const country = COUNTRIES.find((c) => c.id === cid) || COUNTRIES[0];
  const [cityId, setCityId] = useState(country.cities[0].id);
  const city = country.cities.find((c) => c.id === cityId) || country.cities[0];

  useEffect(() => { setCityId(country.cities[0].id); }, [cid]); // eslint-disable-line react-hooks/exhaustive-deps

  const titles = useMemo(() => [country.hero, ...country.cities.flatMap((c) => c.places.slice(0, 1).map((p) => p.wiki)), ...city.places.map((p) => p.wiki)], [country, city]);
  const img = useWikiImages(titles);

  const facts = [
    [LuCalendarDays, "Best time", country.facts.best],
    [LuWallet, "Currency", country.facts.currency],
    [LuClock, "Ideal stay", country.facts.stay],
    [LuSparkles, "Known for", country.facts.vibe],
  ];

  return (
    <section id="explore-world" className="wrap sec !pt-2">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <SectionTitle center={false} eyebrow="Explore the world" title="Where do you want to go?" sub={`${WORLD_STATS.countries} top countries · ${WORLD_STATS.cities} cities · ${WORLD_STATS.places}+ places to visit — pick a country, then a city.`} />
        <button onClick={() => openQuote({ type: "package", service: country.name })} className="hidden items-center gap-1 text-xs font-extrabold uppercase tracking-widest text-teal hover:gap-2 sm:flex"><LuGlobe size={14} /> Custom trip anywhere <LuArrowRight size={14} /></button>
      </div>

      {/* country selector */}
      <div className="no-scrollbar -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        {COUNTRIES.map((c) => (
          <button key={c.id} onClick={() => setCid(c.id)}
            className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition sm:text-sm ${c.id === cid ? "border-navy bg-navy text-white shadow" : "border-navy/15 bg-white text-navy hover:border-teal hover:text-teal"}`}>
            <span className="text-base leading-none">{c.flag}</span>{c.name}
          </button>
        ))}
      </div>

      {/* country banner */}
      <div className="mt-4 overflow-hidden rounded-3xl border border-navy/10 bg-white shadow-sm">
        <Pic src={img(country.hero)} alt={country.name} className="group h-44 sm:h-56">
          <div className="absolute inset-0 bg-gradient-to-t from-navy/90 via-navy/30 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-4 text-white sm:p-6">
            <p className="text-xs font-bold uppercase tracking-widest text-sun">{country.flag} {country.cities.length} cities to explore</p>
            <h3 className="mt-1 text-2xl font-extrabold sm:text-4xl">{country.name}</h3>
            <p className="mt-1 max-w-2xl text-xs text-white/85 sm:text-sm">{country.tagline}</p>
          </div>
        </Pic>
        <div className="grid grid-cols-2 divide-navy/10 sm:grid-cols-4 sm:divide-x">
          {facts.map(([Icon, k, v]) => (
            <div key={k} className="flex items-center gap-2.5 border-t border-navy/10 p-3 sm:border-t-0 sm:p-4">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-teal/10 text-teal"><Icon size={15} /></span>
              <div className="min-w-0"><p className="text-[10px] font-bold uppercase tracking-wider text-navy/50">{k}</p><p className="truncate text-xs font-extrabold text-navy sm:text-sm">{v}</p></div>
            </div>
          ))}
        </div>
      </div>

      {/* city tabs */}
      <div className="no-scrollbar -mx-4 mt-5 flex gap-1.5 overflow-x-auto border-b border-navy/10 px-4 sm:mx-0 sm:px-0">
        {country.cities.map((c) => (
          <button key={c.id} onClick={() => setCityId(c.id)}
            className={`-mb-px shrink-0 border-b-2 px-3.5 py-2 text-sm font-extrabold transition ${c.id === city.id ? "border-teal text-teal" : "border-transparent text-navy/60 hover:text-navy"}`}>
            {c.name}
          </button>
        ))}
      </div>

      {/* city detail */}
      <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
        <div className="max-w-2xl">
          <h4 className="text-lg font-extrabold text-navy sm:text-xl">Top places in {city.name}</h4>
          <p className="mt-1 text-sm text-navy/70">{city.blurb}</p>
        </div>
        <div className="flex gap-2">
          {city.to && <Link to={city.to} className="inline-flex items-center gap-1 rounded-full border border-navy/15 bg-white px-4 py-2 text-xs font-extrabold text-navy transition hover:border-teal hover:text-teal">View packages <LuArrowRight size={13} /></Link>}
          <button onClick={() => openQuote({ type: "package", service: `${city.name}, ${country.name}` })} className="inline-flex items-center gap-1 rounded-full bg-teal px-4 py-2 text-xs font-extrabold text-white transition hover:bg-navy">Plan {city.name} trip <LuArrowRight size={13} /></button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
        {city.places.map((p, i) => (
          <Link key={p.name} to={placePath(country.id, city.id, p)} aria-label={`View details of ${p.name}`}
            className={`group card card-hover block overflow-hidden text-left ${i === 0 ? "col-span-2 md:flex md:items-stretch" : ""}`}>
            <Pic src={img(p.wiki)} alt={`${p.name}, ${city.name}`} className={i === 0 ? "aspect-[16/10] md:aspect-auto md:w-1/2 md:min-h-[200px]" : "aspect-[4/3]"}>
              <span className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-white/90 text-navy opacity-0 shadow transition group-hover:opacity-100"><LuArrowRight size={14} /></span>
            </Pic>
            <div className={`p-3 ${i === 0 ? "flex flex-col justify-center md:w-1/2 md:p-5" : ""}`}>
              {i === 0 && <span className="mb-1 inline-block w-fit rounded-full bg-sun/25 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-navy">Must visit</span>}
              <h5 className={`font-extrabold text-navy ${i === 0 ? "text-base sm:text-xl" : "text-sm"}`}>{p.name}</h5>
              <p className={`mt-1 text-navy/65 ${i === 0 ? "text-sm" : "line-clamp-3 text-xs"}`}>{p.desc}</p>
              <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-extrabold text-teal transition group-hover:gap-2">View details <LuArrowRight size={12} /></span>
            </div>
          </Link>
        ))}
      </div>
      <p className="mt-3 text-[10px] text-navy/40">Photos via Wikipedia / Wikimedia Commons.</p>
    </section>
  );
}
