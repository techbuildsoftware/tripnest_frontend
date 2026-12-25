import React from 'react';
import { Anchor, Car, Compass, Download, Hotel, Package, Percent, Receipt, Tag, TrendingUp, User, Users, Utensils, Wallet, BadgeDollarSign } from 'lucide-react';
import { StatCard } from '../../components/ui/PageHero';

const money = (n) => `${Number(n || 0) < 0 ? '−' : ''}฿${Math.round(Math.abs(Number(n || 0))).toLocaleString()}`;

const SERVICES = [
  ['Hotels', 'hotelCost', 'hotelSelling', Hotel, '#1d7fc0'],
  ['Transfers', 'transferCost', 'transferSelling', Car, '#0b9c8f'],
  ['Sightseeing', 'sightseeingCost', 'sightseeingSelling', Compass, '#7c5bd6'],
  ['Yachts', 'yachtCost', 'yachtSelling', Anchor, '#3157a8'],
  ['Meals', 'mealCost', 'mealSelling', Utensils, '#e8740c'],
  ['Guides', 'guideCost', 'guideSelling', User, '#b8860b'],
  ['Other services', 'otherCost', 'otherSelling', Package, '#64748b'],
];
const PROFIT_COLOR = '#22a861';
const panel = 'overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-[0_10px_28px_-20px_rgba(19,35,79,.4)]';
const heading = 'text-[13px] font-extrabold text-[#13234f]';

/** Internal money view of one quotation: headline figures, where the price goes, and the markup control. */
export default function PricingView({ pricing, quotation, onUpdate, onGeneratePDF }) {
  const totalCost = Number(pricing.totalCost || 0);
  const totalSelling = Number(pricing.totalSelling || 0);
  const tax = Number(pricing.taxAmount || 0);
  const discount = Number(pricing.discountAmount || 0);
  const net = totalSelling - tax;
  const profit = net - totalCost;
  const margin = net > 0 ? (profit / net) * 100 : 0;
  const adults = Number(quotation.adults || 1) || 1;
  const health = margin >= 15 ? ['Good margin', 'green'] : margin >= 10 ? ['Acceptable margin', 'amber'] : ['Low margin', 'rose'];

  const all = SERVICES.map(([label, costKey, sellKey, icon, color]) => ({ label, icon, color, cost: Number(pricing[costKey] || 0), sell: Number(pricing[sellKey] || 0) }));
  const used = all.filter((row) => row.cost || row.sell);
  const unused = all.filter((row) => !row.cost && !row.sell).map((row) => row.label);
  const extra = [
    pricing.globalMarkupAmount ? { label: 'Quotation markup', icon: Percent, color: '#4f46e5', cost: Number(pricing.globalMarkupCost || 0), sell: Number(pricing.globalMarkupAmount) } : null,
    discount ? { label: 'Discount', icon: Tag, color: '#d63f5c', cost: 0, sell: -discount } : null,
    tax ? { label: 'Tax (not profit)', icon: Receipt, color: '#94a3b8', cost: 0, sell: tax, noProfit: true } : null,
  ].filter(Boolean);
  const rows = [...used, ...extra];

  const barTotal = used.reduce((sum, row) => sum + row.cost, 0) + Math.max(0, profit) + tax;
  const segments = [
    ...used.filter((row) => row.cost > 0).map((row) => ({ label: row.label, value: row.cost, color: row.color })),
    ...(profit > 0 ? [{ label: 'Your profit', value: profit, color: PROFIT_COLOR }] : []),
    ...(tax > 0 ? [{ label: 'Tax', value: tax, color: '#94a3b8' }] : []),
  ];

  const type = pricing.globalMarkupType || 'percentage';
  const valueLabel = { percentage: 'Markup percentage', per_person: 'Markup per traveller', per_booking: 'Markup per booking' }[type] || 'Markup amount';
  const th = 'px-3 py-2 text-[10px] font-extrabold uppercase tracking-wider text-slate-500';

  return (
    <div className="mx-auto max-w-[1400px] space-y-2.5 p-2 sm:p-3">
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-5">
        <StatCard label="Client pays" value={money(totalSelling)} note="total selling price" icon={BadgeDollarSign} tone="navy" />
        <StatCard label="Your cost" value={money(totalCost)} note="paid to suppliers" icon={Wallet} tone="sky" />
        <StatCard label="Your profit" value={money(profit)} note={tax ? 'selling − tax − cost' : 'selling − cost'} icon={TrendingUp} tone="teal" />
        <StatCard label="Margin" value={`${margin.toFixed(2)}%`} note={health[0]} share={Math.min(100, Math.max(0, margin * 4))} icon={Percent} tone={health[1]} />
        <StatCard label="Per adult" value={money(totalSelling / adults)} note={`${adults} adult${adults === 1 ? '' : 's'}`} icon={Users} tone="violet" />
      </div>

      {barTotal > 0 && (
        <section className={`${panel} px-4 py-3`}>
          <h3 className={heading}>Where the client's money goes</h3>
          <div className="mt-2 flex h-4 overflow-hidden rounded-full bg-slate-100">
            {segments.map((part) => <span key={part.label} title={`${part.label}: ${money(part.value)}`} style={{ width: `${(part.value / barTotal) * 100}%`, background: part.color }} />)}
          </div>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
            {segments.map((part) => (
              <span key={part.label} className="flex items-center gap-1.5 text-[11.5px] font-semibold text-slate-500">
                <i className="h-2.5 w-2.5 rounded-full" style={{ background: part.color }} />{part.label}
                <b className="text-[#13234f]">{money(part.value)}</b>
                <span className="text-slate-400">{Math.round((part.value / barTotal) * 100)}%</span>
              </span>
            ))}
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 items-start gap-2.5 lg:grid-cols-[minmax(0,1fr)_290px]">
        <section className={panel}>
          <div className="flex items-center justify-between gap-2 px-4 py-2.5"><h3 className={heading}>Cost by service</h3><span className="text-[11px] font-semibold text-slate-400">Profit is the markup added to cost</span></div>
          <div className="overflow-x-auto">
            <table data-sortable="false" className="w-full min-w-[480px]">
              <thead className="border-y border-slate-200 bg-[#eef3f9] [&_th]:!bg-transparent [&_th]:!text-slate-500">
                <tr><th className={`${th} text-left`}>Service</th><th className={`${th} text-right`}>Cost</th><th className={`${th} text-right`}>Selling</th><th className={`${th} text-right`}>Profit</th><th className={`${th} text-right`}>Margin</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((row) => {
                  const rowProfit = row.sell - row.cost;
                  return (
                    <tr key={row.label} className="bg-white">
                      <td className="px-3 py-2"><span className="flex items-center gap-2.5"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg" style={{ background: `${row.color}1a`, color: row.color }}><row.icon className="h-3.5 w-3.5" /></span><span className="text-[12.5px] font-bold text-[#13234f]">{row.label}</span></span></td>
                      <td className="whitespace-nowrap px-3 py-2 text-right text-[12.5px] font-semibold tabular-nums text-slate-500">{money(row.cost)}</td>
                      <td className="whitespace-nowrap px-3 py-2 text-right text-[12.5px] font-extrabold tabular-nums text-[#13234f]">{money(row.sell)}</td>
                      <td className="whitespace-nowrap px-3 py-2 text-right text-[12.5px] font-bold tabular-nums text-emerald-600">{row.noProfit ? '—' : money(rowProfit)}</td>
                      <td className="whitespace-nowrap px-3 py-2 text-right text-[11.5px] font-semibold tabular-nums text-slate-500">{row.noProfit || row.sell <= 0 ? '—' : `${((rowProfit / row.sell) * 100).toFixed(1)}%`}</td>
                    </tr>
                  );
                })}
                {!rows.length && <tr><td colSpan="5" className="px-3 py-8 text-center text-xs text-slate-400">No priced services yet. Add them in the day-wise itinerary.</td></tr>}
                <tr className="bg-[#f5f8fc]">
                  <td className="px-3 py-2.5 text-[11px] font-extrabold uppercase tracking-wider text-[#13234f]">Total</td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-right text-[13px] font-extrabold tabular-nums text-[#13234f]">{money(totalCost)}</td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-right text-[14px] font-black tabular-nums text-[#13234f]">{money(totalSelling)}</td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-right text-[13px] font-extrabold tabular-nums text-emerald-600">{money(profit)}</td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-right text-[12px] font-extrabold tabular-nums text-[#13234f]">{margin.toFixed(1)}%</td>
                </tr>
              </tbody>
            </table>
          </div>
          {unused.length > 0 && used.length > 0 && <p className="border-t border-slate-100 px-4 py-2 text-[11px] text-slate-400">Not in this quotation: {unused.join(', ')}</p>}
        </section>

        <section className={panel}>
          <div className="bg-gradient-to-r from-[#13234f] to-[#0e8a85] px-4 py-2.5"><h3 className="text-[13px] font-extrabold !text-white">Set your markup</h3><p className="text-[10.5px] text-white/75">Prices update as you type</p></div>
          <div className="space-y-3 p-3.5">
            <label className="block"><span className="mb-1 block text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Markup type</span>
              <select value={type} onChange={(e) => onUpdate({ ...pricing, globalMarkupType: e.target.value })} className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-700 outline-none focus:border-[#0e8a85]">
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Fixed Amount (฿)</option>
                <option value="per_person">Per Person</option>
                <option value="per_booking">Per Booking</option>
              </select>
            </label>
            <label className="block"><span className="mb-1 block text-[10px] font-extrabold uppercase tracking-wider text-slate-400">{valueLabel}</span>
              <span className="relative block">
                <input type="number" value={pricing.globalMarkupValue ?? 0} onChange={(e) => onUpdate({ ...pricing, globalMarkupValue: e.target.value === '' ? '' : Number(e.target.value) })} className="h-11 w-full rounded-lg border border-slate-200 bg-slate-50 pl-3 pr-8 text-xl font-extrabold text-[#0e8a85] outline-none focus:border-[#0e8a85] focus:bg-white" />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">{type === 'percentage' ? '%' : '฿'}</span>
              </span>
            </label>
            {onGeneratePDF && <button type="button" onClick={onGeneratePDF} className="flex h-9 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#f9a83c] to-[#ef6c0c] text-xs font-extrabold text-white shadow-md hover:brightness-110"><Download className="h-3.5 w-3.5" /> Generate PDF</button>}
            <p className="text-center text-[10.5px] text-slate-400">Cost, profit and margin stay internal and are not shown to the client.</p>
          </div>
        </section>
      </div>
    </div>
  );
}
