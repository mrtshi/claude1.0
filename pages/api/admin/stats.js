import { readStore } from "../../../lib/store";
import { requireAdminSession } from "../../../lib/adminAuth";
import {
  getAllRows,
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
  if ((startDate || "").startsWith("2027-") && !years.includes(2027)) years.push(2027);
  const yearlySummary = getYearlySummary(effectiveRows, executor || null, years);
  const costBreakdownByYear = getCostBreakdownByYear(effectiveRows, executor || null);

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
  });
}
