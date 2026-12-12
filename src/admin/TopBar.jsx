/** Shared page header card: icon tile + title on the left, optional centred switch, actions on the right. */
export default function TopBar({ icon: I, title, sub, lead, children }) {
  return (
    <header className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-[0_2px_10px_rgba(19,35,79,.05)]">
      <div className="flex min-w-0 items-center gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-navy to-teal text-white shadow-md shadow-teal/20"><I size={19} /></span>
        <div className="min-w-0 leading-tight"><h1 className="truncate text-[16px] font-extrabold text-navy">{title}</h1>{sub && <p className="truncate text-[11.5px] text-slate-500">{sub}</p>}</div>
      </div>
      {lead && <div className="order-last flex w-full justify-center xl:order-none xl:w-auto xl:flex-1">{lead}</div>}
      <div className="ml-auto flex shrink-0 items-center gap-2">{children}</div>
    </header>
  );
}
