// Parses a "dd.mm.yyyy" style date string into a Date object (or null).
export function parseDate(str) {
  if (!str) return null;
  const m = String(str).match(/(\d{1,2})[.\/](\d{1,2})[.\/](\d{2,4})/);
  if (!m) return null;
  let [, d, mo, y] = m;
  if (y.length === 2) y = "20" + y;
  const date = new Date(Number(y), Number(mo) - 1, Number(d));
  if (isNaN(date.getTime())) return null;
  return date;
}

// Equipment types that should be completely excluded from every piece
// of statistics (search, counts, charts, leaderboards, everything).
// Matching is case-insensitive and by substring, since the real
// "Номенклатура" field often includes extra detail in parentheses
// (e.g. "Аппарат шоковой заморозки CR 10-G 220V (Шкаф шоковой заморозки
// CR 10-G)"), so a ticket is excluded if any of these phrases appears
// anywhere in its nomenclature text.
const EXCLUDED_EQUIPMENT_TYPES = [
  "конвекционная печь",
  "конденсационная вытяжка",
  "пароконвектомат",
  "шкаф расстоечный ps812m",
];

function isExcludedEquipment(nomenclature) {
  const norm = normalize(nomenclature);
  if (!norm) return false;
  return EXCLUDED_EQUIPMENT_TYPES.some((type) => norm.includes(type));
}

export function getAllRows(store) {
  const legacy2026 = store.reports["2026"]?.rows || [];
  const legacyArchive = store.reports.archive_2024_2025?.rows || [];
  const combinedArchive = store.reports.archive_2024_2026;
  const archiveRows = combinedArchive
    ? (combinedArchive.rows || [])
    : [...legacyArchive, ...legacy2026];
  const newYearRows = store.reports["2027"]?.rows || [];
  const all = [...archiveRows, ...newYearRows];
  // Normalize legal-entity naming on every read so that the fix applies
  // to data uploaded before this normalization existed, not just to
  // newly-parsed files. Also drop excluded equipment types here, in the
  // single place all data flows through, so the exclusion applies
  // consistently to search, stats, charts, and leaderboards alike.
  return all
    .filter((row) => !isExcludedEquipment(row.nomenclature))
    .map((row) => ({
      ...row,
      organization: shortenOrgName(row.organization),
      owner: shortenOrgName(row.owner),
      executor: shortenOrgName(row.executor),
    }));
}

export function normalize(str) {
  return String(str || "").toLowerCase().trim();
}

// Search across ticket number or serial number.
export function searchTickets(rows, query) {
  const q = normalize(query);
  if (!q) return [];
  return rows.filter((row) => {
    return normalize(row.ticketNumber) === q || normalize(row.serialNumber) === q;
  });
}

// Generic column search across multiple allowed fields.
export function advancedSearch(rows, filters) {
  return rows.filter((row) => {
    return Object.entries(filters).every(([field, value]) => {
      if (!value) return true;
      return normalize(row[field]).includes(normalize(value));
    });
  });
}

// Detect repeat visits: same serial number (or same location) appearing
// in more than one distinct ticket. Returns groups sorted by most recent.
export function findRepeatTickets(rows) {
  // Collapse work/parts sub-rows into one row per ticket first, so a
  // ticket with several cost lines doesn't look like several visits.
  const tickets = dedupeByTicket(rows);

  const bySerial = {};
  for (const row of tickets) {
    const key = normalize(row.serialNumber) || normalize(row.location);
    if (!key) continue;
    if (!bySerial[key]) bySerial[key] = [];
    bySerial[key].push(row);
  }

  const groups = [];
  for (const [key, uniqueTickets] of Object.entries(bySerial)) {
    if (uniqueTickets.length > 1) {
      uniqueTickets.sort((a, b) => {
        const da = parseDate(a.dateReceived);
        const db = parseDate(b.dateReceived);
        if (!da || !db) return 0;
        return db - da;
      });
      groups.push({
        key,
        serialNumber: uniqueTickets[0].serialNumber,
        location: uniqueTickets[0].location,
        executor: uniqueTickets[0].executor,
        nomenclature: uniqueTickets[0].nomenclature,
        visits: uniqueTickets,
      });
    }
  }

  groups.sort((a, b) => b.visits.length - a.visits.length);
  return groups;
}

// Filters rows by a date range using dateReceived.
export function filterByDateRange(rows, startDate, endDate) {
  return rows.filter((row) => {
    const d = parseDate(row.dateReceived);
    if (!d) return false;
    if (startDate && d < startDate) return false;
    if (endDate && d > endDate) return false;
    return true;
  });
}

export function getPeriodRange(period) {
  const now = new Date();
  now.setHours(23, 59, 59, 999);
  let start = null;
  let end = now;

  if (period === "7d" || period === "30d") {
    // Include today and the preceding 6/29 calendar days respectively.
    // Normalize the start to midnight so the first day is not accidentally
    // excluded when ticket dates are parsed as local midnight values.
    start = new Date(now);
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - (period === "7d" ? 6 : 29));
  } else if (period === "2027") {
    start = new Date(2027, 0, 1);
    end = new Date(2027, 11, 31, 23, 59, 59, 999);
  } else if (period === "2026") {
    start = new Date(2026, 0, 1);
    end = new Date(2026, 11, 31, 23, 59, 59, 999);
  } else if (period === "2025") {
    start = new Date(2025, 0, 1);
    end = new Date(2025, 11, 31, 23, 59, 59, 999);
  } else if (period === "2024") {
    start = new Date(2024, 0, 1);
    end = new Date(2024, 11, 31, 23, 59, 59, 999);
  }

  return { start, end };
}

// Collapses multiple work/parts sub-rows belonging to the same ticket
// into a single representative row, summing money fields. Used whenever
// we need to count or list *tickets* rather than raw spreadsheet rows.
// One key per ticket, shared by everything that has to group the raw
// spreadsheet rows (a ticket spans several rows: the main row plus its
// work/parts/transport lines) so all statistics group them identically.
function getTicketKey(row) {
  return (
    row.ticketNumber ||
    `${row.serialNumber}-${row.dateReceived}-${row.nomenclature}`
  );
}

export function dedupeByTicket(rows) {
  const byTicket = {};
  const order = [];
  for (const row of rows) {
    const key = getTicketKey(row);
    if (!byTicket[key]) {
      byTicket[key] = { ...row, sum: 0 };
      order.push(key);
    }
    byTicket[key].sum += row.sum || 0;
  }
  return order.map((key) => byTicket[key]);
}

// Computes the number of calendar days between dateReceived and
// dateDone for a single ticket row. Returns null if either date is
// missing/unparseable, or if dateDone is before dateReceived (bad data
// — shouldn't be counted as a valid duration).
export function getRepairDurationDays(row) {
  const received = parseDate(row.dateReceived);
  const done = parseDate(row.dateDone);
  if (!received || !done) return null;
  const dayMs = 24 * 60 * 60 * 1000;
  const diff = Math.round((done - received) / dayMs);
  if (diff < 0) return null;
  return diff;
}

// Classifies a repair duration (in days) into a traffic-light severity
// level for quick visual scanning: green = fast (<=10 days), yellow =
// medium (11-20 days), red = slow (21+ days).
export function getDurationSeverity(days) {
  if (days === null || days === undefined) return null;
  if (days <= 10) return "green";
  if (days <= 20) return "yellow";
  return "red";
}

// Returns the N tickets with the longest repair duration (dateDone -
// dateReceived), optionally restricted to a single executor. Each
// result includes the computed duration and severity so the UI doesn't
// need to recompute it.
export function getTopLongestTickets(rows, limit, executor) {
  const filtered = executor
    ? rows.filter((r) => normalize(r.executor) === normalize(executor))
    : rows;

  const tickets = dedupeByTicket(filtered);

  const withDuration = tickets
    .map((t) => ({ ...t, durationDays: getRepairDurationDays(t) }))
    .filter((t) => t.durationDays !== null);

  withDuration.sort((a, b) => b.durationDays - a.durationDays);

  return withDuration.slice(0, limit).map((t) => ({
    ticketNumber: t.ticketNumber,
    nomenclature: t.nomenclature,
    serialNumber: t.serialNumber,
    executor: t.executor,
    location: t.location,
    dateReceived: t.dateReceived,
    dateDone: t.dateDone,
    status: t.status,
    durationDays: t.durationDays,
    severity: getDurationSeverity(t.durationDays),
  }));
}

// Buckets of the "Распределение по срокам", in WORKING days.
const DURATION_BUCKETS = [
  { label: "0–2 рабочих дня", min: 0, max: 2 },
  { label: "3–4 рабочих дня", min: 3, max: 4 },
  { label: "5–7 рабочих дней", min: 5, max: 7 },
  { label: "8–14 рабочих дней", min: 8, max: 14 },
  { label: "15–30 рабочих дней", min: 15, max: 30 },
  { label: "Более 30 рабочих дней", min: 31, max: Infinity },
];

// Number of working days (Monday–Friday) between two dates: every weekday
// after `received` up to and including `done`. Completing on the day of
// receipt is 0; Monday -> Wednesday is 2; Friday -> Monday is 1.
// Only weekends are excluded — public holidays are NOT, so a ticket that
// spans e.g. the New Year holidays counts those days as working.
export function workingDaysBetween(received, done) {
  const dayMs = 24 * 60 * 60 * 1000;
  // Math.round: a day is 23/25 hours long when the clocks change
  const calendarDays = Math.round((done - received) / dayMs);
  if (calendarDays <= 0) return 0;
  let count = Math.floor(calendarDays / 7) * 5;
  const startWeekday = received.getDay(); // 0 = Sunday ... 6 = Saturday
  for (let i = 1; i <= calendarDays % 7; i++) {
    const weekday = (startWeekday + i) % 7;
    if (weekday !== 0 && weekday !== 6) count += 1;
  }
  return count;
}

// Working days for a ticket row; null under the same conditions as
// getRepairDurationDays (a date is missing, or done is before received).
export function getRepairWorkingDays(row) {
  const days = getRepairDurationDays(row);
  if (days === null) return null;
  return workingDaysBetween(parseDate(row.dateReceived), parseDate(row.dateDone));
}

function bucketLabelForDuration(days) {
  const bucket = DURATION_BUCKETS.find((b) => days >= b.min && days <= b.max);
  return bucket ? bucket.label : "Не определено";
}

// Aggregates repair-duration statistics (dateReceived -> dateDone) over
// a set of rows. Optionally restrict to a single executor. Rows are
// deduplicated to one entry per ticket first, since duration is a
// per-ticket property, not a per-work-line property.
export function getRepairDurationStats(rows, executor) {
  const filtered = executor
    ? rows.filter((r) => normalize(r.executor) === normalize(executor))
    : rows;

  const tickets = dedupeByTicket(filtered);

  const durations = [];
  const workingDurations = [];
  const invalidTickets = [];

  tickets.forEach((t) => {
    const days = getRepairDurationDays(t);
    if (days === null) {
      // Tickets with no dateDone yet are simply excluded from duration
      // stats — no list is kept for them, this category isn't surfaced
      // in the UI. Tickets with a dateDone that nonetheless failed to
      // produce a valid duration (e.g. dateDone before dateReceived)
      // are tracked as "invalid" so they can still be reviewed.
      if (t.dateDone) {
        invalidTickets.push({
          ticketNumber: t.ticketNumber,
          nomenclature: t.nomenclature,
          serialNumber: t.serialNumber,
          executor: t.executor,
          location: t.location,
          dateReceived: t.dateReceived,
          dateDone: t.dateDone,
          status: t.status,
        });
      }
      return;
    }
    durations.push(days);
    workingDurations.push(getRepairWorkingDays(t));
  });

  durations.sort((a, b) => a - b);

  const count = durations.length;
  const average = count
    ? Math.round((durations.reduce((acc, d) => acc + d, 0) / count) * 10) / 10
    : null;
  const median = count
    ? count % 2 === 1
      ? durations[(count - 1) / 2]
      : Math.round(((durations[count / 2 - 1] + durations[count / 2]) / 2) * 10) / 10
    : null;
  const min = count ? durations[0] : null;
  const max = count ? durations[count - 1] : null;

  const bucketCounts = {};
  DURATION_BUCKETS.forEach((b) => {
    bucketCounts[b.label] = 0;
  });
  // The distribution is in working days; the average / median / min / max
  // above stay in calendar days.
  workingDurations.forEach((d) => {
    bucketCounts[bucketLabelForDuration(d)] += 1;
  });

  const distribution = DURATION_BUCKETS.map((b) => ({
    label: b.label,
    count: bucketCounts[b.label],
  }));

  return {
    ticketsWithDuration: count,
    invalidCount: invalidTickets.length,
    invalidTickets,
    average,
    averageSeverity: getDurationSeverity(average),
    median,
    medianSeverity: getDurationSeverity(median),
    min,
    max,
    distribution,
  };
}

// Builds a separate analysis of two possible contributors to longer repairs:
// spare parts marked as supplied from responsible storage, and transport
// expense lines whose quantity (column 20 in the source workbook) exceeds 50.
// Each ticket is counted once, even when it has several detail lines or both
// reasons. The primary duration distribution is intentionally untouched.
export function getRepairReasonStats(rows, executor) {
  const filtered = executor
    ? rows.filter((r) => normalize(r.executor) === normalize(executor))
    : rows;

  const byTicket = new Map();
  filtered.forEach((row) => {
    const key = getTicketKey(row);
    if (!byTicket.has(key)) {
      byTicket.set(key, {
        ...row,
        hasPartsStorage: false,
        hasLongDistance: false,
      });
    }

    const ticket = byTicket.get(key);
    const lineType = normalize(row.worksParts).replace(/ё/g, "е");
    if (lineType.includes("запчасть с отв. хран")) {
      ticket.hasPartsStorage = true;
    }

    const isTransportLine =
      lineType.includes("тран. расходы") ||
      lineType.includes("транспортные расходы") ||
      lineType.includes("транс. расходы");
    if (isTransportLine) {
      const mileage = Number.parseFloat(String(row.qty ?? "").replace(",", "."));
      if (Number.isFinite(mileage) && mileage > 50) {
        ticket.hasLongDistance = true;
      }
    }
  });

  const bucketCounts = {};
  DURATION_BUCKETS.forEach((bucket) => {
    bucketCounts[bucket.label] = {
      none: 0,
      partsOnly: 0,
      distanceOnly: 0,
      both: 0,
    };
  });

  let ticketCount = 0;
  let partsCount = 0;
  let distanceCount = 0;
  let bothCount = 0;
  let partsOnlyCount = 0;
  let distanceOnlyCount = 0;
  let noReasonsCount = 0;

  byTicket.forEach((ticket) => {
    const workingDays = getRepairWorkingDays(ticket);
    if (workingDays === null) return;

    const bucket = bucketLabelForDuration(workingDays);
    const counts = bucketCounts[bucket];
    if (!counts) return;

    ticketCount += 1;
    if (ticket.hasPartsStorage) partsCount += 1;
    if (ticket.hasLongDistance) distanceCount += 1;

    if (ticket.hasPartsStorage && ticket.hasLongDistance) {
      bothCount += 1;
      counts.both += 1;
    } else if (ticket.hasPartsStorage) {
      partsOnlyCount += 1;
      counts.partsOnly += 1;
    } else if (ticket.hasLongDistance) {
      distanceOnlyCount += 1;
      counts.distanceOnly += 1;
    } else {
      noReasonsCount += 1;
      counts.none += 1;
    }
  });

  return {
    ticketCount,
    partsCount,
    distanceCount,
    bothCount,
    partsOnlyCount,
    distanceOnlyCount,
    noReasonsCount,
    distribution: DURATION_BUCKETS.map((bucket) => ({
      label: bucket.label,
      ...bucketCounts[bucket.label],
    })),
  };
}

// Returns per-executor average repair duration, sorted fastest first,
// for executors with at least one completed ticket with a valid
// duration. Useful for a quick "who resolves fastest" comparison.
// Minimum number of tickets with a known duration an executor needs
// before they appear in the speed ranking. With only a handful of
// tickets the average is too noisy to mean anything (one ticket done
// in 0 days would otherwise look like a top performer by pure chance).
const MIN_TICKETS_FOR_RANKING = 20;

export function getExecutorDurationRanking(rows) {
  const tickets = dedupeByTicket(rows);
  const byExecutor = {};

  tickets.forEach((t) => {
    const days = getRepairDurationDays(t);
    if (days === null) return;
    const key = (t.executor || "").trim();
    if (!key) return;
    if (!byExecutor[key]) byExecutor[key] = [];
    byExecutor[key].push(days);
  });

  return Object.entries(byExecutor)
    .filter(([, durations]) => durations.length >= MIN_TICKETS_FOR_RANKING)
    .map(([executor, durations]) => {
      const average = Math.round((durations.reduce((a, b) => a + b, 0) / durations.length) * 10) / 10;
      return {
        executor,
        ticketCount: durations.length,
        average,
        severity: getDurationSeverity(average),
      };
    })
    .sort((a, b) => a.average - b.average);
}

// Ranks executors by number of unique tickets handled, descending.
// Used for a simple "who did the most work" leaderboard, independent
// of the duration/speed ranking. Tickets with no executor recorded are
// excluded entirely — a blank field isn't a real contractor and
// shouldn't appear in (let alone dominate) the ranking.
export function getTopExecutorsByCount(rows, limit) {
  const tickets = dedupeByTicket(rows);
  const counts = {};

  tickets.forEach((t) => {
    const key = (t.executor || "").trim();
    if (!key) return;
    counts[key] = (counts[key] || 0) + 1;
  });

  const ranked = Object.entries(counts)
    .map(([executor, count]) => ({ executor, count }))
    .sort((a, b) => b.count - a.count);

  return limit ? ranked.slice(0, limit) : ranked;
}

export function getExecutorList(rows) {
  const set = new Set();
  rows.forEach((r) => {
    if (r.executor) set.add(r.executor);
  });
  return Array.from(set).sort();
}

// Returns the distinct "Статус заявки в Фениксе" values present in the
// loaded data, for use as dropdown options in the column search rather
// than a free-text field.
export function getStatusList(rows) {
  const set = new Set();
  rows.forEach((r) => {
    if (r.status) set.add(r.status);
  });
  return Array.from(set).sort();
}

export function getExecutorStats(rows, executor) {
  const filtered = executor
    ? rows.filter((r) => normalize(r.executor) === normalize(executor))
    : rows;

  const tickets = dedupeByTicket(filtered);

  const totalTickets = tickets.length;
  const totalSum = tickets.reduce((acc, r) => acc + (r.sum || 0), 0);

  const statusCounts = {};
  tickets.forEach((r) => {
    const s = r.status || "Не указан";
    statusCounts[s] = (statusCounts[s] || 0) + 1;
  });

  // Average check is calculated ONLY over tickets with the status
  // "Утвержден" (approved). Rejected, in-progress, etc. tickets have
  // little or no billed amount, so including them would drag the
  // average down. Matched exactly against a manual count for January
  // 2026: 118 approved tickets, 765,122.39 total, 6,484.09 average.
  // Equality (not "includes") is used on purpose so that a different
  // status like "Утверждение отчета" is not mistaken for "Утвержден".
  const approvedTickets = tickets.filter((r) => isApprovedStatus(r.status));
  const approvedCount = approvedTickets.length;
  const approvedSum = approvedTickets.reduce((acc, r) => acc + (r.sum || 0), 0);
  const averageCheck =
    approvedCount > 0 ? Math.round((approvedSum / approvedCount) * 100) / 100 : null;

  return {
    totalTickets,
    totalSum,
    averageCheck,
    approvedCount,
    approvedSum: Math.round(approvedSum * 100) / 100,
    statusCounts,
    rows: filtered,
  };
}

export function isApprovedStatus(status) {
  return normalize(status).replace(/ё/g, "е") === "утвержден";
}

// Keeps only the rows that belong to tickets with status "Утвержден".
// A ticket spans several rows (main row + work/parts lines); whether it is
// approved is decided by its first row, exactly as in dedupeByTicket, so
// every statistic that uses this agrees with the "Обзор" counts.
export function keepApprovedTicketRows(rows) {
  const approved = new Map();
  for (const row of rows) {
    const key = getTicketKey(row);
    if (!approved.has(key)) approved.set(key, isApprovedStatus(row.status));
  }
  return rows.filter((row) => approved.get(getTicketKey(row)));
}

function monthKey(year, month) {
  return `${year}-${String(month + 1).padStart(2, "0")}`;
}

// Chronological list of { year, month (0-11), bucket } from the first to
// the last month that has data. Months in between with no data are kept
// (bucket undefined) so gaps are visible instead of silently skipped.
// Capped at 5 years so a mistyped year in the source file can't generate
// hundreds of empty rows — beyond that only months with data are listed.
function monthSequence(byMonth) {
  const keys = Array.from(byMonth.keys()).sort();
  if (keys.length === 0) return [];
  const first = byMonth.get(keys[0]);
  const last = byMonth.get(keys[keys.length - 1]);
  const spanMonths = (last.year - first.year) * 12 + (last.month - first.month) + 1;

  const out = [];
  if (spanMonths <= 60) {
    let y = first.year;
    let m = first.month;
    for (let i = 0; i < spanMonths; i++) {
      out.push({ year: y, month: m, bucket: byMonth.get(monthKey(y, m)) });
      m += 1;
      if (m > 11) {
        m = 0;
        y += 1;
      }
    }
  } else {
    for (const k of keys) {
      const b = byMonth.get(k);
      out.push({ year: b.year, month: b.month, bucket: b });
    }
  }
  return out;
}

// Average check for every month present in the data. Uses exactly the
// same rule as the single "Средний чек" box: only tickets with status
// "Утвержден", each assigned to the month of its "Дата принятия заявки".
// The calendar period is deliberately NOT applied (the point is to see
// all months), but the executor filter is, so the list matches the box.
// Months with no approved tickets between the first and last month are
// kept as empty rows so gaps are visible rather than silently skipped.
export function getMonthlyAverageCheck(rows, executor) {
  const filtered = executor
    ? rows.filter((r) => normalize(r.executor) === normalize(executor))
    : rows;
  const approved = dedupeByTicket(filtered).filter((t) => isApprovedStatus(t.status));

  const byMonth = new Map();
  let undatedCount = 0;
  for (const t of approved) {
    const d = parseDate(t.dateReceived);
    if (!d) {
      undatedCount += 1;
      continue;
    }
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    if (!byMonth.has(key)) {
      byMonth.set(key, { year: d.getFullYear(), month: d.getMonth(), count: 0, sum: 0 });
    }
    const b = byMonth.get(key);
    b.count += 1;
    b.sum += t.sum || 0;
  }

  if (byMonth.size === 0) return { months: [], total: null, undatedCount };

  const round2 = (n) => Math.round(n * 100) / 100;
  const makeRow = (year, month, bucket) => {
    const count = bucket ? bucket.count : 0;
    const sum = bucket ? bucket.sum : 0;
    return {
      key: `${year}-${String(month + 1).padStart(2, "0")}`,
      label: `${MONTH_LABELS[month]} ${year}`,
      count,
      sum: round2(sum),
      averageCheck: count > 0 ? round2(sum / count) : null,
    };
  };

  const months = monthSequence(byMonth).map(({ year, month, bucket }) =>
    makeRow(year, month, bucket)
  );

  // Total is computed from raw sums and counts, NOT as an average of the
  // monthly averages (which would weight small months too heavily).
  let totalCount = 0;
  let totalSum = 0;
  for (const b of byMonth.values()) {
    totalCount += b.count;
    totalSum += b.sum;
  }
  const total = {
    count: totalCount,
    sum: round2(totalSum),
    averageCheck: totalCount > 0 ? round2(totalSum / totalCount) : null,
  };

  return { months, total, undatedCount };
}

// Maps the text of the "Работы, запчасти, транс. услуги" column to one of
// the cost categories. Patterns (not exact strings) so small differences
// in spelling don't break it. Anything unrecognised becomes "other" so
// its money is never lost from the total.
//   "Работа"                 -> work
//   "Запчасть с отв. хран."  -> storageParts
//   "Собств. запчасть"       -> ownParts
//   "Тран. расходы"          -> transport
function classifyLineType(type) {
  const t = normalize(type).replace(/ё/g, "е");
  if (/^работ/.test(t)) return "work";
  if (/отв\.?\s*хран/.test(t)) return "storageParts";
  if (/^собств/.test(t)) return "ownParts";
  if (/^тран/.test(t)) return "transport";
  return "other";
}

// Cost breakdown by month: work / parts from responsible storage / own
// parts / transport, plus total mileage in km.
//
// Same population and grouping as the monthly average check, so the
// monthly total here equals the monthly sum behind that average:
// tickets are grouped with the same key as dedupeByTicket, only tickets
// with status "Утвержден" count, and a ticket belongs to the month of
// its "Дата принятия заявки". The calendar period is not applied (all
// months are shown); the executor filter is.
//
// Mileage is the "Кол-во" column (column 20) of the "Тран. расходы" lines
// only — for work lines that column holds hours and for parts it holds
// pieces, so it must not be added to the kilometres.
export function getMonthlyCostBreakdown(rows, executor) {
  const filtered = executor
    ? rows.filter((r) => normalize(r.executor) === normalize(executor))
    : rows;

  // Group raw rows by ticket; ticket-level attributes (status, date) are
  // taken from the first row, exactly as dedupeByTicket does.
  const tickets = new Map();
  for (const row of filtered) {
    const key = getTicketKey(row);
    if (!tickets.has(key)) tickets.set(key, { first: row, lines: [] });
    tickets.get(key).lines.push(row);
  }

  const byMonth = new Map();
  let undatedCount = 0;
  for (const { first, lines } of tickets.values()) {
    if (!isApprovedStatus(first.status)) continue;
    const d = parseDate(first.dateReceived);
    if (!d) {
      undatedCount += 1;
      continue;
    }
    const key = monthKey(d.getFullYear(), d.getMonth());
    if (!byMonth.has(key)) {
      byMonth.set(key, {
        year: d.getFullYear(),
        month: d.getMonth(),
        tickets: 0,
        work: 0,
        storageParts: 0,
        ownParts: 0,
        transport: 0,
        other: 0,
        mileage: 0,
      });
    }
    const b = byMonth.get(key);
    b.tickets += 1;
    for (const line of lines) {
      const amount = line.sum || 0;
      const category = classifyLineType(line.worksParts);
      b[category] += amount;
      if (category === "transport") b.mileage += line.qty || 0;
    }
  }

  if (byMonth.size === 0) {
    return { months: [], total: null, hasOther: false, undatedCount };
  }

  const round2 = (n) => Math.round(n * 100) / 100;
  const round1 = (n) => Math.round(n * 10) / 10;
  const toRow = (key, label, b) => {
    const work = round2(b.work);
    const storageParts = round2(b.storageParts);
    const ownParts = round2(b.ownParts);
    const transport = round2(b.transport);
    const other = round2(b.other);
    return {
      key,
      label,
      tickets: b.tickets,
      work,
      storageParts,
      ownParts,
      transport,
      other,
      // total = sum of the shown categories, so the row always adds up
      total: round2(work + storageParts + ownParts + transport + other),
      mileage: round1(b.mileage),
    };
  };
  const empty = { tickets: 0, work: 0, storageParts: 0, ownParts: 0, transport: 0, other: 0, mileage: 0 };

  const months = monthSequence(byMonth).map(({ year, month, bucket }) =>
    toRow(monthKey(year, month), `${MONTH_LABELS[month]} ${year}`, bucket || empty)
  );

  // Grand total from the raw buckets (not from the already-rounded rows).
  const sumAll = { ...empty };
  for (const b of byMonth.values()) {
    for (const field of Object.keys(empty)) sumAll[field] += b[field];
  }
  const total = toRow("total", "Всего", sumAll);

  return { months, total, hasOther: total.other !== 0, undatedCount };
}

// Years that actually occur in the data (by "Дата принятия заявки"),
// ascending. Years outside a plausible window are ignored so a mistyped
// year in the source file doesn't create a bogus column.
export function getYearsPresent(rows) {
  const maxYear = new Date().getFullYear() + 1;
  const years = new Set();
  for (const r of rows) {
    const d = parseDate(r.dateReceived);
    if (!d) continue;
    const y = d.getFullYear();
    if (y >= 2015 && y <= maxYear) years.add(y);
  }
  return Array.from(years).sort((a, b) => a - b);
}

// One entry per year for the side-by-side year columns: the average check
// (approved tickets only — the same rule and numbers as the "Средний чек"
// box) and the top executors by number of tickets in that year. Pass rows
// that are already limited to the selected period, and only the years
// inside that period are produced, each limited to the period.
// The executor filter applies to the average check, like the box, but not
// to the top-executors list, like the "Топ исполнителей" block.
export function getYearlySummary(rows, executor, years, topLimit = 10) {
  return years.map((year) => {
    const inYear = filterByDateRange(
      rows,
      new Date(year, 0, 1),
      new Date(year, 11, 31, 23, 59, 59, 999)
    );
    const st = getExecutorStats(inYear, executor || null);
    return {
      year,
      approvedCount: st.approvedCount,
      approvedSum: st.approvedSum,
      averageCheck: st.averageCheck,
      topExecutors: getTopExecutorsByCount(inYear, topLimit),
    };
  });
}

// Cost breakdown split into one table per year. Built from the monthly
// breakdown, so every month is identical to the all-months version and a
// year's total is the sum of its months — which is also the sum behind that
// year's average check.
export function getCostBreakdownByYear(rows, executor) {
  const base = getMonthlyCostBreakdown(rows, executor);
  if (!base.total) return { years: [], hasOther: false, undatedCount: base.undatedCount };

  const round2 = (n) => Math.round(n * 100) / 100;
  const round1 = (n) => Math.round(n * 10) / 10;

  const byYear = new Map();
  for (const m of base.months) {
    const year = Number(m.key.slice(0, 4));
    if (!byYear.has(year)) byYear.set(year, []);
    byYear.get(year).push(m);
  }

  const years = Array.from(byYear.keys())
    .sort((a, b) => a - b)
    .map((year) => {
      const months = byYear.get(year);
      const sum = (field) => months.reduce((acc, m) => acc + m[field], 0);
      const total = {
        key: `total-${year}`,
        label: `Всего за ${year}`,
        tickets: sum("tickets"),
        work: round2(sum("work")),
        storageParts: round2(sum("storageParts")),
        ownParts: round2(sum("ownParts")),
        transport: round2(sum("transport")),
        other: round2(sum("other")),
        mileage: round1(sum("mileage")),
      };
      total.total = round2(
        total.work + total.storageParts + total.ownParts + total.transport + total.other
      );
      return { year, months, total };
    })
    // A year with no approved tickets at all is left out, to match the year
    // columns, which only exist for years present in the data.
    .filter((y) => y.total.tickets > 0);

  // hasOther is global so every year's table has the same set of columns.
  return { years, hasOther: base.hasOther, undatedCount: base.undatedCount };
}

// Returns array of { date: 'dd.mm', count } for the last N days based on
// dateReceived, or bucketed by day within a custom range.
export function getDailyCounts(rows, start, end) {
  const buckets = {};
  const dayMs = 24 * 60 * 60 * 1000;

  // Compare calendar dates, not times of day. parseDate() produces local
  // midnight values, while period boundaries may include a time component.
  const s = start ? new Date(start) : null;
  const e = end ? new Date(end) : null;
  if (s) s.setHours(0, 0, 0, 0);
  if (e) e.setHours(0, 0, 0, 0);

  const dateKey = (date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  const dateLabel = (date) =>
    `${String(date.getDate()).padStart(2, "0")}.${String(date.getMonth() + 1).padStart(2, "0")}`;

  const tickets = dedupeByTicket(rows);

  tickets.forEach((r) => {
    const d = parseDate(r.dateReceived);
    if (!d) return;
    if (s && d < s) return;
    if (e && d > e) return;
    const key = dateKey(d);
    buckets[key] = (buckets[key] || 0) + 1;
  });

  // For short bounded periods, include every calendar day (including days
  // with zero tickets) in chronological order. ISO date keys prevent
  // collisions and incorrect ordering across month/year boundaries.
  if (s && e && e - s <= 90 * dayMs) {
    const result = [];
    const cursor = new Date(s);
    while (cursor <= e) {
      const key = dateKey(cursor);
      result.push({ date: dateLabel(cursor), count: buckets[key] || 0 });
      cursor.setDate(cursor.getDate() + 1);
    }
    return result;
  }

  return Object.entries(buckets)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, count]) => {
      const [, month, day] = key.split("-");
      return { date: `${day}.${month}`, count };
    });
}

// Returns array of { month: 1-12, label: 'Январь', count } for a given
// year, based on dateReceived. Used for the year-level view of the
// "Заявки по дням" chart, which drills down into daily counts when a
// specific month is selected.
const MONTH_LABELS = [
  "Январь",
  "Февраль",
  "Март",
  "Апрель",
  "Май",
  "Июнь",
  "Июль",
  "Август",
  "Сентябрь",
  "Октябрь",
  "Ноябрь",
  "Декабрь",
];

export function getMonthlyCounts(rows, year) {
  const tickets = dedupeByTicket(rows);
  const counts = new Array(12).fill(0);

  tickets.forEach((r) => {
    const d = parseDate(r.dateReceived);
    if (!d) return;
    if (d.getFullYear() !== year) return;
    counts[d.getMonth()] += 1;
  });

  return counts.map((count, i) => ({
    month: i + 1,
    label: MONTH_LABELS[i],
    count,
  }));
}

// Returns array of { date: 'dd.mm', count } for every day in a given
// month/year, based on dateReceived. Used for the drill-down view when
// a specific month is clicked in the year-level chart.
export function getDailyCountsForMonth(rows, year, month) {
  const tickets = dedupeByTicket(rows);
  const daysInMonth = new Date(year, month, 0).getDate();
  const buckets = new Array(daysInMonth + 1).fill(0);

  tickets.forEach((r) => {
    const d = parseDate(r.dateReceived);
    if (!d) return;
    if (d.getFullYear() !== year || d.getMonth() + 1 !== month) return;
    buckets[d.getDate()] += 1;
  });

  const result = [];
  for (let day = 1; day <= daysInMonth; day++) {
    result.push({
      date: `${String(day).padStart(2, "0")}.${String(month).padStart(2, "0")}`,
      count: buckets[day],
    });
  }
  return result;
}

// Pluralizes the Russian word "обращение" based on count (1 обращение,
// 2-4 обращения, 5+ обращений, with special-casing for 11-14).
export function pluralizeObrashenie(count) {
  const n = Math.abs(count) % 100;
  const n1 = n % 10;
  if (n > 10 && n < 20) return "обращений";
  if (n1 > 1 && n1 < 5) return "обращения";
  if (n1 === 1) return "обращение";
  return "обращений";
}

// Shortens common Russian legal-entity forms to their standard
// abbreviations, e.g. "Индивидуальный предприниматель Иванов И.И." ->
// "ИП Иванов И.И.", "Общество с ограниченной ответственностью Ромашка"
// -> "ООО Ромашка". Matching is case-insensitive. Also normalizes cases
// where the abbreviation/full form appears *after* the name (e.g.
// "Иванов И.И. ИП" or "Ромашка ООО") by moving it to the front, so the
// result is always consistently formatted as "ИП Иванов И.И.".
const FULL_FORM_PATTERNS = [
  { pattern: /индивидуальн(?:ый|ого|ому|ым|ом)\s+предпринимател[а-я]*/gi, replacement: "ИП" },
  { pattern: /общество\s+с\s+ограниченной\s+ответственностью/gi, replacement: "ООО" },
  { pattern: /закрытое\s+акционерное\s+общество/gi, replacement: "ЗАО" },
  { pattern: /публичное\s+акционерное\s+общество/gi, replacement: "ПАО" },
  { pattern: /открытое\s+акционерное\s+общество/gi, replacement: "ОАО" },
  { pattern: /акционерное\s+общество/gi, replacement: "АО" },
];

// Matches a trailing or leading short abbreviation as a standalone word
// (not part of another word), so we can detect and reposition it.
const ABBREVIATION_WORD = /(^|\s)(ИП|ООО|ЗАО|ПАО|ОАО|АО)(\s|$)/i;

export function shortenOrgName(name) {
  if (!name) return name;
  let result = String(name);

  // First, expand any full legal-form phrasing to its abbreviation,
  // wherever it appears in the string.
  for (const { pattern, replacement } of FULL_FORM_PATTERNS) {
    result = result.replace(pattern, replacement);
  }

  result = result.replace(/\s+/g, " ").trim();

  // If the abbreviation ended up trailing the name (e.g. "Иванов И.И.
  // ИП" or "Ромашка ООО"), move it to the front for consistency.
  const match = result.match(ABBREVIATION_WORD);
  if (match) {
    const abbr = match[2].toUpperCase();
    const alreadyLeading = new RegExp(`^${abbr}\\b`, "i").test(result);
    if (!alreadyLeading) {
      const withoutAbbr = (
        result.slice(0, match.index) + " " + result.slice(match.index + match[0].length)
      )
        .replace(/\s+/g, " ")
        .trim();
      result = `${abbr} ${withoutAbbr}`.trim();
    }
  }

  return result;
}
