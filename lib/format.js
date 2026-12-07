// Share of `count` in `total` as text for the UI, e.g. "40%", "18,5%", "0,1%".
// Up to one decimal place, comma as the decimal separator, and no ",0" for
// whole numbers. A tiny but non-zero share is shown as "<0,1%" rather than a
// misleading "0%". Returns "—" when there is nothing to divide by.
export function formatPercent(count, total) {
  if (!total || total <= 0) return "—";
  const pct = (count / total) * 100;
  if (pct > 0 && pct < 0.1) return "<0,1%";
  return `${pct.toLocaleString("ru-RU", { maximumFractionDigits: 1 })}%`;
}
