// RumahKas 2 — Reports view, loaded lazily (import() after first load) so the
// first-load Totals line stays small. Monthly comparison + category trend.
import { state, spentByCategory, incomeOf, spentOf, fmt, categoryOf } from "./state.js";
import { CATEGORIES, MONTHS, YEAR_MONTHS } from "./data.js";
import { barsSVG, areaSVG } from "./charts.js";

export function viewReports(root) {
  const m = state.month;
  const byCat = spentByCategory(m);
  const top = CATEGORIES.map((c) => ({ c, v: byCat[c.id] })).sort((a, b) => b.v - a.v).slice(0, 5);
  const months = YEAR_MONTHS.map((x) => x.month);
  const biggest = YEAR_MONTHS.reduce((a, x) => (x.spent > a.spent ? x : a));
  const smallest = YEAR_MONTHS.reduce((a, x) => (x.spent < a.spent ? x : a));
  const gBud = state.budgets.find((b) => b.category === "groceries").amount;
  const hBud = state.budgets.find((b) => b.category === "health").amount;
  const gOver = Math.round((byCat.groceries / gBud - 1) * 100);
  const hOver = Math.round((byCat.health / hBud - 1) * 100);
  root.innerHTML = `
  <section class="hero"><div><h1>Reports</h1>
  <p>The month in numbers: where the money went, how it compares with September and October, and the trend underneath it all.</p></div></section>
  <section class="card"><h2>Spending by month · 2026</h2>
  ${barsSVG(YEAR_MONTHS.map((x) => x.spent), months, 1080, 220, "#0e7a4d")}
  <p class="hint">${biggest.month} is the year's biggest spend (${fmt(biggest.spent)}); ${smallest.month} the smallest (${fmt(smallest.spent)}). November income (${fmt(8650)}) is the year's highest so far, and November spending is ${Math.round((3432.75 / 8650) * 100)}% of it.</p></section>
  <section class="grid2">
    <div class="card"><h2>Top 5 categories · ${MONTHS.find((x) => x.key === m).label.split(" ")[0]}</h2>
    <ul class="health">${top.map((t) => { const pct = Math.round((t.v / spentOf(m)) * 100); return `<li><span class="hc-name">${t.c.label}</span><span class="hc-bar"><i style="width:${pct}%;background:${t.c.colour}"></i></span><b>${fmt(t.v)}</b><span class="badge badge-ok">${pct}%</span></li>`; }).join("")}</ul>
    <p class="hint">Housing alone is ${Math.round((byCat.housing / spentOf(m)) * 100)}% of November's spending — rent is the family's one fixed cost, everything else is a choice.</p></div>
    <div class="card"><h2>Income vs spending trend</h2>
    ${areaSVG(YEAR_MONTHS.map((x) => x.income - x.spent), months, 520, 170, "#b45309")}
    <p class="hint">Kept per month, Jan–Dec. The line climbs from ${fmt(YEAR_MONTHS[0].income - YEAR_MONTHS[0].spent)} in January to ${fmt(YEAR_MONTHS[10].income - YEAR_MONTHS[10].spent)} in November — the family keeps more as income grows and spending stays disciplined.</p></div>
  </section>
  <section class="card"><h2>What to do with this report</h2>
  <p>1. Groceries ran ${gOver}% over budget — one smaller weekly shop fixes it. 2. Health ran ${hOver}% over because of Budi's dental visit — a one-off, not a habit. 3. Keep the ${fmt(incomeOf(m) - spentOf(m))} kept this month moving to the emergency fund: it is $1,750 from its $6,000 target.</p></section>`;
}
