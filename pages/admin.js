import { useEffect, useState, useCallback } from "react";
import Head from "next/head";
import Link from "next/link";
import Header from "../components/Header";
import UploadCard from "../components/UploadCard";
import DailyChart from "../components/DailyChart";
import RepeatTickets from "../components/RepeatTickets";
import AdvancedSearch from "../components/AdvancedSearch";
import RepairDurationStats from "../components/RepairDurationStats";
import MonitoringDashboard from "../components/MonitoringDashboard";
import AscMapRussia from "../components/AscMapRussia";
import { sortStatusEntries } from "../lib/statusOrder";
import AdminTetris from "../AdminTetris";

const TABS = [
  { key: "overview", label: "Обзор и исполнители" },
  { key: "duration", label: "Сроки ремонта" },
  { key: "search", label: "Поиск" },
  { key: "repeats", label: "Повторные заявки" },
  { key: "monitoring", label: "Мониторинг" },
  { key: "ascmap", label: "Карта АСЦ по России" },
];

// Quick-select year buttons next to the date range filter. Clicking one
// sets the range to 1 Jan – 31 Dec of that year.
const YEAR_BUTTONS = [2024, 2025, 2026, 2027];

// Converts an HTML date input value (YYYY-MM-DD) to Russian dd.mm.yyyy
// display format. Returns empty string for empty input.
function formatRuDate(isoDate) {
  if (!isoDate) return "";
  const [y, m, d] = isoDate.split("-");
  if (!y || !m || !d) return isoDate;
  return `${d}.${m}.${y}`;
}

export default function AdminPage() {
  const [authChecked, setAuthChecked] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [passwordInput, setPasswordInput] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  const [status, setStatus] = useState(null);
  const [stats, setStats] = useState(null);
  const [executor, setExecutor] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [dailyPeriod, setDailyPeriod] = useState("7d");
  const [drillMonth, setDrillMonth] = useState(null);
  const [tab, setTab] = useState("overview");
  // The "Сроки ремонта" tab keeps its own filters (dates, executor)
  // inside the component. To stop them resetting when the user
  // switches tabs, the component is mounted the first time the tab is
  // opened and then kept mounted (just hidden) instead of being
  // destroyed and recreated on every switch.
  const [durationOpened, setDurationOpened] = useState(false);
  const [loadingStats, setLoadingStats] = useState(false);
  const [statusError, setStatusError] = useState("");
  const [statsError, setStatsError] = useState("");
  const [tetrisOpen, setTetrisOpen] = useState(false);

  const fetchStatus = useCallback(async () => {
    setStatusError("");
    try {
      const res = await fetch("/api/admin/status");
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(`Сервер вернул ошибку ${res.status}${text ? `: ${text.slice(0, 200)}` : ""}`);
      }
      const data = await res.json();
      setStatus(data);
    } catch (err) {
      console.error("fetchStatus failed", err);
      setStatusError(
        "Не удалось загрузить информацию о загруженных файлах. " +
          (err.message || "Проверьте соединение и попробуйте обновить страницу.")
      );
    }
  }, []);

  const fetchStats = useCallback(async () => {
    setLoadingStats(true);
    setStatsError("");
    try {
      const params = new URLSearchParams();
      if (executor) params.append("executor", executor);
      if (startDate) params.append("startDate", startDate);
      if (endDate) params.append("endDate", endDate);
      params.append("dailyPeriod", dailyPeriod);
      if (drillMonth) params.append("drillMonth", drillMonth);
      const res = await fetch(`/api/admin/stats?${params.toString()}`);
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(`Сервер вернул ошибку ${res.status}${text ? `: ${text.slice(0, 200)}` : ""}`);
      }
      const data = await res.json();
      setStats(data);
    } catch (err) {
      console.error("fetchStats failed", err);
      setStats(null);
      setStatsError(
        "Не удалось загрузить статистику. " +
          (err.message || "Проверьте соединение и попробуйте обновить страницу.")
      );
    } finally {
      setLoadingStats(false);
    }
  }, [executor, startDate, endDate, dailyPeriod, drillMonth]);

  // On mount, check whether we already have a valid session cookie
  // before showing either the login screen or the dashboard.
  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/admin/check-session");
        const data = await res.json();
        setAuthenticated(Boolean(data.authenticated));
      } catch (err) {
        setAuthenticated(false);
      } finally {
        setAuthChecked(true);
      }
    })();
  }, []);

  useEffect(() => {
    if (!authenticated) return;
    fetchStatus();
  }, [authenticated, fetchStatus]);

  useEffect(() => {
    if (!authenticated) return;
    fetchStats();
  }, [authenticated, fetchStats]);

  async function handleLogin(e) {
    e.preventDefault();
    setLoginError("");
    setLoggingIn(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: passwordInput }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoginError(data.error || "Неверный пароль");
      } else {
        setAuthenticated(true);
        setPasswordInput("");
      }
    } catch (err) {
      setLoginError("Ошибка соединения с сервером");
    } finally {
      setLoggingIn(false);
    }
  }

  // Year buttons: select the whole year, or clear the dates if that year is
  // already the active selection (so a second click goes back to all time).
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

  function handleReportsChanged() {
    fetchStatus();
    fetchStats();
  }

  if (!authChecked) {
    return (
      <>
        <Head>
          <title>Панель администратора — Polair</title>
        </Head>
        <Header />
        <main className="admin-login max-w-md mx-auto px-4 py-16 text-center text-gray-400 text-sm">
          Загрузка...
        </main>
      </>
    );
  }

  if (!authenticated) {
    return (
      <>
        <Head>
          <title>Панель администратора — Polair</title>
        </Head>
        <Header />
        <main className="admin-login max-w-sm mx-auto px-4 py-16">
          <h1 className="text-xl font-bold text-gray-800 text-center mb-2">
            Панель администратора
          </h1>
          <p className="text-gray-500 text-center text-sm mb-8">
            Введите пароль для доступа к статистике
          </p>
          <form onSubmit={handleLogin} className="flex flex-col gap-3">
            <input
              type="password"
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              placeholder="Пароль"
              autoFocus
              className="border border-gray-300 rounded-lg px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-polair-blue focus:border-transparent text-center tracking-widest"
              inputMode="numeric"
            />
            <button
              type="submit"
              disabled={loggingIn || !passwordInput}
              className="bg-polair-blue hover:bg-polair-dark transition-colors text-white font-medium rounded-lg px-6 py-3 disabled:opacity-60"
            >
              {loggingIn ? "Проверка..." : "Войти"}
            </button>
          </form>
          {loginError && (
            <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 text-sm mt-4 text-center">
              {loginError}
            </div>
          )}
          <div className="text-center mt-6">
            <Link href="/" className="text-sm text-polair-blue hover:underline">
              ← На страницу поиска
            </Link>
          </div>
        </main>
      </>
    );
  }

  return (
    <>
      <Head>
        <title>Панель администратора — Polair</title>
      </Head>
      <Header />

      <main className="admin-workspace max-w-6xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6 flex-wrap gap-2">
          <h1 className="text-xl sm:text-2xl font-bold text-gray-800">
            Панель администратора
          </h1>
          <Link href="/" className="text-sm text-polair-blue hover:underline">
            ← На страницу поиска
          </Link>
        </div>

        {statusError && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 text-sm mb-6 flex items-center justify-between gap-3 flex-wrap">
            <span>{statusError}</span>
            <button
              onClick={fetchStatus}
              className="bg-red-100 hover:bg-red-200 transition-colors text-red-700 text-xs font-medium rounded-md px-3 py-1.5 whitespace-nowrap"
            >
              Повторить попытку
            </button>
          </div>
        )}

        {statsError && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 text-sm mb-6 flex items-center justify-between gap-3 flex-wrap">
            <span>{statsError}</span>
            <button
              onClick={fetchStats}
              className="bg-red-100 hover:bg-red-200 transition-colors text-red-700 text-xs font-medium rounded-md px-3 py-1.5 whitespace-nowrap"
            >
              Повторить попытку
            </button>
          </div>
        )}

        {status && status.durableStorage === false && (
          <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-lg px-4 py-3 text-sm mb-6">
            <strong>Внимание:</strong> не удалось подключиться к
            постоянному хранилищу (Vercel Blob). Загруженные отчёты могут
            периодически пропадать после перезапуска сервера. Проверьте,
            что Blob-хранилище создано и подключено к этому проекту в
            Vercel (Storage → ваш проект должен быть в списке
            подключённых), и что был выполнен <strong>Redeploy</strong>{" "}
            после подключения. Подробности — в README проекта.
          </div>
        )}

        {tab === "overview" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
            <UploadCard
              title="Отчёт за 2027 год"
              reportKey="2027"
              status={status?.["2027"]}
              onChanged={handleReportsChanged}
            />
            <UploadCard
              title="Архив 2024–2026 год"
              reportKey="archive"
              status={status?.archive_2024_2026}
              onChanged={handleReportsChanged}
            />
          </div>
        )}

        <div className="flex gap-2 mb-6 rounded-2xl border border-slate-200 bg-white/90 p-2 shadow-sm overflow-x-auto">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => {
                setTab(t.key);
                if (t.key === "duration") setDurationOpened(true);
              }}
              className={`rounded-xl px-4 py-2.5 text-sm font-semibold whitespace-nowrap transition-all ${
                tab === t.key
                  ? "bg-gradient-to-r from-slate-900 to-blue-800 text-white shadow-md shadow-blue-900/10"
                  : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === "overview" && (
          <>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 flex flex-col gap-6 min-w-0">
              <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-5">
                <h3 className="font-semibold text-gray-800 mb-4">Статистика по исполнителю</h3>
                <div className="flex flex-col sm:flex-row gap-3 mb-4 flex-wrap">
                  <select
                    value={executor}
                    onChange={(e) => setExecutor(e.target.value)}
                    className="w-full sm:w-1/2 sm:flex-none sm:max-w-[50%] border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-polair-blue"
                  >
                    <option value="">Все исполнители</option>
                    {stats?.executors?.map((ex) => (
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
                        onClick={() => {
                          setStartDate("");
                          setEndDate("");
                        }}
                        className="text-xs text-gray-400 hover:text-gray-600 underline whitespace-nowrap"
                      >
                        Сбросить
                      </button>
                    )}
                  </div>
                </div>

                {loadingStats ? (
                  <p className="text-sm text-gray-400">Загрузка...</p>
                ) : stats?.executorStats ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <StatBox label="Всего заявок" value={stats.executorStats.totalTickets} />
                    <div>
                      <p className="text-xs text-gray-400 mb-1">По статусам</p>
                      <div className="flex flex-col gap-1">
                        {sortStatusEntries(Object.entries(stats.executorStats.statusCounts || {})).map(
                          ([s, c]) => (
                            <div key={s} className="flex justify-between text-xs">
                              <span className="text-gray-600 truncate pr-2">{s}</span>
                              <span className="font-semibold text-gray-800">{c}</span>
                            </div>
                          )
                        )}
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>

              {stats?.monthlyAverageCheck?.months?.length > 0 && (
                <MonthlyAverageCheck
                  data={stats.monthlyAverageCheck}
                  executor={executor}
                />
              )}

            </div>

            <div className="lg:col-span-1 min-w-0 flex flex-col gap-6">
              {stats && (
                <DailyChart
                  data={stats.daily || []}
                  chartMode={stats.chartMode}
                  drillMonthLabel={stats.drillMonthLabel}
                  period={dailyPeriod}
                  onPeriodChange={(newPeriod) => {
                    setDrillMonth(null);
                    setDailyPeriod(newPeriod);
                  }}
                  onDrillMonth={(monthNum) => setDrillMonth(monthNum)}
                  onBackToMonths={() => setDrillMonth(null)}
                />
              )}

              {stats?.executorStats && (
                <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-4">
                  <h3 className="font-semibold text-gray-800 text-sm mb-1">Средний чек</h3>
                  <p className="text-[11px] text-gray-400 mb-3">
                    {startDate || endDate
                      ? `За период ${formatRuDate(startDate) || "…"} — ${formatRuDate(endDate) || "…"}`
                      : "За всё время"}
                  </p>
                  {stats.executorStats.averageCheck !== null ? (
                    <>
                      <p className="text-2xl font-bold text-polair-dark">
                        {stats.executorStats.averageCheck.toLocaleString("ru-RU", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}{" "}
                        ₽
                      </p>
                      <p className="text-[11px] text-gray-400 mt-2">
                        По {stats.executorStats.approvedCount} утверждённым заявкам на сумму{" "}
                        {stats.executorStats.approvedSum.toLocaleString("ru-RU", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}{" "}
                        ₽
                      </p>
                    </>
                  ) : (
                    <p className="text-sm text-gray-400 italic">
                      Нет утверждённых заявок за выбранный период
                    </p>
                  )}
                </div>
              )}

              {stats?.topExecutorsByCount && stats.topExecutorsByCount.length > 0 && (
                <div className="flex-1 bg-white border border-gray-200 rounded-xl shadow-sm p-5">
                  <h3 className="font-semibold text-gray-800 mb-1">Топ исполнителей</h3>
                  <p className="text-xs text-gray-400 mb-4">
                    По количеству уникальных заявок за выбранный период
                  </p>
                  <div className="flex flex-col gap-2">
                    {stats.topExecutorsByCount.map((e, i) => (
                      <div key={e.executor + i} className="flex items-center gap-3">
                        <span className="text-xs text-gray-400 w-5 flex-shrink-0 text-right">
                          {i + 1}
                        </span>
                        <span className="text-sm text-gray-700 flex-1 min-w-0 truncate" title={e.executor}>
                          {e.executor}
                        </span>
                        <span className="text-sm font-semibold text-polair-dark flex-shrink-0">
                          {e.count}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {stats?.yearlySummary?.length > 0 && (
            <div className="mt-8">
              <YearColumns years={stats.yearlySummary} executor={executor} />
            </div>
          )}

          {stats?.costBreakdownByYear?.years?.length > 0 && (
            <div className="mt-8">
              <CostBreakdownByYear data={stats.costBreakdownByYear} executor={executor} />
            </div>
          )}

          {stats && (
            <div className="mt-4 flex items-center justify-between gap-3">
              <div className="text-xs text-gray-400">
                Всего строк загружено в систему: {stats.totalRowsLoaded}
              </div>
              <button
                type="button"
                aria-label="Открыть Тетрис"
                title="Играть в Тетрис"
                onClick={() => setTetrisOpen(true)}
                style={{
                  width: 34, height: 34, display: "flex", alignItems: "center",
                  justifyContent: "center", flexShrink: 0, borderRadius: "50%",
                  border: "1px solid #d1d5db", background: "#e5e7eb",
                  color: "#6b7280", opacity: 0.72, cursor: "pointer",
                  boxShadow: "0 2px 7px rgba(15,23,42,.10)",
                  transition: "opacity .2s, background .2s"
                }}
                onMouseEnter={e => { e.currentTarget.style.opacity = "1"; e.currentTarget.style.background = "#d1d5db"; }}
                onMouseLeave={e => { e.currentTarget.style.opacity = ".72"; e.currentTarget.style.background = "#e5e7eb"; }}
              >
                <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 8.1a3.9 3.9 0 1 0 0 7.8 3.9 3.9 0 0 0 0-7.8Z"/>
                  <path d="m19.4 13.5 1.1.9-1.5 2.6-1.4-.5a7.7 7.7 0 0 1-1.5.9l-.3 1.5h-3l-.4-1.5a7.7 7.7 0 0 1-1.5-.9l-1.4.5L8 14.4l1.1-.9a7.3 7.3 0 0 1 0-1.8L8 10.8l1.5-2.6 1.4.5a7.7 7.7 0 0 1 1.5-.9l.4-1.5h3l.3 1.5a7.7 7.7 0 0 1 1.5.9l1.4-.5 1.5 2.6-1.1.9a7.3 7.3 0 0 1 0 1.8Z" transform="translate(-1.3 -1.2)"/>
                </svg>
              </button>
            </div>
          )}
          {tetrisOpen && <AdminTetris onClose={() => setTetrisOpen(false)} />}
          </>
        )}

        {durationOpened && (
          <div className={tab === "duration" ? "" : "hidden"}>
            <RepairDurationStats />
          </div>
        )}

        {tab === "search" && <AdvancedSearch />}

        {tab === "monitoring" && <MonitoringDashboard
          data={stats?.monitoring}
          selectedYear={startDate && endDate && startDate.slice(0, 4) === endDate.slice(0, 4) && startDate.endsWith("-01-01") && endDate.endsWith("-12-31") ? startDate.slice(0, 4) : ""}
          onSelectYear={(year) => {
            setDrillMonth(null);
            if (year) {
              setStartDate(`${year}-01-01`);
              setEndDate(`${year}-12-31`);
            } else {
              setStartDate("");
              setEndDate("");
            }
          }}
        />}

        {tab === "ascmap" && <AscMapRussia />}

        {tab === "repeats" && (
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_8px_28px_rgba(15,23,42,0.045)] sm:p-6">
            <h3 className="mb-4 text-[15px] font-bold tracking-tight text-slate-800">
              Повторные обращения по оборудованию
            </h3>
            <RepeatTickets repeats={stats?.repeats} />
          </div>
        )}
      </main>
    </>
  );
}

function StatBox({ label, value }) {
  return (
    <div>
      <p className="text-xs text-gray-400 mb-1">{label}</p>
      <p className="text-xl font-bold text-polair-dark">{value ?? "—"}</p>
    </div>
  );
}

function fmtMoney(n) {
  return n.toLocaleString("ru-RU", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// Average check for every month in the data (approved tickets only,
// month = month of "Дата принятия заявки"). Independent of the calendar
// period above; follows the executor filter, like the "Средний чек" box.
function MonthlyAverageCheck({ data, executor }) {
  const { months, total, undatedCount } = data;
  const maxAvg = months.reduce((m, r) => Math.max(m, r.averageCheck || 0), 0);

  return (
    <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-4">
      <h3 className="font-semibold text-gray-800 text-sm mb-1">Средний чек по месяцам</h3>
      <p className="text-[11px] text-gray-400 mb-3">
        Утверждённые заявки, месяц — по дате принятия. За выбранный период (все данные, если период не выбран)
        {executor ? ` · ${executor}` : ""}
      </p>

      <div className="flex flex-col gap-2.5 max-h-[560px] overflow-y-auto pr-1">
        {months.map((m) => (
          <div key={m.key}>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs text-gray-700">{m.label}</span>
              <span className="text-[11px] text-gray-400 flex-shrink-0">{m.count} шт.</span>
              <span className="text-sm font-semibold text-polair-dark flex-shrink-0 w-28 text-right">
                {m.averageCheck !== null ? `${fmtMoney(m.averageCheck)} ₽` : "—"}
              </span>
            </div>
            <div className="h-1.5 bg-gray-100 rounded-full mt-1 overflow-hidden">
              <div
                className="h-full bg-polair-blue rounded-full"
                style={{
                  width: maxAvg && m.averageCheck ? `${(m.averageCheck / maxAvg) * 100}%` : "0%",
                }}
              />
            </div>
          </div>
        ))}
      </div>

      {total && (
        <div className="border-t border-gray-100 mt-3 pt-3 flex items-baseline justify-between gap-2">
          <span className="text-xs font-medium text-gray-700">Всего</span>
          <span className="text-[11px] text-gray-400">{total.count} шт.</span>
          <span className="text-sm font-bold text-polair-dark w-28 text-right">
            {total.averageCheck !== null ? `${fmtMoney(total.averageCheck)} ₽` : "—"}
          </span>
        </div>
      )}

      {undatedCount > 0 && (
        <p className="text-[11px] text-amber-700 mt-2">
          Не вошли в список: {undatedCount} утверждённых заявок без даты принятия
        </p>
      )}
    </div>
  );
}

function fmtKm(n) {
  return n.toLocaleString("ru-RU", { minimumFractionDigits: 0, maximumFractionDigits: 1 });
}

// Cost breakdown by month (works / parts from responsible storage / own
// parts / transport) with total mileage. Same population as the average
// check: approved tickets, month = month of "Дата принятия заявки". The
// "Общая стоимость" column equals the monthly sum behind the average check.
function CostBreakdown({ year, data }) {
  const { months, total, hasOther } = data;

  const columns = [
    { key: "work", label: "Стоимость работ" },
    { key: "storageParts", label: "Запчасти с отв. хранения" },
    { key: "ownParts", label: "Собственные запчасти" },
    { key: "transport", label: "Транспортные расходы" },
    ...(hasOther ? [{ key: "other", label: "Прочее" }] : []),
  ];

  const cellCls = "py-2 pl-3 text-right whitespace-nowrap";

  return (
    <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-5">
      <h4 className="font-semibold text-gray-800 mb-3">{year} год</h4>

      <div className="overflow-x-auto -mx-5 px-5">
        <table className="w-full text-xs min-w-[760px]">
          <thead>
            <tr className="text-gray-400 border-b border-gray-200 align-bottom">
              <th className="py-2 pr-3 text-left font-medium">Месяц</th>
              <th className="py-2 pl-3 text-right font-medium">Заявок</th>
              {columns.map((c) => (
                <th key={c.key} className="py-2 pl-3 text-right font-medium">
                  {c.label}, ₽
                </th>
              ))}
              <th className="py-2 pl-3 text-right font-medium">Пробег общий, км</th>
              <th className="py-2 pl-3 text-right font-medium text-gray-600">Общая стоимость, ₽</th>
            </tr>
          </thead>
          <tbody>
            {months.map((m) => (
              <tr key={m.key} className="border-b border-gray-100">
                <td className="py-2 pr-3 text-gray-700 whitespace-nowrap">{m.label}</td>
                <td className={`${cellCls} text-gray-500`}>{m.tickets}</td>
                {columns.map((c) => (
                  <td key={c.key} className={`${cellCls} text-gray-700`}>
                    {m.tickets > 0 ? fmtMoney(m[c.key]) : "—"}
                  </td>
                ))}
                <td className={`${cellCls} text-gray-700`}>
                  {m.tickets > 0 ? fmtKm(m.mileage) : "—"}
                </td>
                <td className={`${cellCls} font-semibold text-polair-dark`}>
                  {m.tickets > 0 ? fmtMoney(m.total) : "—"}
                </td>
              </tr>
            ))}
          </tbody>
          {total && (
            <tfoot>
              <tr className="border-t-2 border-gray-200 font-semibold text-gray-800">
                <td className="py-2 pr-3">Всего</td>
                <td className={cellCls}>{total.tickets}</td>
                {columns.map((c) => (
                  <td key={c.key} className={cellCls}>
                    {fmtMoney(total[c.key])}
                  </td>
                ))}
                <td className={cellCls}>{fmtKm(total.mileage)}</td>
                <td className={`${cellCls} text-polair-dark`}>{fmtMoney(total.total)}</td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
}

// Side-by-side columns, one per year in the selected period: the average
// check for that year (approved tickets only — the same number as in the
// "Средний чек" box) and the top executors by number of tickets that year.
function YearColumns({ years, executor }) {
  return (
    <div>
      <h3 className="font-semibold text-gray-800 mb-1">Средний чек и топ исполнителей по годам</h3>
      <p className="text-xs text-gray-400 mb-4">
        Год — по дате принятия заявки, показаны годы выбранного периода. Средний чек — по
        утверждённым заявкам{executor ? ` исполнителя ${executor}` : ""}; топ исполнителей —
        по количеству заявок любого статуса.
      </p>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {years.map((y) => (
          <YearCard key={y.year} data={y} />
        ))}
      </div>
    </div>
  );
}

function YearCard({ data }) {
  const { year, averageCheck, approvedCount, approvedSum, topExecutors } = data;
  return (
    <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-5 flex flex-col min-w-0">
      <h4 className="text-lg font-bold text-polair-dark">{year}</h4>

      <p className="text-xs text-gray-400 mt-3">Средний чек</p>
      {averageCheck !== null ? (
        <>
          <p className="text-2xl font-bold text-polair-dark">{fmtMoney(averageCheck)} ₽</p>
          <p className="text-[11px] text-gray-400 mt-1">
            По {approvedCount} утверждённым заявкам на сумму {fmtMoney(approvedSum)} ₽
          </p>
        </>
      ) : (
        <p className="text-sm text-gray-400 italic mt-1">Нет утверждённых заявок</p>
      )}

      <div className="border-t border-gray-100 mt-4 pt-4">
        <p className="text-xs text-gray-400 mb-2">Топ исполнителей</p>
        {topExecutors.length > 0 ? (
          <div className="flex flex-col gap-2">
            {topExecutors.map((e, i) => (
              <div key={e.executor + i} className="flex items-center gap-3">
                <span className="text-xs text-gray-400 w-5 flex-shrink-0 text-right">{i + 1}</span>
                <span className="text-sm text-gray-700 flex-1 min-w-0 truncate" title={e.executor}>
                  {e.executor}
                </span>
                <span className="text-sm font-semibold text-polair-dark flex-shrink-0">{e.count}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-gray-400 italic">Нет данных</p>
        )}
      </div>
    </div>
  );
}

// One cost-breakdown table per year in the selected period. Same population
// as the average check, so each table's "Общая стоимость" is the sum behind
// that year's average check.
function CostBreakdownByYear({ data, executor }) {
  return (
    <div>
      <h3 className="font-semibold text-gray-800 mb-1">Разбивка стоимости по месяцам</h3>
      <p className="text-xs text-gray-400 mb-4">
        Утверждённые заявки, месяц — по дате принятия, отдельная таблица на каждый год
        выбранного периода{executor ? ` · ${executor}` : ""}. «Общая стоимость» равна сумме
        заявок за месяц, на которой строится средний чек. Пробег — километры по строкам
        «Тран. расходы».
      </p>
      <div className="flex flex-col gap-6">
        {data.years.map((y) => (
          <CostBreakdown
            key={y.year}
            year={y.year}
            data={{ months: y.months, total: y.total, hasOther: data.hasOther }}
          />
        ))}
      </div>
      {data.undatedCount > 0 && (
        <p className="text-[11px] text-amber-700 mt-3">
          Не вошли в таблицы: {data.undatedCount} утверждённых заявок без даты принятия
        </p>
      )}
    </div>
  );
}
