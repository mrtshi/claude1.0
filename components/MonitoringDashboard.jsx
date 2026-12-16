import { useMemo } from "react";

function Panel({ title, note, children }) {
  return <section className="bg-white border border-gray-200 rounded-xl shadow-sm p-5 min-w-0">
    <h3 className="font-semibold text-gray-800 mb-1">{title}</h3>
    {note && <p className="text-xs text-gray-400 mb-4">{note}</p>}
    {children}
  </section>;
}
function Metric({ label, value, hint }) {
  return <div className="rounded-lg bg-gray-50 p-4"><p className="text-xs text-gray-500">{label}</p><p className="text-2xl font-bold text-polair-dark mt-1">{value ?? "—"}</p>{hint && <p className="text-[11px] text-gray-400 mt-1">{hint}</p>}</div>;
}
function Bars({ items, nameKey="name", valueKey="count" }) {
  const max = Math.max(1, ...items.map(x => Number(x[valueKey]) || 0));
  if (!items.length) return <p className="text-sm text-gray-400">Нет данных для отображения.</p>;
  return <div className="space-y-3">{items.map((item,i)=><div key={`${item[nameKey]}-${i}`}>
    <div className="flex justify-between gap-3 text-xs mb-1"><span className="text-gray-600 break-words">{item[nameKey]}</span><b className="text-gray-800 shrink-0">{item[valueKey]}</b></div>
    <div className="h-2 bg-gray-100 rounded-full overflow-hidden"><div className="h-full bg-polair-blue rounded-full" style={{width:`${Math.max(1,(item[valueKey]/max)*100)}%`}} /></div>
  </div>)}</div>;
}
export default function MonitoringDashboard({ data }) {
  const ageing = useMemo(()=>Object.entries(data?.ageing || {}).map(([name,count])=>({name,count})),[data]);
  const statuses = useMemo(()=>Object.entries(data?.byStatus || {}).map(([name,count])=>({name,count})).sort((a,b)=>b.count-a.count),[data]);
  const months = data?.monthly || [];
  return <div className="space-y-6">
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      <Metric label="Всего заявок" value={data?.total ?? "—"}/>
      <Metric label="В работе / не закрыто" value={data?.active ?? "—"}/>
      <Metric label="Завершено / закрыто" value={data?.completed ?? "—"}/>
      <Metric label="Без выявленного повтора" value={data?.firstTimeFixRate == null ? "—" : `${data.firstTimeFixRate}%`} hint={`Расчёт по заявкам с серийным номером: ${data?.firstTimeFixKnown || 0}`}/>
    </div>
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <Panel title="Воронка заявок" note="Срез по выбранному периоду. Этапы рассчитаны по текущему статусу заявки.">
        <div className="grid grid-cols-2 gap-3 mb-4"><Metric label="Всего" value={data?.total ?? 0}/><Metric label="Открытые" value={data?.active ?? 0}/></div>
        <Bars items={statuses}/>
      </Panel>
      <Panel title="Возраст незакрытых заявок" note="Срок считается от даты принятия заявки до сегодняшнего дня.">
        <Bars items={ageing}/>
      </Panel>
      <Panel title="Текущая загрузка исполнителей" note="Количество незакрытых заявок на каждого исполнителя.">
        <Bars items={data?.byExecutor || []}/>
      </Panel>
      <Panel title="Рейтинг неисправностей" note="Категории определяются по тексту поля «Неисправность». Одна заявка может попасть в несколько категорий.">
        <Bars items={data?.malfunctionCounts || []}/>
      </Panel>
      <Panel title="Рейтинг проблемного оборудования" note="По количеству заявок в выбранном периоде; это частота обращений, а не показатель отказов на единицу парка.">
        <Bars items={(data?.equipmentRanking || []).map(x=>({name:x.name,count:x.tickets}))}/>
      </Panel>
      <Panel title="Повторные обращения и ремонт с первого раза" note="Оценка по серийным номерам, встречающимся в загруженной истории. Не является гарантией отсутствия повторной поломки.">
        <div className="grid grid-cols-2 gap-3"><Metric label="Серийных номеров с повтором" value={data?.repeatedSerialTickets ?? 0}/><Metric label="Заявок с серийным номером" value={data?.firstTimeFixKnown ?? 0}/></div>
        <p className="text-xs text-gray-500 mt-3">Показатель «без выявленного повтора» — предварительная оценка: если серийный номер не повторяется в имеющихся данных, заявка считается без выявленного повторного обращения.</p>
      </Panel>
    </div>
    <Panel title="Анализ неисправностей по месяцам" note="Количество заявок по дате принятия. Для анализа сезонности полезно загрузить полные отчёты за несколько лет.">
      {months.length ? <div className="overflow-x-auto"><div className="flex items-end gap-2 min-w-max h-44 border-b border-gray-200 pb-1">{months.map(m=>{const max=Math.max(1,...months.map(x=>x.count));return <div key={m.month} className="w-8 flex flex-col items-center justify-end h-full"><span className="text-[10px] text-gray-500 mb-1">{m.count}</span><div className="w-5 bg-polair-blue rounded-t" style={{height:`${Math.max(2,m.count/max*110)}px`}}/><span className="text-[9px] text-gray-400 mt-1" style={{writingMode:"vertical-rl"}}>{m.month}</span></div>})}</div></div> : <p className="text-sm text-gray-400">Нет дат для построения динамики.</p>}
    </Panel>
    <p className="text-[11px] text-gray-400">Все показатели рассчитываются по загруженным данным. Если в исходном отчёте отсутствует статус, исполнитель, дата или серийный номер, соответствующая статистика может быть неполной.</p>
  </div>;
}
