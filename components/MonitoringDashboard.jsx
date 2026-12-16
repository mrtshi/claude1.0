import { useMemo } from "react";

const number = (v) => Number(v || 0).toLocaleString("ru-RU");

function Section({ title, subtitle, action, children, className = "" }) {
  return (
    <section className={`rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_8px_28px_rgba(15,23,42,0.045)] sm:p-6 ${className}`}>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div><h3 className="text-[15px] font-bold tracking-tight text-slate-800">{title}</h3>{subtitle && <p className="mt-1 text-xs leading-5 text-slate-400">{subtitle}</p>}</div>
        {action}
      </div>
      {children}
    </section>
  );
}

function Kpi({ label, value, hint, icon, tone = "blue" }) {
  const tones = {
    blue: "bg-blue-50 text-blue-600 ring-blue-100",
    green: "bg-emerald-50 text-emerald-600 ring-emerald-100",
    amber: "bg-amber-50 text-amber-600 ring-amber-100",
    violet: "bg-violet-50 text-violet-600 ring-violet-100",
  };
  return <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_8px_24px_rgba(15,23,42,0.035)] sm:p-5">
    <div className="flex items-center justify-between gap-3"><p className="text-xs font-semibold text-slate-500">{label}</p><span className={`flex h-9 w-9 items-center justify-center rounded-xl text-lg ring-1 ${tones[tone]}`}>{icon}</span></div>
    <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900">{value ?? "—"}</p>
    {hint && <p className="mt-1.5 text-[11px] leading-4 text-slate-400">{hint}</p>}
    <div className="absolute -bottom-8 -right-5 h-20 w-20 rounded-full bg-slate-50/80" />
  </div>;
}

function Empty() { return <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-8 text-center text-sm text-slate-400">Нет данных для отображения</div>; }

function HorizontalBars({ items = [], nameKey = "name", valueKey = "count", color = "bg-blue-500", suffix = "" }) {
  const max = Math.max(1, ...items.map(x => Number(x[valueKey]) || 0));
  if (!items.length) return <Empty />;
  return <div className="space-y-4">{items.map((item, i) => {
    const value = Number(item[valueKey]) || 0;
    return <div key={`${item[nameKey]}-${i}`}>
      <div className="mb-1.5 flex items-center justify-between gap-3 text-xs"><span className="min-w-0 truncate font-medium text-slate-600" title={item[nameKey]}>{item[nameKey]}</span><span className="shrink-0 font-bold tabular-nums text-slate-800">{number(value)}{suffix}</span></div>
      <div className="h-2.5 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${color} transition-all`} style={{ width: `${Math.max(value > 0 ? 2 : 0, value / max * 100)}%` }} /></div>
    </div>;
  })}</div>;
}

function StatusFunnel({ items = [] }) {
  const sorted = [...items].sort((a, b) => b.count - a.count);
  const max = Math.max(1, ...sorted.map(x => x.count));
  const colors = ["bg-blue-600", "bg-cyan-500", "bg-emerald-500", "bg-violet-500", "bg-amber-500"];
  if (!sorted.length) return <Empty />;
  return <div className="space-y-3">{sorted.map((item, i) => <div key={item.name} className="flex items-center gap-3">
    <div className="w-28 shrink-0 truncate text-xs font-medium text-slate-500" title={item.name}>{item.name}</div>
    <div className="h-8 flex-1 overflow-hidden rounded-lg bg-slate-100"><div className={`flex h-full items-center rounded-lg px-2.5 text-xs font-bold text-white ${colors[i % colors.length]}`} style={{ width: `${Math.max(item.count ? 8 : 0, item.count / max * 100)}%`, minWidth: item.count ? 42 : 0 }}>{number(item.count)}</div></div>
  </div>)}</div>;
}

function MonthlyChart({ items = [] }) {
  if (!items.length) return <Empty />;
  const max = Math.max(1, ...items.map(x => Number(x.count) || 0));
  return <div className="flex h-52 items-end gap-2 overflow-x-auto border-b border-slate-100 pb-2 pt-4">{items.map((m) => <div key={m.month} className="flex h-full min-w-[30px] flex-1 flex-col items-center justify-end gap-2">
    <span className="text-[10px] font-semibold tabular-nums text-slate-500">{m.count}</span>
    <div className="flex w-full flex-1 items-end"><div className="mx-auto w-full max-w-8 rounded-t-md bg-gradient-to-t from-blue-700 to-sky-400 shadow-sm" style={{ height: `${Math.max(m.count ? 4 : 0, m.count / max * 100)}%` }} /></div>
    <span className="max-w-full truncate text-[9px] text-slate-400" title={m.month}>{String(m.month).slice(5) || m.month}</span>
  </div>)}</div>;
}

export default function MonitoringDashboard({ data }) {
  const ageing = useMemo(() => Object.entries(data?.ageing || {}).map(([name, count]) => ({ name, count })), [data]);
  const statuses = useMemo(() => Object.entries(data?.byStatus || {}).map(([name, count]) => ({ name, count })), [data]);
  const firstTime = data?.firstTimeFixRate;
  const executorRows = data?.byExecutor || [];
  const equipment = data?.equipmentRanking || [];
  const malfunctions = data?.malfunctionCounts || [];
  const months = data?.monthly || [];
  return <div className="space-y-6 pb-4">
    <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-[#102b50] to-[#145b91] px-6 py-7 text-white shadow-[0_18px_45px_rgba(15,48,83,0.2)] sm:px-8">
      <div className="absolute -right-12 -top-24 h-72 w-72 rounded-full border-[36px] border-white/[0.045]"/><div className="absolute -bottom-32 right-28 h-64 w-64 rounded-full border-[28px] border-cyan-300/[0.07]"/>
      <div className="relative flex flex-wrap items-end justify-between gap-4"><div><div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-cyan-100"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400"/> Polair · аналитика</div><h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Мониторинг сервиса</h2><p className="mt-2 max-w-xl text-sm leading-6 text-blue-100/75">Сводная картина по заявкам, загрузке команды и качеству ремонта.</p></div><div className="rounded-2xl border border-white/15 bg-white/[0.08] px-4 py-3 backdrop-blur"><p className="text-[10px] font-semibold uppercase tracking-wider text-blue-100/60">Заявок в выборке</p><p className="mt-1 text-2xl font-bold tabular-nums">{number(data?.total)}</p></div></div>
    </div>

    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <Kpi label="Всего заявок" value={number(data?.total)} hint="За выбранный период" icon="▤" tone="blue"/>
      <Kpi label="Открытые заявки" value={number(data?.active)} hint="Требуют контроля" icon="◷" tone="amber"/>
      <Kpi label="Завершено" value={number(data?.completed)} hint="Закрытые обращения" icon="✓" tone="green"/>
      <Kpi label="Без выявленного повтора" value={firstTime == null ? "—" : `${firstTime}%`} hint={`Серийных номеров в расчёте: ${number(data?.firstTimeFixKnown)}`} icon="↻" tone="violet"/>
    </div>

    <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
      <Section title="Воронка заявок" subtitle="Распределение обращений по текущим статусам"><StatusFunnel items={statuses}/></Section>
      <Section title="Возраст незакрытых заявок" subtitle="Сколько времени открытые обращения находятся в работе"><HorizontalBars items={ageing} color="bg-gradient-to-r from-amber-400 to-orange-500"/></Section>
      <Section title="Загрузка исполнителей" subtitle="Количество незакрытых заявок на каждого специалиста" action={<span className="rounded-lg bg-blue-50 px-2.5 py-1 text-[10px] font-bold text-blue-700">Открытые заявки</span>}>
        {executorRows.length ? <div className="space-y-3">{executorRows.map((e,i)=>{const max=Math.max(1,...executorRows.map(x=>x.count));const pct=e.count/max*100;return <div key={`${e.name}-${i}`} className="flex items-center gap-3"><div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-xs font-bold text-slate-500">{i+1}</div><div className="min-w-0 flex-1"><div className="mb-1.5 flex justify-between gap-2 text-xs"><span className="truncate font-semibold text-slate-700">{e.name}</span><b className="tabular-nums text-slate-800">{e.count}</b></div><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${pct>75?'bg-rose-500':pct>40?'bg-amber-400':'bg-emerald-500'}`} style={{width:`${pct}%`}}/></div></div></div>})}</div> : <Empty/>}
      </Section>
      <Section title="Рейтинг неисправностей" subtitle="Частота упоминания категорий в заявках"><HorizontalBars items={malfunctions} color="bg-gradient-to-r from-cyan-500 to-blue-600"/></Section>
      <Section title="Проблемное оборудование" subtitle="Модели с наибольшим количеством обращений"><HorizontalBars items={equipment.map(x=>({name:x.name,count:x.tickets}))} color="bg-gradient-to-r from-violet-500 to-indigo-600"/></Section>
      <Section title="Ремонт с первого раза" subtitle="Предварительная оценка по повторяемости серийных номеров">
        <div className="grid grid-cols-2 gap-3"><div className="rounded-xl bg-emerald-50 p-4"><p className="text-xs font-medium text-emerald-700">Без выявленного повтора</p><p className="mt-2 text-3xl font-bold text-emerald-800">{firstTime == null ? "—" : `${firstTime}%`}</p></div><div className="rounded-xl bg-rose-50 p-4"><p className="text-xs font-medium text-rose-700">Серийных номеров с повтором</p><p className="mt-2 text-3xl font-bold text-rose-800">{number(data?.repeatedSerialTickets)}</p></div></div>
        <p className="mt-4 text-[11px] leading-5 text-slate-400">Это предварительная оценка по загруженной истории. Отсутствие повторного номера в данных не гарантирует, что оборудование не ломалось вне периода наблюдения.</p>
      </Section>
    </div>

    <Section title="Динамика обращений" subtitle="Количество заявок по месяцам · дата принятия в ремонт"><MonthlyChart items={months}/></Section>
    <div className="flex items-start gap-2 rounded-xl border border-blue-100 bg-blue-50/70 px-4 py-3 text-[11px] leading-5 text-blue-800"><span className="mt-0.5">ⓘ</span><p>Статистика строится по загруженным отчётам и выбранному периоду. Если в исходных данных нет статуса, исполнителя, даты или серийного номера, соответствующие показатели могут быть неполными. Рейтинг оборудования отражает число обращений, а не вероятность отказа на единицу парка.</p></div>
  </div>;
}
