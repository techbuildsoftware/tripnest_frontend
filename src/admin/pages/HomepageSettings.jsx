import { useEffect, useState } from 'react';
import { LuPlus, LuSave, LuTrash2, LuImage, LuMegaphone, LuBriefcase, LuShieldCheck, LuMessageSquareQuote, LuCircleHelp, LuBell, LuPanelTop } from 'react-icons/lu';
import { apiClient } from '../../crm/lib/api.js';
import { Btn, Toggle, toast } from '../ui.jsx';
import TopBar from '../TopBar.jsx';

const empty = { hero: {}, announcement: {}, trust: [], business: { points: [] }, testimonials: [], faqs: [], cta: {} };
const ctl = 'w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[12.5px] text-navy outline-none transition placeholder:text-slate-400 focus:border-teal focus:ring-4 focus:ring-teal/10';

const F = ({ label, className = '', children }) => <label className={`block min-w-0 ${className}`}><span className="mb-0.5 block text-[10px] font-bold uppercase tracking-wider text-slate-400">{label}</span>{children}</label>;
const In = (p) => <input {...p} className={ctl} />;
const Ta = ({ rows = 2, ...p }) => <textarea rows={rows} {...p} className={`${ctl} resize-none`} />;

const TONE = { teal: 'bg-teal/10 text-teal', sky: 'bg-sky-100 text-sky-700', amber: 'bg-amber-100 text-amber-700', violet: 'bg-violet-100 text-violet-700', rose: 'bg-rose-100 text-rose-600', navy: 'bg-navy/10 text-navy' };

function Section({ icon: I, tone = 'teal', title, hint, children, className = '', action }) {
  return (
    <section className={`flex min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_2px_10px_rgba(19,35,79,.05)] ${className}`}>
      <header className="flex items-center justify-between gap-3 border-b border-slate-100 px-3.5 py-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg ${TONE[tone]}`}><I size={14} /></span>
          <div className="flex min-w-0 items-baseline gap-2"><h2 className="truncate text-[13px] font-extrabold text-navy">{title}</h2>{hint && <span className="truncate text-[11px] text-slate-400">{hint}</span>}</div>
        </div>
        {action}
      </header>
      <div className="min-h-0 flex-1 p-3.5">{children}</div>
    </section>
  );
}

const AddBtn = ({ onClick }) => <button type="button" onClick={onClick} className="inline-flex items-center gap-1 rounded-full bg-teal/10 px-2.5 py-1 text-[11px] font-bold text-teal transition hover:bg-teal hover:text-white"><LuPlus size={12} />Add</button>;

function Rows({ rows, set, kind, titlePh, descPh }) {
  if (!rows.length) return <p className="rounded-lg border border-dashed border-slate-200 py-5 text-center text-xs text-slate-400">Nothing yet — click “Add”.</p>;
  return (
    <div className="-mr-1 max-h-[300px] space-y-2 overflow-y-auto pr-1">
      {rows.map((row, index) => (
        <div key={index} className="flex gap-2 rounded-xl border border-slate-200 bg-slate-50/50 p-2">
          <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-white text-[10px] font-extrabold text-slate-500 ring-1 ring-slate-200">{index + 1}</span>
          <div className="min-w-0 flex-1 space-y-1.5">
            <In value={row.title || row.question || row.name || ''} onChange={(e) => set(index, 'title', e.target.value)} placeholder={titlePh} />
            {kind === 'testimonials' ? <><In value={row.role || ''} onChange={(e) => set(index, 'description', e.target.value)} placeholder={descPh} /><Ta value={row.quote || ''} onChange={(e) => set(index, 'quote', e.target.value)} placeholder="Testimonial" /></> : <Ta value={row.description || row.answer || ''} onChange={(e) => set(index, 'description', e.target.value)} placeholder={descPh} />}
          </div>
          <button type="button" onClick={() => set(index, '__delete')} aria-label="Remove" className="grid h-6 w-6 shrink-0 place-items-center rounded-md text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"><LuTrash2 size={13} /></button>
        </div>
      ))}
    </div>
  );
}

export default function HomepageSettings({ lead }) {
  const [content, setContent] = useState(empty); const [loading, setLoading] = useState(true); const [saving, setSaving] = useState(false);
  useEffect(() => { apiClient.get('/site-content').then((result) => setContent({ ...empty, ...result.data })).catch((error) => toast(error.message, 'err')).finally(() => setLoading(false)); }, []);
  const set = (section, key) => (event) => setContent((current) => ({ ...current, [section]: { ...current[section], [key]: event.target.value } }));
  const rows = (key) => (index, field, value) => setContent((current) => { const list = [...(current[key] || [])]; if (field === '__add') list.push(key === 'faqs' ? { question: '', answer: '' } : key === 'testimonials' ? { name: '', role: '', quote: '' } : { title: '', description: '' }); else if (field === '__delete') list.splice(index, 1); else { const row = { ...list[index] }; if (key === 'faqs') row[field === 'title' ? 'question' : field === 'description' ? 'answer' : field] = value; else if (key === 'testimonials') row[field === 'title' ? 'name' : field === 'description' ? 'role' : field] = value; else row[field] = value; list[index] = row; } return { ...current, [key]: list }; });
  const save = async () => { setSaving(true); try { const result = await apiClient.put('/site-content', { value: content }); setContent(result.data); toast('Homepage settings saved'); } catch (error) { toast(error.message, 'err'); } finally { setSaving(false); } };
  if (loading) return <p className="p-8 text-center text-xs text-slate-400">Loading homepage settings…</p>;
  const h = content.hero || {}; const a = content.announcement || {}; const c = content.cta || {}; const b = content.business || {};
  const pointsOk = (b.points || []).every((p) => typeof p === 'string');
  const filled = [h.eyebrow, h.title, h.highlight, h.subtitle, h.primaryCta, h.secondaryCta, a.text, c.title, c.description, b.title, b.description].filter(Boolean).length;
  return (
    <div className="space-y-3">
      <TopBar icon={LuPanelTop} title="Homepage settings" sub="Edit the copy visitors see on the homepage." lead={lead}>
        <span className="hidden items-center gap-2 rounded-full bg-slate-100 py-1 pl-2.5 pr-3 text-[11px] font-bold text-slate-500 sm:inline-flex"><span className="h-1.5 w-14 overflow-hidden rounded-full bg-slate-200"><span className="block h-full rounded-full bg-teal" style={{ width: `${Math.round((filled / 11) * 100)}%` }} /></span>{filled}/11 filled</span>
        <Btn v="primary" disabled={saving} onClick={save}>{saving ? 'Saving…' : <><LuSave size={14} />Save homepage</>}</Btn>
      </TopBar>

      <div className="columns-1 gap-3 lg:columns-2 2xl:columns-3">
        <div className="mb-3 break-inside-avoid">
          <Section icon={LuImage} tone="teal" title="Hero section" hint="First thing visitors see">
            <div className="mb-3 rounded-xl bg-gradient-to-r from-slate-50 to-teal/[.06] px-4 py-2.5 text-center ring-1 ring-slate-200">
              <p className="text-[9.5px] font-bold uppercase tracking-[.2em] text-slate-400">{h.eyebrow || 'Eyebrow'}</p>
              <p className="text-base font-extrabold leading-tight text-navy">{h.title || 'Main title'} <span className="text-teal">{h.highlight || 'highlight'}</span></p>
              <p className="text-[11px] text-slate-500">{h.subtitle || 'Subtitle'}</p>
              <div className="mt-1.5 flex justify-center gap-1.5"><span className="rounded-full bg-teal px-2.5 py-0.5 text-[10px] font-bold text-white">{h.primaryCta || 'Primary button'}</span><span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold text-navy ring-1 ring-slate-200">{h.secondaryCta || 'Secondary button'}</span></div>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <F label="Eyebrow"><In value={h.eyebrow || ''} onChange={set('hero', 'eyebrow')} /></F>
              <F label="Highlighted word"><In value={h.highlight || ''} onChange={set('hero', 'highlight')} /></F>
              <F label="Main title" className="col-span-2"><In value={h.title || ''} onChange={set('hero', 'title')} /></F>
              <F label="Subtitle" className="col-span-2"><In value={h.subtitle || ''} onChange={set('hero', 'subtitle')} /></F>
              <F label="Primary button"><In value={h.primaryCta || ''} onChange={set('hero', 'primaryCta')} placeholder="Get a free quote" /></F>
              <F label="Secondary button"><In value={h.secondaryCta || ''} onChange={set('hero', 'secondaryCta')} placeholder="Explore packages" /></F>
              <F label="Search placeholder" className="col-span-2"><In value={h.searchPlaceholder || ''} onChange={set('hero', 'searchPlaceholder')} placeholder="Where to next?" /></F>
            </div>
          </Section>
        </div>
        <div className="mb-3 break-inside-avoid">
          <Section icon={LuBell} tone="amber" title="Announcement bar" hint="Thin strip above the header" action={<span className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">{a.enabled ? 'Visible' : 'Hidden'}<Toggle on={!!a.enabled} onChange={(v) => setContent((cur) => ({ ...cur, announcement: { ...cur.announcement, enabled: v } }))} label="Show announcement" /></span>}>
            <div className="grid gap-2.5 sm:grid-cols-[1fr_.7fr]"><F label="Message"><In value={a.text || ''} onChange={set('announcement', 'text')} placeholder="Free airport pickup on all 5-night packages" /></F><F label="Link (optional)"><In value={a.link || ''} onChange={set('announcement', 'link')} placeholder="/packages" /></F></div>
          </Section>
        </div>
        <div className="mb-3 break-inside-avoid">
          <Section icon={LuMegaphone} tone="violet" title="Final call-to-action" hint="Banner above footer">
            <div className="grid grid-cols-2 gap-2.5">
              <F label="Title" className="col-span-2"><In value={c.title || ''} onChange={set('cta', 'title')} /></F>
              <F label="Description" className="col-span-2"><Ta value={c.description || ''} onChange={set('cta', 'description')} /></F>
              <F label="Button label"><In value={c.buttonLabel || ''} onChange={set('cta', 'buttonLabel')} placeholder="Get a quote" /></F>
              <F label="Button link"><In value={c.buttonLink || ''} onChange={set('cta', 'buttonLink')} placeholder="/contact" /></F>
            </div>
          </Section>
        </div>
        <div className="mb-3 break-inside-avoid">
          <Section icon={LuBriefcase} tone="sky" title="Business banner" hint="Agents & corporate partners">
            <div className="grid grid-cols-2 gap-2.5">
              <F label="Title" className="col-span-2"><In value={b.title || ''} onChange={set('business', 'title')} /></F>
              <F label="Description" className="col-span-2"><Ta value={b.description || ''} onChange={set('business', 'description')} /></F>
              <F label="Button label"><In value={b.buttonLabel || ''} onChange={set('business', 'buttonLabel')} placeholder="Become a partner" /></F>
              {pointsOk && <F label="Bullet points (one per line)" className="col-span-2"><Ta rows={3} value={(b.points || []).join('\n')} onChange={(e) => setContent((cur) => ({ ...cur, business: { ...cur.business, points: e.target.value.split('\n') } }))} placeholder={'Net rates\nDedicated manager'} /></F>}
            </div>
          </Section>
        </div>
        <div className="mb-3 break-inside-avoid">
        <Section icon={LuShieldCheck} tone="teal" title="Trust promises" hint={`${(content.trust || []).length} items`} action={<AddBtn onClick={() => rows('trust')(-1, '__add')} />}>
          <Rows rows={content.trust || []} kind="trust" set={rows('trust')} titlePh="Promise title" descPh="Short description" />
        </Section>
        </div>
        <div className="mb-3 break-inside-avoid">
        <Section icon={LuMessageSquareQuote} tone="rose" title="Testimonials" hint={`${(content.testimonials || []).length} items`} action={<AddBtn onClick={() => rows('testimonials')(-1, '__add')} />}>
          <Rows rows={content.testimonials || []} kind="testimonials" set={rows('testimonials')} titlePh="Name" descPh="Role · Location" />
        </Section>
        </div>
        <div className="mb-3 break-inside-avoid">
        <Section icon={LuCircleHelp} tone="navy" title="FAQs" hint={`${(content.faqs || []).length} items`} action={<AddBtn onClick={() => rows('faqs')(-1, '__add')} />}>
          <Rows rows={content.faqs || []} kind="faqs" set={rows('faqs')} titlePh="Question" descPh="Answer" />
        </Section>
        </div>
      </div>
    </div>
  );
}
