import { readStore } from "../../../lib/store";
import { requireAdminSession } from "../../../lib/adminAuth";
import {
  getAllRows,
  dedupeByTicket,
  getExecutorList,
  getExecutorStats,
  getTopExecutorsByCount,
  getMonthlyAverageCheck,
  getYearsPresent,
  getYearlySummary,
  getCostBreakdownByYear,
  getDailyCounts,
  getMonthlyCounts,
  getDailyCountsForMonth,
  getPeriodRange,
  findRepeatTickets,
  filterByDateRange,
} from "../../../lib/dataUtils";

const YEAR_PERIODS = { "2027": 2027, "2026": 2026, "2025": 2025, "2024": 2024 };

function buildMonitoring(rows) {
  const tickets = dedupeByTicket(rows);
  const terminal = (s) => /утвержден|решено иным способом|отклонена|выполнен/i.test(String(s || '').toLowerCase());
  const active = tickets.filter(t => t.status && !terminal(t.status));
  const now = new Date();
  const age = (t) => {
    const m = String(t.dateReceived || '').match(/^(\d{1,2})[.\/](\d{1,2})[.\/](\d{2,4})$/);
    if (!m) return null;
    const y = Number(m[3].length === 2 ? '20' + m[3] : m[3]);
    const d = new Date(y, Number(m[2])-1, Number(m[1]));
    return Number.isNaN(d.getTime()) ? null : Math.max(0, Math.floor((now-d)/86400000));
  };
  const ageing = { 'до 7 дней':0, '8–14 дней':0, '15–30 дней':0, '31–60 дней':0, 'более 60 дней':0, 'без даты':0 };
  active.forEach(t => { const n=age(t); if(n===null) ageing['без даты']++; else if(n<=7) ageing['до 7 дней']++; else if(n<=14) ageing['8–14 дней']++; else if(n<=30) ageing['15–30 дней']++; else if(n<=60) ageing['31–60 дней']++; else ageing['более 60 дней']++; });
  const byExecutor = {};
  active.forEach(t => { const k=t.executor || 'Регистрация'; byExecutor[k]=(byExecutor[k]||0)+1; });
  const byStatus = {};
  tickets.forEach(t => { const k=t.status || 'Статус не указан'; byStatus[k]=(byStatus[k]||0)+1; });
  const malfunctionGroups = [
    ['Охлаждение и температурный режим', /охлажд|температур|не набирает холод|не холодит|тепл/i],
    ['Компрессор', /компрессор/i], ['Электроника и управление', /электрон|плата|контроллер|управлени/i],
    ['Датчики', /датчик|термостат|термопар/i], ['Перемораживание', /перемораж|замораж|перемерз/i],
    ['Утечки и герметичность', /утеч|герметич|фреон|хладагент/i],
    ['Электропитание', /питан|напряжен|автомат|электрик|электрическ/i],
  ];
  const malfunctionCounts = {};
  tickets.forEach(t => { const text=String(t.malfunction||'').toLowerCase(); let found=false; for(const [label,re] of malfunctionGroups){ if(re.test(text)){malfunctionCounts[label]=(malfunctionCounts[label]||0)+1; found=true;} } if(!found) malfunctionCounts['Прочие / не классифицировано']=(malfunctionCounts['Прочие / не классифицировано']||0)+1; });
  const equipment = {};
  tickets.forEach(t => { const k=t.nomenclature || 'Номенклатура не указана'; if(!equipment[k]) equipment[k]={name:k,tickets:0,serials:new Set()}; equipment[k].tickets++; if(t.serialNumber) equipment[k].serials.add(t.serialNumber); });
  const serialVisits = {};
  tickets.forEach(t => { if(t.serialNumber) serialVisits[t.serialNumber]=(serialVisits[t.serialNumber]||0)+1; });
  const knownSerialTickets = tickets.filter(t=>t.serialNumber);
  const repeatedSerialTickets = knownSerialTickets.filter(t=>serialVisits[t.serialNumber]>1).length;
  const firstTime = knownSerialTickets.length ? Math.round((knownSerialTickets.length-repeatedSerialTickets)/knownSerialTickets.length*100) : null;
  const equipmentRanking = Object.values(equipment).map(e=>({name:e.name,tickets:e.tickets,serialCount:e.serials.size})).sort((a,b)=>b.tickets-a.tickets).slice(0,15);
  const monthMap = {};
  tickets.forEach(t=>{const m=String(t.dateReceived||'').match(/^(\d{1,2})[.\/](\d{1,2})[.\/](\d{2,4})$/); if(!m)return; const key=`${m[3]}-${String(m[2]).padStart(2,'0')}`; monthMap[key]=(monthMap[key]||0)+1;});
  return { total:tickets.length, active:active.length, completed:tickets.filter(terminal).length, ageing, byExecutor:Object.entries(byExecutor).map(([name,count])=>({name,count})).sort((a,b)=>b.count-a.count), byStatus, malfunctionCounts:Object.entries(malfunctionCounts).map(([name,count])=>({name,count})).sort((a,b)=>b.count-a.count), equipmentRanking, firstTimeFixRate:firstTime, firstTimeFixKnown:knownSerialTickets.length, repeatedSerialTickets, monthly:Object.entries(monthMap).sort(([a],[b])=>a.localeCompare(b)).map(([month,count])=>({month,count})) };
}

export default async function handler(req, res) {
  if (requireAdminSession(req, res)) return;

  const store = await readStore();
  const rows = getAllRows(store);

  const { executor, startDate, endDate, dailyPeriod, drillMonth } = req.query;

  const executors = getExecutorList(rows);

  let effectiveRows = rows;
  if (startDate || endDate) {
    const start = startDate ? new Date(`${startDate}T00:00:00`) : null;
    const end = endDate ? new Date(`${endDate}T23:59:59.999`) : null;
    effectiveRows = filterByDateRange(rows, start, end);
  }

  const executorStats = getExecutorStats(effectiveRows, executor || null);
  const topExecutorsByCount = getTopExecutorsByCount(effectiveRows, 10);
  // Everything below is built from effectiveRows, i.e. limited to the period
  // chosen with the year buttons / date inputs. With no period selected
  // that is all the data, so every year is shown; with a single year selected only that year appears.
  const monthlyAverageCheck = getMonthlyAverageCheck(effectiveRows, executor || null);
  const years = getYearsPresent(effectiveRows);
  // Keep the 2027 reporting column visible for the full dataset and for
  // any selected date range that includes 2027, even before approved
  // tickets have been entered for that year.
  const includes2027 = (!startDate || startDate <= "2027-12-31") &&
    (!endDate || endDate >= "2027-01-01");
  if (includes2027 && !years.includes(2027)) years.push(2027);
  years.sort((a, b) => a - b);

  const yearlySummary = getYearlySummary(effectiveRows, executor || null, years);
  const costBreakdownByYear = getCostBreakdownByYear(effectiveRows, executor || null);
  // The monthly cost table also gets an explicit 2027 section when the
  // selected period includes it, even if there are no approved tickets yet.
  if (includes2027 && !costBreakdownByYear.years.some((item) => item.year === 2027)) {
    const zero = {
      key: "total-2027", label: "Всего за 2027", tickets: 0,
      work: 0, storageParts: 0, ownParts: 0, transport: 0,
      other: 0, mileage: 0, total: 0,
    };
    costBreakdownByYear.years.push({ year: 2027, months: [], total: zero });
    costBreakdownByYear.years.sort((a, b) => a.year - b.year);
  }

  const dPeriod = dailyPeriod || "7d";
  const year = YEAR_PERIODS[dPeriod];

  let daily;
  let chartMode; // 'daily' | 'monthly'
  let drillMonthLabel = null;

  if (year && drillMonth) {
    // Year selected AND a specific month clicked: show days within that month.
    const monthNum = parseInt(drillMonth, 10);
    daily = getDailyCountsForMonth(rows, year, monthNum);
    chartMode = "daily";
    const monthNames = [
      "Январь", "Февраль", "Март", "Апрель", "Май", "Июнь",
      "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь",
    ];
    drillMonthLabel = monthNames[monthNum - 1] || null;
  } else if (year) {
    // Year selected, no month drill-down yet: show monthly totals.
    const monthly = getMonthlyCounts(rows, year);
    daily = monthly.map((m) => ({ date: m.label, count: m.count, month: m.month }));
    chartMode = "monthly";
  } else {
    // 7d / 30d: show daily counts as before.
    const { start: dStart, end: dEnd } = getPeriodRange(dPeriod);
    daily = getDailyCounts(rows, dStart, dEnd);
    chartMode = "daily";
  }

  const repeats = findRepeatTickets(rows);

  return res.status(200).json({
    executors,
    executorStats: {
      totalTickets: executorStats.totalTickets,
      totalSum: executorStats.totalSum,
      averageCheck: executorStats.averageCheck,
      approvedCount: executorStats.approvedCount,
      approvedSum: executorStats.approvedSum,
      statusCounts: executorStats.statusCounts,
    },
    topExecutorsByCount,
    monthlyAverageCheck,
    yearlySummary,
    costBreakdownByYear,
    daily,
    chartMode,
    drillMonthLabel,
    repeats: repeats.slice(0, 100),
    totalRowsLoaded: rows.length,
    monitoring: buildMonitoring(effectiveRows),
  });
}
