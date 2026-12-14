// Display order of the "По статусам" list on the overview tab: the stages a
// repair request goes through, from registration to the final outcomes.
// Matching ignores case and treats "ё" as "е", because the source report
// writes "Отчет о выполнении" / "Утверждение отчета" without the "ё".
export const STATUS_ORDER = [
  "Регистрация",
  "Подтверждение",
  "Приемка в работу",
  "В работе",
  "Ожидание запчастей",
  "Отчёт о выполнении",
  "Утверждение отчёта",
  "Утвержден",
  "Решено иным способом",
  "Отклонена",
];

const norm = (s) => String(s ?? "").toLowerCase().replace(/ё/g, "е").trim();
const RANK = new Map(STATUS_ORDER.map((status, i) => [norm(status), i]));

// entries: array of [status, count]. Statuses from STATUS_ORDER come first in
// that order; any status not in the list (a new one in a future report) goes
// after them, largest first, so it still shows up instead of disappearing.
export function sortStatusEntries(entries) {
  return [...entries].sort(([a, countA], [b, countB]) => {
    const ra = RANK.has(norm(a)) ? RANK.get(norm(a)) : Infinity;
    const rb = RANK.has(norm(b)) ? RANK.get(norm(b)) : Infinity;
    if (ra !== rb) return ra - rb;
    if (ra === Infinity) return countB - countA || String(a).localeCompare(String(b), "ru");
    return 0;
  });
}
