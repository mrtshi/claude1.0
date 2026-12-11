import { useEffect, useState, useCallback } from "react";
import { percentShares } from "../lib/format";

const YEAR_BUTTONS = [2024, 2025, 2026];

const SEVERITY_STYLES = {
  green: "bg-green-100 text-green-800",
  yellow: "bg-yellow-100 text-yellow-800",
  red: "bg-red-100 text-red-800",
};

const SEVERITY_TEXT_COLOR = {
  green: "text-green-700",
  yellow: "text-yellow-700",
  red: "text-red-700",
};

function HelpTip({ text }) {
  return (
    <span className="relative inline-flex items-center ml-1 align-middle group">
      <button
        type="button"
        aria-label={text}
        title={text}
        className="inline-flex items-center justify-center w-4 h-4 rounded-full border border-gray-400 text-[10px] leading-none font-semibold text-gray-500 hover:text-polair-blue hover:border-polair-blue focus:outline-none focus:ring-2 focus:ring-polair-blue"
      >
        !
      </button>
      <span
        role="tooltip"
        className="pointer-events-none absolute z-20 bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block group-focus-within:block w-64 rounded-md bg-gray-800 px-3 py-2 text-left text-[11px] leading-relaxed font-normal text-white shadow-lg"
      >
        {text}
      </span>
    </span>
  );
}

function SeverityBadge({ days, severity }) {
  if (days === null || days === undefined) return <span className="text-gray-400">—</span>;
  return (
    <span className={`inline-block text-xs font-semibold px-2 py-0.5 rounded-full ${SEVERITY_STYLES[severity] || "bg-gray-100 text-gray-600"}`}>
      {days} дн.
    </span>
  );
}

export default function RepairDurationStats() {
  const [executor, setExecutor] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [drillExecutor, setDrillExecutor] = useState(null);
  const [drillLoading, setDrillLoading] = useState(false);
  const [drillTickets, setDrillTickets] = useState(null);
  const [showInvalidList, setShowInvalidList] = useState(false);
  const [includePartsStorage, setIncludePartsStorage] = useState(true);
  const [includeLongDistance, setIncludeLongDistance] = useState(true);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (executor) params.append("executor", executor);
      if (startDate) params.append("startDate", startDate);
      if (endDate) params.append("endDate", endDate);
      const res = await fetch(`/api/admin/duration?${params.toString()}`);
      if (res.status === 401) {
        setError("Требуется авторизация. Обновите страницу и войдите заново.");
        return;
      }
      if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(`Сервер вернул ошибку ${res.status}${text ? `: ${text.slice(0, 200)}` : ""}`);
      }
      const json = await res.json();
      setData(json);
    } catch (e) {
      console.error("RepairDurationStats fetch failed", e);
      setError("Не удалось загрузить статистику. " + (e.message || ""));
    } finally {
      setLoading(false);
    }
  }, [executor, startDate, endDate]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  async function openExecutorDrilldown(execName) {
    setDrillExecutor(execName);
    setDrillLoading(true);
    setDrillTickets(null);
    try {
      const params = new URLSearchParams();
      if (startDate) params.append("startDate", startDate);
      if (endDate) params.append("endDate", endDate);
      params.append("drillExecutor", execName);
      const res = await fetch(`/api/admin/duration?${params.toString()}`);
      const json = await res.json();
      setDrillTickets(json.drillExecutorTickets || []);
    } catch (e) {
      console.error("Executor drilldown fetch failed", e);
      setDrillTickets([]);
    } finally {
      setDrillLoading(false);
    }
  }

  const stats = data?.durationStats;
  const reasonAnalysis = data?.reasonAnalysis;
  const filteredReasonDistribution = reasonAnalysis?.distribution?.map((bucket) => ({
    label: bucket.label,
    count:
      bucket.none +
      (includePartsStorage ? bucket.partsOnly : 0) +
      (includeLongDistance ? bucket.distanceOnly : 0) +
      (includePartsStorage && includeLongDistance ? bucket.both : 0),
  })) || [];
  const filteredReasonTotal = filteredReasonDistribution.reduce((sum, bucket) => sum + bucket.count, 0);
  const filteredReasonShares = percentShares(filteredReasonDistribution.map((bucket) => bucket.count));
  const reasonCategoryTotals = reasonAnalysis
    ? reasonAnalysis.distribution.reduce(
        (totals, bucket) => ({
          none: totals.none + bucket.none,
          partsOnly: totals.partsOnly + bucket.partsOnly,
          distanceOnly: totals.distanceOnly + bucket.distanceOnly,
          both: totals.both + bucket.both,
        }),
        { none: 0, partsOnly: 0, distanceOnly: 0, both: 0 }
      )
    : { none: 0, partsOnly: 0, distanceOnly: 0, both: 0 };
  const excludedReasonCount = reasonAnalysis
    ? reasonAnalysis.ticketCount - filteredReasonTotal
    : 0;
  // Shares of the approved tickets in each bucket; shown with one decimal and
  // adjusted so that they add up to exactly 100%.
  const shares = stats ? percentShares(stats.distribution.map((d) => d.count)) : [];
  const maxDistribution = stats?.distribution?.reduce(
    (max, d) => Math.max(max, d.count),
    0
  );

  // Быстрый выбор полного года — повторное нажатие снимает фильтр.
  function selectYear(year) {
    const from = `${year}-01-01`;
    const to = `${year}-12-31`;
    if (startDate === from && endDate === to) {
      setStartDate("");
      setEndDate("");
    } else {
      setStartDate(from);
      setEndDate(to);
    }
  }

  function clearDates() {
    setStartDate("");
    setEndDate("");
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-5">
        <h3 className="font-semibold text-gray-800 mb-1">Сроки выполнения ремонта</h3>
        <p className="text-xs text-gray-400 mb-4">
          Считается как разница между датой принятия заявки и датой выполнения ремонта. Учитываются только утверждённые заявки.{" "}
          <span className="text-green-700 font-medium">До 10 дней — норма</span>,{" "}
          <span className="text-yellow-700 font-medium">11–20 — внимание</span>,{" "}
          <span className="text-red-700 font-medium">от 21 — долго</span>.
        </p>

        <div className="flex flex-col sm:flex-row gap-3 mb-5 flex-wrap">
          <select
            value={executor}
            onChange={(e) => setExecutor(e.target.value)}
            className="w-full sm:flex-1 sm:min-w-[180px] border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-polair-blue"
          >
            <option value="">Все исполнители</option>
            {data?.executors?.map((ex) => (
              <option key={ex} value={ex}>
                {ex}
              </option>
            ))}
          </select>
          <div className="flex items-center gap-1.5" role="group" aria-label="Быстрый выбор года">
            {YEAR_BUTTONS.map((y) => {
              const active = startDate === `${y}-01-01` && endDate === `${y}-12-31`;
              return (
                <button
                  key={y}
                  type="button"
                  onClick={() => selectYear(y)}
                  aria-pressed={active}
                  className={`px-3 py-2 text-sm font-medium border rounded-md transition-colors ${
                    active
                      ? "bg-polair-blue text-white border-polair-blue"
                      : "bg-white text-gray-700 border-gray-300 hover:bg-polair-light"
                  }`}
                >
                  {y}
                </button>
              );
            })}
          </div>
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-polair-blue"
              aria-label="Начало периода"
            />
            <span className="text-gray-400 text-sm">—</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-polair-blue"
              aria-label="Конец периода"
            />
            {(startDate || endDate) && (
              <button
                onClick={clearDates}
                className="text-xs text-gray-400 hover:text-gray-600 underline whitespace-nowrap"
              >
                Сбросить
              </button>
            )}
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 text-sm flex items-center justify-between gap-3 flex-wrap">
            <span>{error}</span>
            <button
              onClick={fetchData}
              className="bg-red-100 hover:bg-red-200 transition-colors text-red-700 text-xs font-medium rounded-md px-3 py-1.5 whitespace-nowrap"
            >
              Повторить попытку
            </button>
          </div>
        )}

        {loading && !stats && <p className="text-sm text-gray-400">Загрузка...</p>}

        {stats && (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-5">
              <StatBox label="Среднее, дней" value={stats.average ?? "—"} severity={stats.averageSeverity} />
              <StatBox label="Медиана, дней" value={stats.median ?? "—"} severity={stats.medianSeverity} />
              <StatBox label="Минимум, дней" value={stats.min ?? "—"} />
              <StatBox label="Максимум, дней" value={stats.max ?? "—"} severity={getRoughSeverity(stats.max)} />
            </div>

            <div className="text-xs text-gray-500 flex flex-wrap gap-x-4 gap-y-1 mb-5">
              {stats.invalidCount > 0 && (
                <button
                  onClick={() => setShowInvalidList(true)}
                  className="text-polair-blue hover:underline cursor-pointer"
                >
                  Некорректные даты:{" "}
                  <span className="font-semibold">{stats.invalidCount}</span>
                </button>
              )}
            </div>

            {stats.ticketsWithDuration === 0 ? (
              <p className="text-sm text-gray-400 italic">
                Нет заявок с одновременно заполненной датой принятия и датой выполнения за
                выбранный период
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                <p className="text-xs text-gray-500">Распределение по срокам, рабочие дни</p>
                <p className="text-[11px] text-gray-400 mb-1">
                  Только утверждённые заявки. Рабочие дни — с понедельника по пятницу, праздники не
                  исключаются; выполнение в день принятия — 0. Процент — доля от утверждённых
                  заявок со сроком, в сумме 100 %.
                </p>
                {stats.distribution.map((d, i) => (
                  <div key={d.label} className="flex items-center gap-3">
                    <span className="text-xs text-gray-600 w-44 flex-shrink-0">{d.label}</span>
                    <div className="flex-1 bg-gray-100 rounded-full h-4 overflow-hidden min-w-0">
                      <div
                        className="bg-polair-blue h-full rounded-full transition-all"
                        style={{
                          width: maxDistribution
                            ? `${Math.max((d.count / maxDistribution) * 100, d.count > 0 ? 4 : 0)}%`
                            : "0%",
                        }}
                      />
                    </div>
                    <span className="text-xs font-semibold text-gray-700 w-12 text-right flex-shrink-0">
                      {d.count}
                    </span>
                    <span className="text-xs text-gray-500 w-14 text-right flex-shrink-0">
                      {shares[i]}
                    </span>
                  </div>
                ))}
                <div className="flex items-center gap-3 border-t border-gray-200 pt-2 mt-1">
                  <span className="text-xs font-medium text-gray-700 flex-1">
                    Итого (утверждённые заявки)
                  </span>
                  <span className="text-xs font-semibold text-gray-800 w-12 text-right flex-shrink-0">
                    {stats.ticketsWithDuration}
                  </span>
                  <span className="text-xs font-semibold text-gray-800 w-14 text-right flex-shrink-0">
                    100%
                  </span>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {reasonAnalysis && (
        <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-5">
          <h3 className="font-semibold text-gray-800 mb-1">Причины увеличения сроков ремонта</h3>
          <p className="text-xs text-gray-500 mb-4">
            Дополнительный анализ утверждённых заявок с известным сроком. Основное распределение
            выше не изменяется. Заявка учитывается один раз, даже если у неё несколько строк расходов.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
            <div className="rounded-lg bg-gray-50 p-3">
              <p className="text-xs text-gray-500 mb-1">Ожидание запчастей</p>
              <p className="text-xl font-semibold text-gray-800">{reasonAnalysis.partsCount.toLocaleString("ru-RU")}</p>
              <p className="text-[11px] text-gray-400">Строка 18: «Запчасть с отв. хран.»</p>
            </div>
            <div className="rounded-lg bg-gray-50 p-3">
              <p className="text-xs text-gray-500 mb-1">Пробег более 50 км</p>
              <p className="text-xl font-semibold text-gray-800">{reasonAnalysis.distanceCount.toLocaleString("ru-RU")}</p>
              <p className="text-[11px] text-gray-400">Строка 18: «Тран. расходы», значение из строки 20</p>
            </div>
            <div className="rounded-lg bg-gray-50 p-3">
              <p className="text-xs text-gray-500 mb-1">Обе причины одновременно <HelpTip text="Одна и та же заявка имеет оба признака: в строках расходов указано ожидание запчастей с ответственного хранения и обнаружен пробег более 50 км по транспортным расходам. В общем количестве заявок она учитывается только один раз." /></p>
              <p className="text-xl font-semibold text-gray-800">{reasonAnalysis.bothCount.toLocaleString("ru-RU")}</p>
              <p className="text-[11px] text-gray-400">В общей статистике считаются один раз</p>
            </div>
          </div>

          <div className="border border-gray-200 rounded-lg p-3 mb-4">
            <p className="text-sm font-medium text-gray-700 mb-3">Учитывать в пересчитанной статистике</p>
            <div className="flex flex-col gap-3">
              <label className="flex items-start gap-2 text-sm text-gray-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includePartsStorage}
                  onChange={(e) => setIncludePartsStorage(e.target.checked)}
                  className="mt-0.5 rounded border-gray-300 text-polair-blue focus:ring-polair-blue"
                />
                <span>Заявки с запчастями с ответственного хранения</span>
              </label>
              <label className="flex items-start gap-2 text-sm text-gray-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeLongDistance}
                  onChange={(e) => setIncludeLongDistance(e.target.checked)}
                  className="mt-0.5 rounded border-gray-300 text-polair-blue focus:ring-polair-blue"
                />
                <span>Заявки с пробегом более 50 км</span>
              </label>
            </div>
            <p className="text-[11px] text-gray-400 mt-3">
              Снятие галочки исключает соответствующие заявки из пересчитанной статистики. Если у заявки обе причины,
              она исключается при снятии любой из двух галочек. «Без выявленных факторов» означает, что у заявки
              не обнаружены ни ожидание запчастей с ответственного хранения, ни пробег более 50 км. Другие возможные
              причины увеличения срока этим анализом не проверяются.
            </p>
          </div>

          <div className="flex flex-wrap gap-4 text-xs mb-3">
            <span className="text-gray-600">В расчёте: <strong className="text-gray-800">{filteredReasonTotal.toLocaleString("ru-RU")}</strong></span>
            <span className="text-gray-600">Исключено: <strong className="text-gray-800">{excludedReasonCount.toLocaleString("ru-RU")}</strong></span>
            <span className="text-gray-600">Исходно: <strong className="text-gray-800">{reasonAnalysis.ticketCount.toLocaleString("ru-RU")}</strong></span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs min-w-[760px]">
              <thead>
                <tr className="text-left text-gray-500 border-b border-gray-200">
                  <th className="py-2 pr-3 font-medium">Срок, рабочие дни</th>
                  <th className="py-2 px-2 text-right font-medium whitespace-nowrap">
                    Без выявленных факторов <HelpTip text="Заявки, в которых не обнаружены два проверяемых признака: ожидание запчастей с ответственного хранения и пробег более 50 км. Это не означает, что у заявки не было других причин задержки." />
                  </th>
                  <th className="py-2 px-2 text-right font-medium whitespace-nowrap">
                    Только запчасти <HelpTip text="У заявки обнаружено ожидание запчастей с ответственного хранения, но не обнаружен пробег более 50 км." />
                  </th>
                  <th className="py-2 px-2 text-right font-medium whitespace-nowrap">
                    Только пробег <HelpTip text="У заявки обнаружен пробег более 50 км по строкам транспортных расходов, но не обнаружено ожидание запчастей с ответственного хранения." />
                  </th>
                  <th className="py-2 px-2 text-right font-medium whitespace-nowrap">
                    Обе причины <HelpTip text="Одна заявка одновременно попала в обе категории: ожидание запчастей с ответственного хранения и пробег более 50 км. При подсчёте общего количества заявок она учитывается один раз." />
                  </th>
                  <th className="py-2 px-2 text-right font-medium whitespace-nowrap">
                    В расчёте <HelpTip text="Количество заявок, оставшихся в статистике с учётом выбранных выше галочек. Доля рассчитывается от этого количества." />
                  </th>
                  <th className="py-2 pl-2 text-right font-medium">Доля</th>
                </tr>
              </thead>
              <tbody>
                {reasonAnalysis.distribution.map((bucket, index) => (
                  <tr key={bucket.label} className="border-b border-gray-100">
                    <td className="py-2 pr-3 text-gray-700 whitespace-nowrap">{bucket.label}</td>
                    <td className="py-2 px-2 text-right text-gray-600">{bucket.none.toLocaleString("ru-RU")}</td>
                    <td className="py-2 px-2 text-right text-gray-600">{bucket.partsOnly.toLocaleString("ru-RU")}</td>
                    <td className="py-2 px-2 text-right text-gray-600">{bucket.distanceOnly.toLocaleString("ru-RU")}</td>
                    <td className="py-2 px-2 text-right text-gray-600">{bucket.both.toLocaleString("ru-RU")}</td>
                    <td className="py-2 px-2 text-right font-semibold text-gray-800">{filteredReasonDistribution[index].count.toLocaleString("ru-RU")}</td>
                    <td className="py-2 pl-2 text-right text-gray-600">{filteredReasonShares[index]}</td>
                  </tr>
                ))}
                <tr>
                  <td className="py-2 pr-3 font-semibold text-gray-800">Итого</td>
                  <td className="py-2 px-2 text-right font-semibold text-gray-800">{reasonCategoryTotals.none.toLocaleString("ru-RU")}</td>
                  <td className="py-2 px-2 text-right font-semibold text-gray-800">{reasonCategoryTotals.partsOnly.toLocaleString("ru-RU")}</td>
                  <td className="py-2 px-2 text-right font-semibold text-gray-800">{reasonCategoryTotals.distanceOnly.toLocaleString("ru-RU")}</td>
                  <td className="py-2 px-2 text-right font-semibold text-gray-800">{reasonCategoryTotals.both.toLocaleString("ru-RU")}</td>
                  <td className="py-2 px-2 text-right font-semibold text-gray-800">{filteredReasonTotal.toLocaleString("ru-RU")}</td>
                  <td className="py-2 pl-2 text-right font-semibold text-gray-800">{filteredReasonTotal ? "100%" : "—"}</td>
                </tr>
              </tbody>
            </table>
          </div>
          {filteredReasonTotal === 0 && (
            <p className="text-xs text-gray-400 mt-3">После исключения выбранных категорий заявок для расчёта не осталось.</p>
          )}
        </div>
      )}

      {data?.topLongest && data.topLongest.length > 0 && (
        <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-5">
          <h3 className="font-semibold text-gray-800 mb-1">Топ-10 самых долгих заявок</h3>
          <p className="text-xs text-gray-400 mb-4">
            Заявки с наибольшим сроком от принятия до выполнения за выбранный период
          </p>
          <div className="overflow-x-auto -mx-5">
            <div className="px-5">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-gray-400 text-left border-b border-gray-200">
                    <th className="py-2 pr-3">№ заявки</th>
                    <th className="py-2 pr-3">Номенклатура</th>
                    <th className="py-2 pr-3">Исполнитель</th>
                    <th className="py-2 pr-3">Дата принятия</th>
                    <th className="py-2 pr-3">Дата выполнения</th>
                    <th className="py-2">Срок</th>
                  </tr>
                </thead>
                <tbody>
                  {data.topLongest.map((t, i) => (
                    <tr key={t.ticketNumber + i} className="border-b border-gray-100">
                      <td className="py-2 pr-3 font-medium text-gray-700 whitespace-nowrap">{t.ticketNumber || "—"}</td>
                      <td className="py-2 pr-3 text-gray-600">{t.nomenclature || "—"}</td>
                      <td className="py-2 pr-3 text-gray-600 whitespace-nowrap">{t.executor || "—"}</td>
                      <td className="py-2 pr-3 text-gray-600 whitespace-nowrap">{t.dateReceived || "—"}</td>
                      <td className="py-2 pr-3 text-gray-600 whitespace-nowrap">{t.dateDone || "—"}</td>
                      <td className="py-2">
                        <SeverityBadge days={t.durationDays} severity={t.severity} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {data?.executorRanking && data.executorRanking.length > 0 && (
        <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-5">
          <h3 className="font-semibold text-gray-800 mb-1">Топ-10 исполнителей по скорости</h3>
          <p className="text-xs text-gray-400 mb-4">
            За выбранный период, от самого быстрого к самому медленному. Учитываются
            исполнители с 20 и более заявками с известным сроком. Нажмите на исполнителя,
            чтобы увидеть его самые долгие заявки
          </p>
          <div className="overflow-x-auto -mx-5">
            <div className="px-5">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-gray-400 text-left border-b border-gray-200">
                    <th className="py-2 pr-3">Исполнитель</th>
                    <th className="py-2 pr-3">Заявок с известным сроком</th>
                    <th className="py-2">Средний срок, дней</th>
                  </tr>
                </thead>
                <tbody>
                  {data.executorRanking.map((r, i) => (
                    <tr
                      key={r.executor + i}
                      onClick={() => openExecutorDrilldown(r.executor)}
                      className="border-b border-gray-100 cursor-pointer hover:bg-polair-light transition-colors"
                    >
                      <td className="py-2 pr-3 text-gray-700 font-medium">{r.executor}</td>
                      <td className="py-2 pr-3 text-gray-600">{r.ticketCount}</td>
                      <td className="py-2">
                        <SeverityBadge days={r.average} severity={r.severity} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {drillExecutor && (
        <ExecutorDrilldownModal
          executor={drillExecutor}
          loading={drillLoading}
          tickets={drillTickets}
          onClose={() => setDrillExecutor(null)}
        />
      )}

      {showInvalidList && (
        <IssueListModal
          title="Некорректные даты"
          tickets={stats?.invalidTickets}
          onClose={() => setShowInvalidList(false)}
        />
      )}
    </div>
  );
}

function getRoughSeverity(days) {
  if (days === null || days === undefined) return null;
  if (days <= 10) return "green";
  if (days <= 20) return "yellow";
  return "red";
}

function StatBox({ label, value, severity }) {
  return (
    <div>
      <p className="text-xs text-gray-400 mb-1">{label}</p>
      <p className={`text-xl font-bold ${severity ? SEVERITY_TEXT_COLOR[severity] : "text-polair-dark"}`}>
        {value}
      </p>
    </div>
  );
}

function IssueListModal({ title, tickets, onClose }) {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-xl shadow-xl max-w-3xl w-full max-h-[85vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-white border-b border-gray-200 px-5 py-4 flex items-start justify-between gap-3">
          <div>
            <h3 className="font-semibold text-gray-800">{title}</h3>
            <p className="text-xs text-gray-500 mt-1">
              Заявки за выбранный период и исполнителя, не вошедшие в расчёт сроков
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-xl leading-none px-1"
            aria-label="Закрыть"
          >
            ×
          </button>
        </div>

        <div className="px-5 py-4">
          {(!tickets || tickets.length === 0) && (
            <p className="text-sm text-gray-400 italic">Нет заявок в этой категории</p>
          )}

          {tickets && tickets.length > 0 && (
            <div className="overflow-x-auto -mx-5 px-5">
              <table className="w-full text-xs min-w-[560px]">
                <thead>
                  <tr className="text-gray-400 text-left">
                    <th className="pb-2 pr-2">№ заявки</th>
                    <th className="pb-2 pr-2">Номенклатура</th>
                    <th className="pb-2 pr-2">Исполнитель</th>
                    <th className="pb-2 pr-2">Дата принятия</th>
                    <th className="pb-2 pr-2">Дата выполнения</th>
                    <th className="pb-2">Статус</th>
                  </tr>
                </thead>
                <tbody>
                  {tickets.map((t, i) => (
                    <tr key={(t.ticketNumber || "") + i} className="border-t border-gray-100">
                      <td className="py-2 pr-2 font-medium text-gray-700 whitespace-nowrap">{t.ticketNumber || "—"}</td>
                      <td className="py-2 pr-2 text-gray-600">{t.nomenclature || "—"}</td>
                      <td className="py-2 pr-2 text-gray-600 whitespace-nowrap">{t.executor || "—"}</td>
                      <td className="py-2 pr-2 text-gray-600 whitespace-nowrap">{t.dateReceived || "—"}</td>
                      <td className="py-2 pr-2 text-gray-600 whitespace-nowrap">{t.dateDone || "—"}</td>
                      <td className="py-2 text-gray-600 whitespace-nowrap">{t.status || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ExecutorDrilldownModal({ executor, loading, tickets, onClose }) {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-xl shadow-xl max-w-3xl w-full max-h-[85vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-white border-b border-gray-200 px-5 py-4 flex items-start justify-between gap-3">
          <div>
            <h3 className="font-semibold text-gray-800">{executor}</h3>
            <p className="text-xs text-gray-500 mt-1">
              Заявки, отсортированные от самой долгой к самой быстрой
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-xl leading-none px-1"
            aria-label="Закрыть"
          >
            ×
          </button>
        </div>

        <div className="px-5 py-4">
          {loading && <p className="text-sm text-gray-400">Загрузка...</p>}

          {!loading && tickets && tickets.length === 0 && (
            <p className="text-sm text-gray-400 italic">
              Нет заявок с известным сроком выполнения за выбранный период
            </p>
          )}

          {!loading && tickets && tickets.length > 0 && (
            <table className="w-full text-xs">
              <thead>
                <tr className="text-gray-400 text-left">
                  <th className="pb-2 pr-2">№ заявки</th>
                  <th className="pb-2 pr-2">Номенклатура</th>
                  <th className="pb-2 pr-2">Дата принятия</th>
                  <th className="pb-2 pr-2">Дата выполнения</th>
                  <th className="pb-2">Срок</th>
                </tr>
              </thead>
              <tbody>
                {tickets.map((t, i) => (
                  <tr key={t.ticketNumber + i} className="border-t border-gray-100">
                    <td className="py-2 pr-2 font-medium text-gray-700 whitespace-nowrap">{t.ticketNumber || "—"}</td>
                    <td className="py-2 pr-2 text-gray-600">{t.nomenclature || "—"}</td>
                    <td className="py-2 pr-2 text-gray-600 whitespace-nowrap">{t.dateReceived || "—"}</td>
                    <td className="py-2 pr-2 text-gray-600 whitespace-nowrap">{t.dateDone || "—"}</td>
                    <td className="py-2">
                      <SeverityBadge days={t.durationDays} severity={t.severity} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
