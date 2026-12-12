import { useState } from 'react';
import CatalogManager from '../../admin/pages/CatalogManager.jsx';
import HomepageSettings from '../../admin/pages/HomepageSettings.jsx';

export default function WebsiteContent() {
  const [tab, setTab] = useState('catalog');
  return <div><div className="mb-4 flex gap-2 border-b border-slate-200"><button onClick={() => setTab('catalog')} className={`px-3 py-2 text-xs font-extrabold ${tab === 'catalog' ? 'border-b-2 border-[#0e8a85] text-[#0e8a85]' : 'text-slate-500'}`}>Catalogue</button><button onClick={() => setTab('settings')} className={`px-3 py-2 text-xs font-extrabold ${tab === 'settings' ? 'border-b-2 border-[#0e8a85] text-[#0e8a85]' : 'text-slate-500'}`}>Homepage settings</button></div>{tab === 'catalog' ? <CatalogManager /> : <HomepageSettings />}</div>;
}
