import { useState } from 'react';
import CatalogManager from '../../admin/pages/CatalogManager.jsx';
import HomepageSettings from '../../admin/pages/HomepageSettings.jsx';

const TABS = [['catalog', 'Catalogue'], ['settings', 'Homepage settings']];

export default function WebsiteContent() {
  const [tab, setTab] = useState('catalog');
  const lead = (
    <div className="inline-flex rounded-xl bg-slate-100 p-0.5">
      {TABS.map(([key, label]) => <button key={key} type="button" onClick={() => setTab(key)} className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${tab === key ? 'bg-white text-teal shadow-sm' : 'text-slate-500 hover:text-navy'}`}>{label}</button>)}
    </div>
  );
  return (
    <div className="px-5 py-3 sm:px-7">
      {tab === 'catalog' ? <CatalogManager lead={lead} /> : <HomepageSettings lead={lead} />}
    </div>
  );
}
