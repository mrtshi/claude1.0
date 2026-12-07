import { readStore } from "../../../lib/store";
import { requireAdminSession } from "../../../lib/adminAuth";
import {
  getAllRows,
  getExecutorList,
  getRepairDurationStats,
  getExecutorDurationRanking,
  getTopLongestTickets,
  getExecutorStats,
  filterByDateRange,
  keepApprovedTicketRows,
} from "../../../lib/dataUtils";

const TOP_LONGEST_LIMIT = 10;
const TOP_EXECUTORS_LIMIT = 10;

export default async function handler(req, res) {
  if (requireAdminSession(req, res)) return;

  const store = await readStore();
  const rows = getAllRows(store);

  const { executor, startDate, endDate, drillExecutor } = req.query;

  let effectiveRows = rows;
  if (startDate || endDate) {
    const start = startDate ? new Date(`${startDate}T00:00:00`) : null;
    const end = endDate ? new Date(`${endDate}T23:59:59.999`) : null;
    effectiveRows = filterByDateRange(rows, start, end);
  }

  // Repair durations are calculated only for approved tickets ("Утвержден"),
  // so the numbers line up with the "Обзор" tab: with the same period and
  // executor, the distribution adds up to the approved-ticket count there.
  const approvedRows = keepApprovedTicketRows(effectiveRows);

  const durationStats = getRepairDurationStats(approvedRows, executor || null);
  const executorRanking = getExecutorDurationRanking(approvedRows).slice(0, TOP_EXECUTORS_LIMIT);
  const topLongest = getTopLongestTickets(approvedRows, TOP_LONGEST_LIMIT, executor || null);
  const executors = getExecutorList(rows);

  // "Всего заявок" for the same period and executor — computed by the very
  // same function the "Обзор и исполнители" tab uses for its "Всего заявок"
  // (all statuses). The distribution percentages are shares of this number.
  const totalTickets = getExecutorStats(effectiveRows, executor || null).totalTickets;

  // When drilling into a specific executor from the ranking table, also
  // return their full list of tickets sorted by longest duration first,
  // so the admin can see exactly which jobs are dragging down that
  // executor's average.
  let drillExecutorTickets = null;
  if (drillExecutor) {
    drillExecutorTickets = getTopLongestTickets(approvedRows, 1000, drillExecutor);
  }

  return res.status(200).json({
    executors,
    durationStats,
    totalTickets,
    executorRanking,
    topLongest,
    drillExecutorTickets,
  });
}
