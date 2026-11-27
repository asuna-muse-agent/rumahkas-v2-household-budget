// RumahKas 2 — shared state: one store, localStorage persistence, every view
// reads the same numbers so an edit anywhere updates the whole site at once.
import { TRANSACTIONS, BUDGETS, BILLS, GOALS, CATEGORIES, MONTHS } from "./data.js";

const KEY = "rumahkas2-state-v1";

function clone(x) { return JSON.parse(JSON.stringify(x)); }

function freshState() {
  return {
    month: "2026-11",
    transactions: clone(TRANSACTIONS),
    budgets: clone(BUDGETS),
    bills: clone(BILLS),
    goals: clone(GOALS),
  };
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return freshState();
    const s = JSON.parse(raw);
    if (!Array.isArray(s.transactions) || !Array.isArray(s.budgets)) return freshState();
    return s;
  } catch (e) { return freshState(); }
}

export const state = load();
export const listeners = new Set();
export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
  listeners.forEach((fn) => fn());
}
export function resetDemo() {
  const f = freshState();
  state.month = f.month; state.transactions = f.transactions;
  state.budgets = f.budgets; state.bills = f.bills; state.goals = f.goals;
  save();
}

export function monthTx(month) {
  return state.transactions.filter((t) => t.date.startsWith(month));
}
export function incomeOf(month) {
  return -monthTx(month).filter((t) => t.category === "income").reduce((a, t) => a + t.amount, 0);
}
export function spentOf(month) {
  return monthTx(month).filter((t) => t.category !== "income").reduce((a, t) => a + t.amount, 0);
}
export function spentByCategory(month) {
  const out = {};
  CATEGORIES.forEach((c) => { out[c.id] = 0; });
  monthTx(month).forEach((t) => {
    if (t.category !== "income" && out[t.category] !== undefined) out[t.category] += t.amount;
  });
  return out;
}
export function budgetTotal() { return state.budgets.reduce((a, b) => a + b.amount, 0); }
export function budgetLeft(month) { return budgetTotal() - spentOf(month); }
export function savedOf(month) { return incomeOf(month) - spentOf(month); }
export function savedPct(month) {
  const inc = incomeOf(month);
  return inc > 0 ? Math.round((savedOf(month) / inc) * 100) : 0;
}
export function monthLabel(month) {
  const m = MONTHS.find((x) => x.key === month);
  return m ? m.label : month;
}
export function prevMonth(month) {
  const i = MONTHS.findIndex((x) => x.key === month);
  return i > 0 ? MONTHS[i - 1].key : null;
}
export function delta(cur, prev) {
  if (!prev && prev !== 0) return null;
  return cur - prev;
}
export function categoryOf(id) {
  return CATEGORIES.find((c) => c.id === id) || { id, label: id, colour: "#666" };
}
export function memberName(id) {
  const names = { andi: "Andi", sari: "Sari", budi: "Budi", ani: "Ani", ratna: "Ratna" };
  return names[id] || id;
}
export function memberFull(id) {
  const names = { andi: "Andi Hartono", sari: "Sari Hartono", budi: "Budi Hartono", ani: "Ani Hartono", ratna: "Grandma Ratna" };
  return names[id] || id;
}
export function fmt(n) {
  const v = Math.round(n * 100) / 100;
  return "$" + v.toLocaleString("en-US", { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 });
}
export function fmtSigned(n) { return (n >= 0 ? "+" : "−") + fmt(Math.abs(n)).slice(0); }
export function badgeFor(spent, budget) {
  const p = budget > 0 ? spent / budget : 0;
  if (p > 1) return { text: "Over budget", cls: "badge-over", pct: Math.round(p * 100) };
  if (p >= 0.85) return { text: "Near limit", cls: "badge-warn", pct: Math.round(p * 100) };
  return { text: "On track", cls: "badge-ok", pct: Math.round(p * 100) };
}
export function addTransaction(t) {
  t.id = "u" + Date.now().toString(36);
  state.transactions.push(t);
  save();
}
export function deleteTransaction(id) {
  state.transactions = state.transactions.filter((t) => t.id !== id);
  save();
}
export function setBudget(category, amount) {
  const b = state.budgets.find((x) => x.category === category);
  if (b) b.amount = amount;
  save();
}
export function toggleBill(id) {
  const b = state.bills.find((x) => x.id === id);
  if (b) b.paid = !b.paid;
  save();
}
export function addToGoal(id, amount) {
  const g = state.goals.find((x) => x.id === id);
  if (g) g.saved = Math.min(g.target, Math.round((g.saved + amount) * 100) / 100);
  save();
}
export function addGoal(g) {
  g.id = "g" + Date.now().toString(36);
  state.goals.push(g);
  save();
}
export function setMonth(m) { state.month = m; save(); }
