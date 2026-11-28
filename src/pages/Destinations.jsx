import { useMemo, useState } from "react";
import { LuArrowRight, LuMapPin, LuSun, LuSearch, LuX, LuGlobe } from "react-icons/lu";
import { Reveal } from "../hooks.jsx";
import { DESTINATIONS, PACKAGES } from "../data.js";
import { DETAILS } from "../destinationData.js";
import { IMG } from "../images.js";
import { useSeo } from "../seo.js";
import { HeartButton } from "../wishlist.jsx";
import Photo from "../components/Photo.jsx";
import SectionTitle from "../components/SectionTitle.jsx";
import { Link } from "../router.jsx";
import { PackageCard, CTA } from "./Home.jsx";
import { COUNTRIES, WORLD_STATS, placePath } from "../worldData.js";
import { Pic, useWikiImages } from "../components/WorldExplorer.jsx";

const THEMES = {
  phuket: ["Beach", "Island", "Nightlife", "Family"], krabi: ["Beach", "Island", "Adventure", "Nature"], phiphi: ["Island", "Snorkelling", "Nature"],
  phangnga: ["Island", "Nature", "Adventure"], bangkok: ["City", "Culture", "Food", "Family"], pattaya: ["Beach", "Nightlife", "Family", "Adventure"],
  samui: ["Beach", "Island", "Luxury", "Family"], kohtao: ["Island", "Snorkelling", "Adventure"], chiangmai: ["Culture", "Nature", "City", "Adventure"],
};
const FILTERS = ["All", "Beach", "Island", "City", "Culture", "Nature", "Adventure", "Family", "Nightlife"];


const ALIASES = {
  usa: "america us usa united states of america", uk: "england britain great britain uk united kingdom scotland", uae: "dubai abu dhabi emirates united arab emirates",
  switzerland: "swiss alps", japan: "nippon", india: "bharat hindustan", turkey: "turkiye",
};
const lc = (x) => String(x || "").toLowerCase();

/* search the whole world data, grouped country-wise */
function searchWorld(q, countryId) {
  const s = lc(q).trim();
  const out = [];
  COUNTRIES.forEach((c) => {
    if (countryId !== "all" && c.id !== countryId) return;
    const cHit = !s || lc(`${c.name} ${c.id} ${ALIASES[c.id] || ""}`).includes(s);
    const cities = [];
    c.cities.forEach((ct) => {
      const ctHit = !!s && lc(`${ct.name} ${ct.blurb}`).includes(s);
      let places, partial = false;
      if (ctHit) places = ct.places;
      else if (cHit) { places = ct.places; partial = true; }
      else places = ct.places.filter((p) => lc(`${p.name} ${p.desc}`).includes(s));
      if (places.length) cities.push({ ...ct, shown: places, partial, total: ct.places.length });
    });
    if (cities.length) out.push({ country: c, cities });
  });
  return out;
}

function CityBlock({ country, city, expanded, onExpand, img }) {
  const list = city.partial && !expanded ? city.shown.slice(0, 4) : city.shown;
  return (
    <div className="mt-5">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="max-w-2xl">
          <h4 className="flex items-center gap-1.5 text-lg font-extrabold text-navy"><LuMapPin size={16} className="text-teal" />{city.name}</h4>
          <p className="mt-0.5 text-[13px] text-navy/65">{city.blurb}</p>
        </div>
        {city.to && <Link to={city.to} className="inline-flex items-center gap-1 text-xs font-extrabold text-teal hover:gap-2">View packages <LuArrowRight size={13} /></Link>}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
        {list.map((p) => (
          <Link key={p.name} to={placePath(country.id, city.id, p)} aria-label={`View details of ${p.name}`} className="group card card-hover block overflow-hidden text-left">
            <Pic src={img(p.wiki)} alt={`${p.name}, ${city.name}`} className="aspect-[4/3]" />
            <div className="p-3">
              <h5 className="text-sm font-extrabold text-navy">{p.name}</h5>
              <p className="mt-1 line-clamp-2 text-xs text-navy/65">{p.desc}</p>
              <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-extrabold text-teal transition group-hover:gap-2">View details <LuArrowRight size={12} /></span>
            </div>
          </Link>
        ))}
      </div>
      {city.partial && !expanded && city.total > 4 && (
        <button onClick={onExpand} className="mt-3 rounded-full border border-navy/15 bg-white px-4 py-1.5 text-xs font-extrabold text-navy transition hover:border-teal hover:text-teal">Show all {city.total} places in {city.name}</button>
      )}
    </div>
  );
}

export default function Destinations() {
  useSeo({
    title: "World destinations – Thailand, India, Dubai, Paris, London & more | TripNest",
    description: "Explore the top 12 tourist countries — Thailand, India, UAE, Singapore, France, UK, USA, Italy, Spain, Japan, Turkey and Switzerland — with top cities, places to visit, photos and tips.",
    jsonLd: {
      "@context": "https://schema.org", "@type": "ItemList", name: "World destinations",
      itemListElement: DESTINATIONS.map((d, i) => ({ "@type": "ListItem", position: i + 1, name: d.name, url: `${window.location.origin}/destinations/${d.id}` })),
    },
  });
  const params = new URLSearchParams(window.location.search);
  const [q, setQ] = useState(params.get("q") || "");
  const [f, setF] = useState("All");
  const [cid, setCid] = useState(COUNTRIES.some((c) => c.id === params.get("c")) ? params.get("c") : "all");
  const [exp, setExp] = useState({});

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return DESTINATIONS.filter((d) => {
      const x = DETAILS[d.id];
      const th = THEMES[d.id] || [];
      if (f !== "All" && !th.includes(f)) return false;
      if (!s) return true;
      return [d.name, d.sea, x?.tagline, ...d.miss, ...th].join(" ").toLowerCase().includes(s);
    });
  }, [q, f]);

  const searching = q.trim().length > 0;
  const world = useMemo(() => (searching || cid !== "all" ? searchWorld(q, cid) : []), [q, cid, searching]);
  const showGuides = list.length > 0 && (cid === "all" || cid === "thailand");
  const titles = useMemo(() => (searching || cid !== "all" ? world.flatMap((g) => g.cities.flatMap((c) => (c.partial && !exp[`${g.country.id}/${c.id}`] ? c.shown.slice(0, 4) : c.shown).map((p) => p.wiki))) : COUNTRIES.map((c) => c.hero)), [world, exp, searching, cid]);
  const img = useWikiImages(titles);
  const worldMode = searching || cid !== "all";
  const noResult = worldMode && world.length === 0 && !(showGuides && searching);

  return (
    <>
      <section className="relative isolate overflow-hidden px-4 pb-8 pt-28 text-center text-white sm:px-6 lg:pt-32">
        <Photo src={IMG.north} alt="" priority sizes="100vw" className="absolute inset-0 -z-20" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-navy/80 via-navy/60 to-navy/80" />
        <SectionTitle light eyebrow="Destinations" title="Where do you want to go?" sub={`${WORLD_STATS.countries} top countries · ${WORLD_STATS.cities} cities · ${WORLD_STATS.places}+ places — search any country, city or place.`} />
        <div className="relative mx-auto mt-5 max-w-xl">
          <LuSearch className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-navy/45" size={18} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search a country, city or place — Dubai, Paris, Mumbai…" aria-label="Search destinations" className="w-full rounded-full border-0 bg-white py-3 pl-11 pr-10 text-sm font-semibold text-navy shadow-lg outline-none placeholder:font-medium placeholder:text-navy/40 focus:ring-4 focus:ring-teal/30" />
          {q && <button onClick={() => setQ("")} aria-label="Clear search" className="absolute right-3 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-full text-navy/50 hover:bg-navy/10"><LuX size={14} /></button>}
        </div>
      </section>

      <section className="wrap py-6">
        {/* country chips */}
        <div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
          <button onClick={() => setCid("all")} className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${cid === "all" ? "border-navy bg-navy text-white" : "border-navy/15 bg-white hover:border-teal hover:text-teal"}`}><LuGlobe size={13} /> All countries</button>
          {COUNTRIES.map((c) => (
            <button key={c.id} onClick={() => setCid(c.id)} className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${cid === c.id ? "border-navy bg-navy text-white" : "border-navy/15 bg-white hover:border-teal hover:text-teal"}`}><span className="text-sm leading-none">{c.flag}</span>{c.name}</button>
          ))}
        </div>

        {/* default: country overview */}
        {!worldMode && (
          <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
            {COUNTRIES.map((c) => (
              <button key={c.id} onClick={() => setCid(c.id)} className="group card card-hover overflow-hidden text-left">
                <Pic src={img(c.hero)} alt={c.name} className="aspect-[4/3]">
                  <div className="absolute inset-0 bg-gradient-to-t from-navy/80 via-transparent to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-3 text-white"><p className="text-base font-extrabold leading-tight">{c.flag} {c.name}</p><p className="text-[11px] text-white/80">{c.cities.length} cities · {c.cities.reduce((n, x) => n + x.places.length, 0)} places</p></div>
                </Pic>
                <div className="p-3"><p className="line-clamp-2 text-xs text-navy/65">{c.tagline}</p><span className="mt-2 inline-flex items-center gap-1 text-[11px] font-extrabold text-teal transition group-hover:gap-2">Explore {c.name} <LuArrowRight size={12} /></span></div>
              </button>
            ))}
          </div>
        )}

        {/* world results – country wise */}
        {worldMode && world.map((g) => (
          <div key={g.country.id} className="mt-7">
            <div className="flex items-center gap-3 border-b border-navy/10 pb-2">
              <span className="text-3xl leading-none">{g.country.flag}</span>
              <div><h3 className="text-xl font-extrabold text-navy">{g.country.name}</h3><p className="text-xs text-navy/60">{g.country.tagline}</p></div>
            </div>
            {g.cities.map((c) => (
              <CityBlock key={c.id} country={g.country} city={c} img={img} expanded={!!exp[`${g.country.id}/${c.id}`]} onExpand={() => setExp((e) => ({ ...e, [`${g.country.id}/${c.id}`]: true }))} />
            ))}
          </div>
        ))}

        {/* Thailand hand-picked guides */}
        {showGuides && (
          <div className={worldMode ? "mt-9" : "mt-8"}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg font-extrabold text-navy">🇹🇭 Thailand travel guides <span className="text-xs font-semibold text-navy/50">· packages, itineraries & tips</span></h3>
            </div>
            <div className="no-scrollbar mt-3 flex gap-1.5 overflow-x-auto pb-1">
              {FILTERS.map((x) => (
                <button key={x} onClick={() => setF(x)} className={`shrink-0 rounded-full border px-3.5 py-1 text-xs font-bold transition ${f === x ? "border-navy bg-navy text-white" : "border-navy/15 bg-white hover:border-teal hover:text-teal"}`}>{x}</button>
              ))}
            </div>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((d, i) => {
            const x = DETAILS[d.id];
            return (
              <Reveal key={d.id} delay={(i % 3) * 70}>
                <Link to={`/destinations/${d.id}`} className="card card-hover group flex h-full flex-col overflow-hidden">
                  <div className="relative">
                    <Photo src={d.img} alt={d.name} className="aspect-[16/10]" imgClassName="transition-transform duration-700 group-hover:scale-110" />
                    <div className="absolute inset-0 bg-gradient-to-t from-navy/70 via-transparent to-transparent" />
                    <div className="absolute bottom-2.5 left-3 text-white"><p className="text-xl font-extrabold leading-tight">{d.name}</p><p className="flex items-center gap-1 text-[11px] text-white/85"><LuMapPin size={11} />{d.sea}</p></div>
                    <span className="absolute left-2 top-2 rounded-md bg-sun px-2 py-0.5 text-[10px] font-extrabold text-navy">{d.stats[1][1]} packages</span>
                    <HeartButton id={`dest:${d.id}`} className="absolute right-2 top-2" />
                  </div>
                  <div className="flex flex-1 flex-col p-3.5">
                    <p className="line-clamp-2 text-[13px] leading-relaxed text-navy/70">{x?.tagline ?? d.blurb}</p>
                    <div className="mt-2 flex flex-wrap gap-1">{(THEMES[d.id] || []).slice(0, 3).map((m) => <span key={m} className="rounded bg-navy/[.06] px-2 py-0.5 text-[10px] font-bold text-navy/70">{m}</span>)}</div>
                    <div className="mt-auto flex items-center justify-between pt-3">
                      {x && <span className="flex items-center gap-1 text-[11px] font-semibold text-navy/55"><LuSun size={12} className="text-sun" />Best: {x.facts.best}</span>}
                      <span className="flex items-center gap-1 text-xs font-extrabold text-teal transition group-hover:gap-2">Explore <LuArrowRight size={14} /></span>
                    </div>
                  </div>
                </Link>
              </Reveal>
            );
          })}
            </div>
          </div>
        )}

        {noResult && (
          <div className="card mt-4 p-8 text-center"><p className="font-extrabold">No places match "{q}"</p><p className="mt-1 text-xs text-navy/60">Try a country (India, France…), a city (Dubai, Paris, Mumbai…) or a landmark (Taj Mahal…).</p><button onClick={() => { setQ(""); setF("All"); setCid("all"); }} className="btn btn-ghost mt-3">Clear filters</button></div>
        )}
      </section>

      <section className="wrap pb-8">
        <SectionTitle center={false} eyebrow="Plan it" title="Packages to get you started" />
        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {PACKAGES.slice(0, 4).map((p, i) => <Reveal key={p.id} delay={i * 60}><PackageCard p={p} /></Reveal>)}
        </div>
      </section>
      <CTA />
    </>
  );
}
