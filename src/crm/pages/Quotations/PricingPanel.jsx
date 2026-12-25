import React from 'react';
import { Anchor, Car, Compass, Hotel, Package, Percent, Receipt, Tag, User, Utensils } from 'lucide-react';

const money = (n) => `${Number(n || 0) < 0 ? '−' : ''}฿${Math.round(Math.abs(Number(n || 0))).toLocaleString()}`;

/** Live price summary shown beside the itinerary. Internal only. */
export default function PricingPanel({ pricing, quotation, viewMode }) {
  if (viewMode === 'client') return null;

  const totalCost = Number(pricing.totalCost || 0);
  const totalSelling = Number(pricing.totalSelling || 0);
  const tax = Number(pricing.taxAmount || 0);
  const net = totalSelling - tax;
  const profit = net - totalCost;
  const margin = net > 0 ? (profit / net) * 100 : 0;
  const adults = Number(quotation?.adults || 1) || 1;
  const sellingPP = pricing.sellingPP || totalSelling / adults;
  const health = margin >= 15 ? ['Good margin', '#22a861', 'bg-emerald-50 text-emerald-700'] : margin >= 10 ? ['Acceptable margin', '#f59e0b', 'bg-amber-50 text-amber-700'] : ['Low margin', '#e11d48', 'bg-rose-50 text-rose-700'];

  const rows = [
    ['Hotels', pricing.hotelCost, pricing.hotelSelling, Hotel, '#1d7fc0'],
    ['Transfers', pricing.transferCost, pricing.transferSelling, Car, '#0b9c8f'],
    ['Sightseeing', pricing.sightseeingCost, pricing.sightseeingSelling, Compass, '#7c5bd6'],
    ['Yachts', pricing.yachtCost, pricing.yachtSelling, Anchor, '#3157a8'],
    ['Meals', pricing.mealCost, pricing.mealSelling, Utensils, '#e8740c'],
    ['Guides', pricing.guideCost, pricing.guideSelling, User, '#b8860b'],
    ['Other', pricing.otherCost, pricing.otherSelling, Package, '#64748b'],
    ['Quotation markup', 0, pricing.globalMarkupAmount, Percent, '#4f46e5'],
    ['Discount', 0, -Number(pricing.discountAmount || 0), Tag, '#d63f5c'],
    ['Tax', 0, tax, Receipt, '#94a3b8'],
  ].filter(([, cost, sell]) => Number(cost || 0) || Number(sell || 0));

  return (
    <div className="hidden w-[300px] shrink-0 overflow-y-auto p-3 pl-0 lg:block">
      <div className="overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-[0_10px_28px_-20px_rgba(19,35,79,.4)]">
        <div className="bg-gradient-to-br from-[#13234f] to-[#0e8a85] px-4 py-3.5 text-white">
          <p className="text-[10px] font-extrabold uppercase tracking-wider text-white/75">Client pays</p>
          <p className="text-[26px] font-black leading-tight tracking-tight">{money(totalSelling)}</p>
          <p className="text-[11px] font-semibold text-white/80">{money(sellingPP)} per adult · {adults} adult{adults === 1 ? '' : 's'}</p>
        </div>

        <div className="grid grid-cols-2 divide-x divide-slate-100 border-b border-slate-100">
          <div className="px-4 py-2.5"><p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Your cost</p><p className="text-[15px] font-extrabold tabular-nums text-[#13234f]">{money(totalCost)}</p></div>
          <div className="px-4 py-2.5"><p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Your profit</p><p className={`text-[15px] font-extrabold tabular-nums ${profit < 0 ? 'text-rose-600' : 'text-emerald-600'}`}>{money(profit)}</p></div>
        </div>

        <div className="border-b border-slate-100 px-4 py-2.5">
          <div className="flex items-center justify-between"><span className="text-[12px] font-extrabold text-[#13234f]">{margin.toFixed(2)}% margin</span><span className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${health[2]}`}>{health[0]}</span></div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full transition-all" style={{ width: `${Math.min(100, Math.max(3, margin * 4))}%`, background: health[1] }} /></div>
        </div>

        <div className="px-3 py-2">
          <div className="flex justify-between px-1 pb-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-400"><span>Services</span><span>Selling</span></div>
          {rows.map(([label, cost, sell, Icon, color]) => (
            <div key={label} className="flex items-center gap-2.5 rounded-lg px-1 py-1.5">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg" style={{ background: `${color}1a`, color }}><Icon className="h-3.5 w-3.5" /></span>
              <span className="min-w-0 flex-1 leading-tight"><span className="block truncate text-[12px] font-bold text-[#13234f]">{label}</span>{Number(cost || 0) > 0 && <span className="text-[10.5px] text-slate-400">Cost {money(cost)}</span>}</span>
              <span className="text-[12.5px] font-extrabold tabular-nums text-[#13234f]">{money(sell)}</span>
            </div>
          ))}
          {!rows.length && <p className="py-4 text-center text-xs text-slate-400">No services added yet</p>}
        </div>
      </div>
    </div>
  );
}
