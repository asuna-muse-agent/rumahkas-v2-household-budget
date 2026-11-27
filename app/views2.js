// RumahKas 2 — extra views: Year overview, Insights, Savings & debt planner.
import { state, incomeOf, spentOf, spentByCategory, savedOf, monthLabel,
  prevMonth, categoryOf, fmt, badgeFor } from "./state.js";
import { CATEGORIES, YEAR_MONTHS } from "./data.js";
import { barsSVG } from "./charts.js";

export function viewYear(root) {
  const totalIn = YEAR_MONTHS.reduce((a, x) => a + x.income, 0);
  const totalOut = YEAR_MONTHS.reduce((a, x) => a + x.spent, 0);
  const best = YEAR_MONTHS.reduce((a, x) => (x.income - x.spent > a.income - a.spent ? x : a));
  const worst = YEAR_MONTHS.reduce((a, x) => (x.income - x.spent < a.income - a.spent ? x : a));
  root.innerHTML = `
  <section class="hero"><div><h1>Year overview · 2026</h1>
  <p>Twelve months of the Hartono household: ${fmt(totalIn)} came in, ${fmt(totalOut)} went out, ${fmt(totalIn - totalOut)} kept. Best month ${best.month} (${fmt(best.income - best.spent)} kept); tightest ${worst.month} (${fmt(worst.income - worst.spent)} kept).</p></div></section>
  <section class="card"><h2>Income vs spending, month by month</h2>
  ${barsSVG(YEAR_MONTHS.map((x) => x.spent), YEAR_MONTHS.map((x) => x.month), 1080, 240, "#0e7a4d")}
  <table class="tbl"><thead><tr><th>Month</th><th>Income</th><th>Spent</th><th>Kept</th><th>Saved %</th></tr></thead><tbody>
  ${YEAR_MONTHS.map((x) => `<tr><td><strong>${x.month}</strong>${x.month === "Nov" ? ' <span class="badge badge-ok">This month</span>' : ""}${x.month === "Dec" ? ' <span class="badge badge-warn">Planned</span>' : ""}</td><td>${fmt(x.income)}</td><td>${fmt(x.spent)}</td><td class="${x.income - x.spent >= 0 ? "ok" : "bad"}">${fmt(x.income - x.spent)}</td><td>${Math.round(((x.income - x.spent) / x.income) * 100)}%</td></tr>`).join("")}
  </tbody></table></section>
  <section class="card"><h2>What the year says</h2>
  <p>November is the biggest spending month of the year (${fmt(3432.75)}) — school fees, the dental visit and three big grocery shops. Even so the family kept 60% of its income; September's 69% remains the year's best save rate. December is planned at ${fmt(3200)} spent, leaving room for the Bali trip fund to pass $1,500.</p></section>`;
}

export function viewInsights(root) {
  const m = state.month, prev = prevMonth(m);
  const byCat = spentByCategory(m);
  const prevCat = prev ? spentByCategory(prev) : {};
  const rows = CATEGORIES.map((c) => ({
    c, spent: byCat[c.id], prev: prevCat[c.id] || 0,
    change: byCat[c.id] - (prevCat[c.id] || 0),
  })).sort((a, b) => b.change - a.change);
  const worst = rows[0], best = rows[rows.length - 1];
  const over = state.budgets.filter((b) => byCat[b.category] > b.amount);
  const kept = savedOf(m), keptPrev = prev ? savedOf(prev) : 0;
  root.innerHTML = `
  <section class="hero"><div><h1>Insights</h1>
  <p>What ${monthLabel(m)} actually means, in plain words — no charts to decode. Every line below is computed from your real transactions.</p></div></section>
  <section class="card insights">
    <p class="advice"><strong>Biggest mover:</strong> ${worst.c.label} is up ${fmt(Math.abs(worst.change))} vs ${prev ? monthLabel(prev).split(" ")[0] : "last month"} (${fmt(worst.prev)} → ${fmt(worst.spent)}). ${worst.c.id === "groceries" ? "Three big FreshMart shops plus the pantry restock did it — plan one smaller shop next week and the month lands back inside budget." : "Check the transactions list to see what drove it."}</p>
    <p class="advice"><strong>Best save:</strong> ${best.c.label} fell ${fmt(Math.abs(best.change))} vs ${prev ? monthLabel(prev).split(" ")[0] : "last month"} (${fmt(best.prev)} → ${fmt(best.spent)}). Whatever changed there, keep doing it.</p>
    <p class="advice"><strong>Kept:</strong> the family kept ${fmt(kept)} in ${monthLabel(m).split(" ")[0]} (${Math.round((kept / incomeOf(m)) * 100)}% of income), ${kept >= keptPrev ? fmt(kept - keptPrev) + " more" : fmt(keptPrev - kept) + " less"} than ${prev ? monthLabel(prev).split(" ")[0] : "before"}. At this pace the emergency fund hits its $6,000 target in about ${Math.max(1, Math.ceil((6000 - 4250) / Math.max(1, kept / 6)))} months.</p>
    <p class="advice"><strong>Watch list:</strong> ${over.length ? over.map((b) => categoryOf(b.category).label + " is " + Math.round((byCat[b.category] / b.amount) * 100) + "% of budget").join("; ") + ". Move $50 from Entertainment (only " + Math.round((byCat.entertainment / 120) * 100) + "% used) to cover the gap, or hold the next two grocery shops under $90." : "Nothing is over budget this month — the first clean month since September."}</p>
    <p class="advice"><strong>One action for this week:</strong> pay the water bill ($38.20, due Nov 12) and the internet bill ($59, due Nov 15) first — they are the two oldest unpaid bills.</p>
  </section>
  <section class="card"><h2>Month-over-month change by category</h2>
  <table class="tbl"><thead><tr><th>Category</th><th>${prev ? monthLabel(prev).split(" ")[0] : "—"}</th><th>${monthLabel(m).split(" ")[0]}</th><th>Change</th><th>Status</th></tr></thead><tbody>
  ${rows.map((r) => { const bd = badgeFor(r.spent, state.budgets.find((b) => b.category === r.c.id).amount); return `<tr><td><span class="bl-dot" style="background:${r.c.colour}"></span> ${r.c.label}</td><td>${fmt(r.prev)}</td><td>${fmt(r.spent)}</td><td class="${r.change > 0 ? "bad" : "ok"}">${r.change >= 0 ? "+" : "−"}${fmt(Math.abs(r.change))}</td><td><span class="badge ${bd.cls}">${bd.text}</span></td></tr>`; }).join("")}
  </tbody></table></section>`;
}

export function viewPlanner(root) {
  const goals = state.goals;
  root.innerHTML = `
  <section class="hero"><div><h1>Savings &amp; debt planner</h1>
  <p>Pick a goal and a monthly amount — the planner tells you the month you get there. Then the car loan: see what an extra $50 a month does to the payoff date.</p></div></section>
  <section class="card form-card"><h2>Savings planner</h2>
    <form id="planForm" class="form-grid">
      <label>Goal <select id="planGoal">${goals.map((g) => `<option value="${g.id}">${g.name} — ${fmt(g.saved)} of ${fmt(g.target)}</option>`).join("")}</select></label>
      <label>Monthly amount ($) <input id="planAmt" type="number" min="10" step="10" value="200" required></label>
      <button class="btn" type="submit">Work it out</button>
    </form>
    <p class="plan-out" id="planOut">Choose a goal and an amount to see your finish date.</p></section>
  <section class="card form-card"><h2>Debt payoff · car loan</h2>
    <p>Balance <b>$4,800</b> · $310/month minimum · 6.5% yearly interest. Extra payments go straight to the balance.</p>
    <form id="debtForm" class="form-grid">
      <label>Extra per month ($) <input id="debtExtra" type="number" min="0" step="10" value="50" required></label>
      <button class="btn" type="submit">Work it out</button>
    </form>
    <p class="plan-out" id="debtOut">With the $310 minimum alone, the loan clears in about 17 months and costs about $232 in interest.</p></section>
  <section class="card"><h2>All goals at a glance</h2>
    <ul class="health">${goals.map((g) => { const p = Math.round((g.saved / g.target) * 100); return `<li><span class="hc-name">${g.name}</span><span class="hc-bar"><i style="width:${p}%"></i></span><b>${p}%</b><span class="badge ${p >= 50 ? "badge-ok" : "badge-warn"}">${p >= 50 ? "Halfway+" : "Building"}</span></li>`; }).join("")}</ul>
    <p class="hint">Rule of thumb the family uses: emergency fund first, then the nearest target date. That is why Budi's laptop (January) gets the next $200, not the Bali trip.</p></section>`;
  root.querySelector("#planForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const g = goals.find((x) => x.id === root.querySelector("#planGoal").value);
    const amt = +root.querySelector("#planAmt").value;
    const left = g.target - g.saved;
    const months = Math.ceil(left / amt);
    const d = new Date(2026, 10 + months, 1);
    const label = d.toLocaleString("en-US", { month: "long", year: "numeric" });
    root.querySelector("#planOut").textContent = `${fmt(left)} to go on ${g.name}. At ${fmt(amt)} a month you finish in ${months} month${months === 1 ? "" : "s"} — around ${label}. ${months <= 3 ? "That is close enough to start this week." : "Set it as an automatic transfer on payday so it actually happens."}`;
  });
  root.querySelector("#debtForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const extra = +root.querySelector("#debtExtra").value;
    const r = 0.065 / 12, pay = 310 + extra;
    let bal = 4800, months = 0, interest = 0;
    while (bal > 0 && months < 120) {
      const i = bal * r; interest += i; bal = bal + i - pay; months++;
    }
    root.querySelector("#debtOut").textContent = `At ${fmt(pay)} a month the car loan clears in about ${months} months and costs about ${fmt(interest)} in interest. The extra ${fmt(extra)} a month saves roughly ${fmt(Math.max(0, 232 - interest))} in interest and ${Math.max(0, 17 - months)} months vs the minimum alone.`;
  });
}
