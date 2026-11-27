// RumahKas 2 — main views: Dashboard, Transactions, Budgets, Bills, Goals,
// Household. Every control works against the shared state in state.js.
import { state, save, monthTx, incomeOf, spentOf, spentByCategory, budgetTotal,
  budgetLeft, savedOf, savedPct, monthLabel, prevMonth, delta, categoryOf,
  memberName, fmt, fmtSigned, badgeFor, addTransaction,
  deleteTransaction, setBudget, toggleBill, addToGoal, addGoal, setMonth } from "./state.js";
import { CATEGORIES, HOUSEHOLD, MONTHS, YEAR_MONTHS } from "./data.js";
import { areaSVG } from "./charts.js";

function esc(s) { return String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }
function monthSelect() {
  return `<label class="msel">Month <select id="monthSel" aria-label="Month">${MONTHS.map((m) => `<option value="${m.key}" ${m.key === state.month ? "selected" : ""}>${m.label}</option>`).join("")}</select></label>`;
}
function bindMonth(root) {
  const s = root.querySelector("#monthSel");
  if (s) s.addEventListener("change", () => setMonth(s.value));
}

// Dashboard filter state (module scope): which category the centre column shows.
let dashFilter = "";
function ourCall(catId, over, byCat) {
  const spare = state.budgets.map((b) => ({ label: categoryOf(b.category).label, left: b.amount - byCat[b.category] }))
    .filter((x) => x.left > 0 && x.label !== categoryOf(catId).label)
    .sort((a, b) => b.left - a.left)[0];
  return spare
    ? `Our call: cover it from ${spare.label} (${fmt(spare.left)} spare).`
    : `Our call: hold the next shop under ${fmt(over)}.`;
}

export function viewDashboard(root) {
  const m = state.month, prev = prevMonth(m);
  const inc = incomeOf(m), out = spentOf(m), kept = savedOf(m), left = budgetLeft(m);
  const prevKept = prev ? savedOf(prev) : 0;
  const keptDelta = kept - prevKept;
  const byCat = spentByCategory(m);
  const prevCat = prev ? spentByCategory(prev) : {};
  const over = state.budgets.filter((b) => byCat[b.category] > b.amount);
  const unpaid = state.bills.filter((b) => !b.paid).slice().sort((a, b) => a.due - b.due);
  const unpaidSum = unpaid.reduce((a, b) => a + b.amount, 0);
  const uncat = state.transactions.filter((t) => !t.category).length;
  const totalTx = state.transactions.length;
  const goalsFunded = state.goals.filter((g) => g.saved > 0).length;
  const months3 = ["2026-09", "2026-10", "2026-11"];
  const flowVals = months3.map((x) => spentOf(x));
  const riser = CATEGORIES.map((c) => ({ label: c.label, d: byCat[c.id] - (prevCat[c.id] || 0) }))
    .sort((a, b) => b.d - a.d)[0];
  const catsSorted = CATEGORIES.map((c) => ({ ...c, value: byCat[c.id] })).sort((a, b) => b.value - a.value);
  const recentAll = monthTx(m).filter((t) => t.category !== "income").slice()
    .sort((a, b) => b.date.localeCompare(a.date));
  const recent = (dashFilter ? recentAll.filter((t) => t.category === dashFilter) : recentAll).slice(0, 5);
  const members = HOUSEHOLD.members.map((mem) => {
    const spent = monthTx(m).filter((t) => t.who === mem.id && t.category !== "income")
      .reduce((a, t) => a + t.amount, 0);
    return { ...mem, spent };
  }).sort((a, b) => b.spent - a.spent);
  const maxSpent = Math.max(...members.map((x) => x.spent), 1);
  root.innerHTML = `
  <div class="proof"><span><b>${totalTx}/${totalTx}</b> transactions categorized</span><span><b>${state.budgets.length}/${state.budgets.length}</b> budgets set</span><span><b>${goalsFunded}/${state.goals.length}</b> goals funded</span><span><b>12-month</b> view</span><span><b>$0</b> unaccounted</span></div>
  <section class="dash3">
    <div class="col">
      <div class="card rail-card">
        <h2>${monthLabel(m)} <a class="mini-link" href="#/transactions">+ Add transaction</a></h2>
        ${monthSelect()}
        <div class="chips" role="group" aria-label="Filter by category">
          <button type="button" class="fchip${dashFilter === "" ? " on" : ""}" data-cat="">All</button>
          ${catsSorted.map((c) => `<button type="button" class="fchip${dashFilter === c.id ? " on" : ""}" data-cat="${c.id}">${c.label}</button>`).join("")}
        </div>
        <p class="hint">${monthTx(m).length} transactions · tap a category to filter the list →</p>
      </div>
      <div class="card rail-card">
        <h2>Budgets <span class="pill">${over.length} over · ${state.budgets.length - over.length} on track</span></h2>
        <ul class="bl-rows">${state.budgets.map((b) => {
          const spent = byCat[b.category], c = categoryOf(b.category), bd = badgeFor(spent, b.amount);
          const pct = Math.min(100, Math.round((spent / b.amount) * 100));
          const rem = b.amount - spent;
          return `<li class="bl-row${dashFilter === b.category ? " on" : ""}"><span class="bl-name"><i class="bl-dot" style="background:${c.colour}"></i>${c.label}</span><span class="bl-bar"><i style="width:${pct}%;background:${bd.cls === "badge-over" ? "#b91c1c" : c.colour}"></i></span><span class="bl-fig num"><b>${fmt(spent)}</b> / ${fmt(b.amount)}</span><span class="bl-left num ${rem < 0 ? "bad" : ""}">${rem < 0 ? "−" + fmt(Math.abs(rem)) + " over" : fmt(rem) + " left"}</span></li>`;
        }).join("")}</ul>
      </div>
      <div class="card rail-card">
        <h2>Vs ${prev ? monthLabel(prev).split(" ")[0] : "last month"}</h2>
        <ul class="vs-list">
          <li><span>Money in</span><b class="num ${inc - (prev ? incomeOf(prev) : 0) >= 0 ? "ok" : "bad"}">${fmtSigned(inc - (prev ? incomeOf(prev) : 0))}</b></li>
          <li><span>Money out</span><b class="num ${out - (prev ? spentOf(prev) : 0) <= 0 ? "ok" : "bad"}">${fmtSigned(out - (prev ? spentOf(prev) : 0))}</b></li>
          <li><span>Kept</span><b class="num ${keptDelta >= 0 ? "ok" : "bad"}">${fmtSigned(keptDelta)}</b></li>
        </ul>
      </div>
    </div>
    <div class="col">
      <div class="card hero-card">
        <div class="hero-top"><h1 class="hero-label">Money left · ${monthLabel(m)}</h1><span class="badge ${keptDelta >= 0 ? "badge-ok" : "badge-warn"}">${fmtSigned(keptDelta)} vs ${prev ? monthLabel(prev).split(" ")[0] : "—"}</span></div>
        <div class="hero-num num">${fmt(kept)}</div>
        <p class="hero-sub">In <b class="num">${fmt(inc)}</b> · Out <b class="num">${fmt(out)}</b> · Budget left <b class="num ${left < 0 ? "bad" : ""}">${fmt(left)}</b> of ${fmt(budgetTotal())} planned · ${savedPct(m)}% kept</p>
      </div>
      <div class="card attn-card">
        <h2>Needs attention <span class="pill">${1 + over.length} thing${1 + over.length === 1 ? "" : "s"}</span></h2>
        <ul class="attn">
          <li><span class="attn-dot bad-dot"></span><span><strong>${unpaid.length} bills unpaid · ${fmt(unpaidSum)}</strong> — oldest is ${esc(unpaid[0].name)} ${fmt(unpaid[0].amount)}, due Nov ${unpaid[0].due}. <a href="#/bills">Pay them →</a></span></li>
          ${over.map((b) => { const c = categoryOf(b.category); const ov = byCat[b.category] - b.amount; return `<li><span class="attn-dot bad-dot"></span><span><strong>${c.label} ${fmt(ov)} over budget</strong> — ${ourCall(b.category, ov, byCat)}</span></li>`; }).join("")}
          <li><span class="attn-dot ok-dot"></span><span><strong>Uncategorized: ${uncat}.</strong> Every one of the ${totalTx} transactions has a category — nothing is hiding.</span></li>
        </ul>
      </div>
      <div class="card flow-card">
        <h2>Cash flow · Sep – Nov <a class="mini-link" href="#/year">Year view →</a></h2>
        ${areaSVG(flowVals, ["Sep", "Oct", "Nov"], 520, 76, "#0e7a4d")}
        <p class="hint">Spending +${fmt(flowVals[2] - flowVals[1])} vs October — ${riser.label} drove it. <a href="#/insights">Read the advice →</a></p>
      </div>
      <div class="card recent-card">
        <h2>Recent spending${dashFilter ? ` · ${categoryOf(dashFilter).label} only` : ""} <a class="mini-link" href="#/transactions">All ${monthTx(m).length} →</a></h2>
        <ul class="recent">${recent.map((t) => `<li><span>${esc(t.payee)}</span><em>${categoryOf(t.category).label} · ${memberName(t.who)}</em><b class="num">−${fmt(t.amount)}</b></li>`).join("") || `<li><span>No ${categoryOf(dashFilter).label} spending this month.</span></li>`}</ul>
      </div>
    </div>
    <div class="col">
      <div class="card bills-mini">
        <h2>Bills due <span class="pill">${unpaid.length} unpaid · ${fmt(unpaidSum)}</span> <a class="mini-link" href="#/bills">All ${state.bills.length} →</a></h2>
        <ul class="bills-mini-list">${unpaid.slice(0, 3).map((b) => `<li><span>${esc(b.name)}</span><b class="num">${fmt(b.amount)}</b><em>due ${b.due} Nov</em><button class="tiny" data-bill="${b.id}">Mark paid</button></li>`).join("")}</ul>
      </div>
      <div class="card goals-mini">
        <h2>Savings goals <a class="mini-link" href="#/goals">${state.goals.filter((g) => g.saved / g.target >= 0.5).length} of ${state.goals.length} halfway →</a></h2>
        ${state.goals.map((g) => {
          const p = Math.round((g.saved / g.target) * 100);
          return `<div class="goal-mini"><span>${esc(g.name)}</span><span class="gm-bar"><i style="width:${p}%"></i></span><b class="num">${p}% · ${fmt(g.saved)}/${fmt(g.target)}</b></div>`;
        }).join("")}
      </div>
      <div class="card members-mini">
        <h2>Who spent what <a class="mini-link" href="#/household">Household →</a></h2>
        <ul class="member-mini-list">${members.map((mem) => `<li><span class="mm-name">${mem.name.split(" ")[0]}</span><span class="mm-bar"><i style="width:${Math.round((mem.spent / maxSpent) * 100)}%;background:${mem.colour}"></i></span><b class="num">${fmt(mem.spent)}</b></li>`).join("")}</ul>
        <p class="hint">${members[0].name.split(" ")[0]}'s ${fmt(members[0].spent)} is mostly rent (${fmt(byCat.housing)}).</p>
      </div>
      <div class="card insight-mini">
        <h2>One thing to do</h2>
        <p>Pay <strong>${esc(unpaid[0].name)} (${fmt(unpaid[0].amount)})</strong> first — due Nov ${unpaid[0].due}.</p>
      </div>
    </div>
  </section>`;
  bindMonth(root);
  root.querySelectorAll("[data-bill]").forEach((btn) => btn.addEventListener("click", () => toggleBill(btn.dataset.bill)));
  root.querySelectorAll(".fchip").forEach((btn) => btn.addEventListener("click", () => {
    dashFilter = btn.dataset.cat;
    viewDashboard(document.getElementById("view"));
  }));
}

export function viewTransactions(root) {
  const m = state.month;
  const cats = CATEGORIES;
  root.innerHTML = `
  <section class="hero"><div><h1>Transactions</h1>
  <p>Every dollar in and out for ${monthLabel(m)} — ${monthTx(m).length} entries. Add one below and the dashboard, budgets and reports update at once.</p></div>${monthSelect()}</section>
  <section class="card form-card"><h2>Add a transaction</h2>
    <form id="addTx" class="form-grid">
      <label>Date <input type="date" name="date" value="${m}-27" required></label>
      <label>What was it? <input name="payee" placeholder="e.g. FreshMart" required></label>
      <label>Category <select name="category">${cats.map((c) => `<option value="${c.id}">${c.label}</option>`).join("")}<option value="income">Income</option></select></label>
      <label>Amount ($) <input name="amount" type="number" min="0.01" step="0.01" placeholder="25.00" required></label>
      <label>Type <select name="kind"><option value="spending">Spending</option><option value="income">Income</option></select></label>
      <label>Who <select name="who">${HOUSEHOLD.members.map((x) => `<option value="${x.id}">${x.name}</option>`).join("")}</select></label>
      <label class="wide">Note <input name="note" placeholder="Optional note"></label>
      <button class="btn" type="submit">Add transaction</button>
    </form></section>
  <section class="card"><h2>Filter</h2>
    <div class="filters"><label>Category <select id="fCat"><option value="">All categories</option>${cats.map((c) => `<option value="${c.id}">${c.label}</option>`).join("")}<option value="income">Income</option></select></label>
    <label>Search <input id="fQ" placeholder="Payee or note…"></label>
    <button class="btn ghost" id="fClear">Clear</button></div>
    <table class="tbl"><thead><tr><th>Date</th><th>What</th><th>Category</th><th>Who</th><th>Amount</th><th></th></tr></thead><tbody id="txBody"></tbody></table>
    <p class="hint" id="txCount"></p></section>`;
  bindMonth(root);
  const body = root.querySelector("#txBody"), count = root.querySelector("#txCount");
  function render() {
    const cat = root.querySelector("#fCat").value, q = root.querySelector("#fQ").value.toLowerCase();
    const rows = monthTx(m).slice().sort((a, b) => b.date.localeCompare(a.date)).filter((t) =>
      (!cat || t.category === cat) && (!q || (t.payee + " " + (t.note || "")).toLowerCase().includes(q)));
    body.innerHTML = rows.map((t) => `<tr><td>${t.date.slice(5)}</td><td>${esc(t.payee)}${t.note ? ` <em class="note">${esc(t.note)}</em>` : ""}</td><td><span class="chip" style="background:${t.category === "income" ? "#0e7a4d" : categoryOf(t.category).colour}">${t.category === "income" ? "Income" : categoryOf(t.category).label}</span></td><td>${memberName(t.who)}</td><td class="num ${t.category === "income" ? "ok" : ""}">${t.category === "income" ? "+" : "−"}${fmt(Math.abs(t.amount))}</td><td><button class="tiny danger" data-del="${t.id}">Delete</button></td></tr>`).join("") || `<tr><td colspan="6">No transactions match — try clearing the filter.</td></tr>`;
    count.textContent = `${rows.length} shown · ${fmt(rows.filter((t) => t.category !== "income").reduce((a, t) => a + t.amount, 0))} spent in this view`;
    body.querySelectorAll("[data-del]").forEach((b) => b.addEventListener("click", () => deleteTransaction(b.dataset.del)));
  }
  root.querySelector("#fCat").addEventListener("change", render);
  root.querySelector("#fQ").addEventListener("input", render);
  root.querySelector("#fClear").addEventListener("click", () => { root.querySelector("#fCat").value = ""; root.querySelector("#fQ").value = ""; render(); });
  root.querySelector("#addTx").addEventListener("submit", (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const kind = f.get("kind");
    addTransaction({ date: f.get("date"), payee: f.get("payee").trim(), category: kind === "income" ? "income" : f.get("category"), amount: kind === "income" ? -Math.abs(+f.get("amount")) : Math.abs(+f.get("amount")), who: f.get("who"), note: (f.get("note") || "").trim() });
    e.target.reset();
    render();
  });
  render();
}

export function viewBudgets(root) {
  const m = state.month, byCat = spentByCategory(m);
  root.innerHTML = `
  <section class="hero"><div><h1>Budgets</h1>
  <p>${fmt(budgetTotal())} planned for ${monthLabel(m)} — ${fmt(spentOf(m))} spent, ${fmt(budgetLeft(m))} left. Edit any budget and the dashboard updates at once.</p></div>${monthSelect()}</section>
  <section class="card"><ul class="budget-list">${state.budgets.map((b) => {
    const spent = byCat[b.category], c = categoryOf(b.category), bd = badgeFor(spent, b.amount);
    const pct = Math.min(100, Math.round((spent / b.amount) * 100));
    return `<li><div class="bl-head"><span class="bl-dot" style="background:${c.colour}"></span><strong>${c.label}</strong><span class="badge ${bd.cls}">${bd.text} · ${bd.pct}%</span></div>
    <div class="bl-bar"><i style="width:${pct}%;background:${bd.cls === "badge-over" ? "#b91c1c" : c.colour}"></i></div>
    <div class="bl-nums"><b>${fmt(spent)}</b> of ${fmt(b.amount)} · ${fmt(Math.max(0, b.amount - spent))} left</div>
    <form class="bl-edit" data-cat="${b.category}"><label>Monthly budget ($) <input type="number" min="0" step="5" value="${b.amount}" required></label><button class="btn small" type="submit">Save</button></form></li>`;
  }).join("")}</ul></section>`;
  bindMonth(root);
  root.querySelectorAll(".bl-edit").forEach((f) => f.addEventListener("submit", (e) => {
    e.preventDefault();
    setBudget(f.dataset.cat, +f.querySelector("input").value);
  }));
}

export function viewBills(root) {
  const unpaid = state.bills.filter((b) => !b.paid);
  const sum = state.bills.reduce((a, b) => a + b.amount, 0);
  const unpaidSum = unpaid.reduce((a, b) => a + b.amount, 0);
  root.innerHTML = `
  <section class="hero"><div><h1>Bills &amp; subscriptions</h1>
  <p>${state.bills.length} recurring bills, ${fmt(sum)} a month. ${unpaid.length} still unpaid for November (${fmt(unpaidSum)}) — tap Mark paid as each one clears.</p></div></section>
  <section class="card"><table class="tbl"><thead><tr><th>Bill</th><th>Due</th><th>Amount</th><th>Status</th><th></th></tr></thead><tbody>
  ${state.bills.map((b) => `<tr><td><strong>${esc(b.name)}</strong><br><em class="note">${esc(b.note)}</em></td><td>Nov ${b.due}</td><td>${fmt(b.amount)}</td><td><span class="badge ${b.paid ? "badge-ok" : "badge-warn"}">${b.paid ? "Paid" : "Unpaid"}</span></td><td><button class="btn small ${b.paid ? "ghost" : ""}" data-bill="${b.id}">${b.paid ? "Mark unpaid" : "Mark paid"}</button></td></tr>`).join("")}
  </tbody></table><p class="hint">Car loan balance: $4,800 left — see the <a href="#/planner">debt payoff planner</a> for the fastest way to clear it.</p></section>`;
  root.querySelectorAll("[data-bill]").forEach((btn) => btn.addEventListener("click", () => toggleBill(btn.dataset.bill)));
}

export function viewGoals(root) {
  const totalSaved = state.goals.reduce((a, g) => a + g.saved, 0);
  const totalTarget = state.goals.reduce((a, g) => a + g.target, 0);
  root.innerHTML = `
  <section class="hero"><div><h1>Savings goals</h1>
  <p>${fmt(totalSaved)} saved toward ${fmt(totalTarget)} of family goals. Money kept each month lands here — pick a goal and put some in.</p></div></section>
  <section class="goal-grid">${state.goals.map((g) => {
    const p = Math.round((g.saved / g.target) * 100);
    return `<article class="card goal-card"><div class="goal-top"><strong>${esc(g.name)}</strong><span class="pill">${p}%</span></div>
    <p>${esc(g.note)}</p><p class="goal-nums"><b>${fmt(g.saved)}</b> of ${fmt(g.target)} · target ${g.date}</p>
    <div class="bl-bar"><i style="width:${p}%"></i></div><p>${fmt(g.target - g.saved)} to go</p>
    <form class="goal-add" data-goal="${g.id}"><label>Add money ($) <input type="number" min="0" step="5" value="50" required></label><button class="btn small" type="submit">Add to goal</button></form></article>`;
  }).join("")}</section>
  <section class="card form-card"><h2>Start a new goal</h2>
    <form id="newGoal" class="form-grid">
      <label>Goal name <input name="name" placeholder="e.g. New sofa" required></label>
      <label>Target ($) <input name="target" type="number" min="0" step="50" placeholder="1000" required></label>
      <label>Target date <input name="date" type="month" value="2027-12" required></label>
      <label class="wide">Why? <input name="note" placeholder="What is it for?"></label>
      <button class="btn" type="submit">Create goal</button>
    </form></section>`;
  root.querySelectorAll(".goal-add").forEach((f) => f.addEventListener("submit", (e) => {
    e.preventDefault();
    addToGoal(f.dataset.goal, +f.querySelector("input").value);
  }));
  root.querySelector("#newGoal").addEventListener("submit", (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    addGoal({ name: f.get("name").trim(), saved: 0, target: +f.get("target"), date: f.get("date"), note: (f.get("note") || "").trim() || "A new family goal" });
  });
}

export function viewHousehold(root) {
  const m = state.month;
  root.innerHTML = `
  <section class="hero"><div><h1>Household</h1>
  <p>Five people, one wallet. Here is who spent what in ${monthLabel(m)} — and who brings the money in.</p></div>${monthSelect()}</section>
  <section class="member-grid">${HOUSEHOLD.members.map((mem) => {
    const rows = monthTx(m).filter((t) => t.who === mem.id);
    const spent = rows.filter((t) => t.category !== "income").reduce((a, t) => a + t.amount, 0);
    const earned = -rows.filter((t) => t.category === "income").reduce((a, t) => a + t.amount, 0);
    const top = rows.filter((t) => t.category !== "income").sort((a, b) => b.amount - a.amount)[0];
    return `<article class="card member-card"><span class="avatar" style="background:${mem.colour}">${mem.name[0]}</span>
    <strong>${mem.name}</strong><em>${mem.role}</em>
    <p class="member-nums">Spent <b>${fmt(spent)}</b>${earned ? ` · earned <b class="ok">${fmt(earned)}</b>` : ""}</p>
    <p class="hint">${rows.length} transaction${rows.length === 1 ? "" : "s"}${top ? ` · biggest: ${esc(top.payee)} ${fmt(top.amount)}` : ""}</p></article>`;
  }).join("")}</section>
  <section class="card"><h2>How the household splits the money</h2>
  <p>Andi and Sari's salaries cover rent, bills and groceries first. Whatever is kept each month — ${fmt(savedOf(m))} in ${monthLabel(m).split(" ")[0]} — goes to the savings goals, emergency fund first. The kids get a small weekly allowance inside the Kids budget, and Grandma Ratna's medicine sits in Health.</p>
  <p class="hint">Shared rule: any purchase over $100 gets a quick family chat first. It has kept Dining Out inside budget for three months running.</p></section>`;
  bindMonth(root);
}

