import { useState } from "react";
import { useRouter } from "next/router";
import Head from "next/head";
import Header from "../components/Header";

const STATUS_COLORS = {
  "утвержден": "approved",
  "в работе": "working",
  "отклонен": "rejected",
};

function statusClass(status) {
  const key = (status || "").toLowerCase();
  for (const [k, v] of Object.entries(STATUS_COLORS)) {
    if (key.includes(k)) return v;
  }
  return "neutral";
}

export default function Home() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [results, setResults] = useState(null);

  async function handleSearch(e) {
    e?.preventDefault();
    setError("");
    setResults(null);
    const trimmed = query.trim();
    if (!trimmed) return;

    setLoading(true);
    try {
      const res = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ q: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Ничего не найдено");
      } else if (data.admin) {
        router.push("/admin");
      } else {
        setResults(data.results);
      }
    } catch {
      setError("Ошибка соединения с сервером. Попробуйте позже.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Head>
        <title>Polair — отслеживание заявок на ремонт</title>
        <meta name="description" content="Проверка статуса заявки на ремонт оборудования Polair по номеру заявки или серийному номеру." />
      </Head>
      <div className="finance-landing">
        <Header />
        <main className="finance-hero">
          <div className="finance-orb finance-orb-one" aria-hidden="true" />
          <div className="finance-orb finance-orb-two" aria-hidden="true" />
          <div className="finance-grid" aria-hidden="true" />
          <div className="finance-hero-inner">
            <div className="finance-copy">
              <div className="finance-eyebrow"><span /> СЕРВИС И ПОДДЕРЖКА POLAIR</div>
              <h1>Контроль<br />ремонта.<br /><em>Без лишних вопросов.</em></h1>
              <p className="finance-subtitle">
                Узнайте актуальный статус заявки на ремонт оборудования — быстро, удобно и в любое время.
              </p>
              <div className="finance-proof">
                <span className="finance-proof-mark">P</span>
                <span>Единая система отслеживания заявок</span>
              </div>
            </div>

            <section className="finance-search-panel" aria-label="Поиск заявки">
              <div className="finance-panel-top">
                <span className="finance-panel-kicker">ОНЛАЙН-СЕРВИС</span>
                <span className="finance-live"><i /> Сервис доступен</span>
              </div>
              <h2>Где находится<br />ваша заявка?</h2>
              <p>Введите номер заявки или серийный номер оборудования.</p>
              <form onSubmit={handleSearch} className="finance-search-form">
                <label htmlFor="tracking-query">Номер заявки или серийный номер</label>
                <input
                  id="tracking-query"
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Например, 12345"
                  className="ym-disable-keys"
                  inputMode="numeric"
                  autoComplete="off"
                />
                <button type="submit" disabled={loading}>
                  {loading ? "Ищем заявку…" : "Найти заявку"}
                  <span aria-hidden="true">↗</span>
                </button>
              </form>
              <div className="finance-panel-foot">
                <span className="finance-lock">⌑</span>
                Поиск по данным вашей заявки
              </div>
              {error && <div className="finance-message finance-error">{error}</div>}
            </section>
          </div>
          <div className="finance-bottomline">
            <span>POLAIR SERVICE</span>
            <span>ПРОЗРАЧНОСТЬ НА КАЖДОМ ЭТАПЕ</span>
            <span>© POLAIR</span>
          </div>
        </main>

        {results && (
          <section className="finance-results">
            <div className="finance-results-heading">
              <span className="finance-eyebrow"><span /> РЕЗУЛЬТАТ ПОИСКА</span>
              <h2>Информация по заявке</h2>
            </div>
            {results.length > 0 ? results.map((r, i) => (
              <article key={i} className="finance-result-card">
                <div className="finance-result-top">
                  <span>ЗАЯВКА № {r.ticketNumber || "—"}</span>
                  <span className={`finance-status ${statusClass(r.status)}`}>{r.status || "Статус не указан"}</span>
                </div>
                <dl className="finance-result-grid">
                  <Row label="Номенклатура" value={r.nomenclature} full />
                  <Row label="Серийный номер" value={r.serialNumber} />
                  <Row label="Исполнитель" value={r.executor} />
                  <Row label="Дата заявки" value={r.dateReceived} />
                  <Row label="Дата выполнения" value={r.dateDone} />
                  <Row label="Организация" value={r.organization} />
                  <Row label="Местонахождение" value={r.location} full />
                  {r.malfunction && <Row label="Неисправность" value={r.malfunction} full />}
                </dl>
              </article>
            )) : <div className="finance-message">По вашему запросу заявок не найдено.</div>}
          </section>
        )}
      </div>
    </>
  );
}

function Row({ label, value, full }) {
  if (!value) return null;
  return (
    <div className={full ? "finance-result-item full" : "finance-result-item"}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
