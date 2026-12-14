// Shares of `counts` in their total, as display strings that add up to
// EXACTLY 100%: "40%", "28,3%", "0%". Each share is shown with one decimal
// (comma separator, no ",0" for whole numbers). Plain rounding can leave the
// shares at 99,9% or 100,1%, so the leftover tenths are handed out by the
// largest-remainder method. Returns "—" for every entry when the total is 0.
export function percentShares(counts) {
  const total = counts.reduce((sum, c) => sum + c, 0);
  if (total <= 0) return counts.map(() => "—");

  const exact = counts.map((c) => (c / total) * 1000); // tenths of a percent
  const tenths = exact.map((x) => Math.floor(x));
  const leftover = 1000 - tenths.reduce((sum, t) => sum + t, 0);

  const byRemainder = exact
    .map((x, i) => ({ i, frac: x - Math.floor(x) }))
    .sort((a, b) => b.frac - a.frac || counts[b.i] - counts[a.i] || a.i - b.i);
  for (let k = 0; k < leftover; k++) tenths[byRemainder[k].i] += 1;

  return tenths.map((t) => `${(t / 10).toLocaleString("ru-RU", { maximumFractionDigits: 1 })}%`);
}
