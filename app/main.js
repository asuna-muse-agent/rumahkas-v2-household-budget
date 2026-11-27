// RumahKas 2 — router + shell. Hash routes, one shared state, every nav link
// is a real route. Reports + Year/Insights/Planner load lazily via import()
// (not in first load).
import { listeners, resetDemo } from "./state.js";
import { viewDashboard, viewTransactions, viewBudgets, viewBills, viewGoals, viewHousehold } from "./views.js";

const NAV = [
  ["", "Dashboard"], ["transactions", "Transactions"], ["budgets", "Budgets"],
  ["bills", "Bills"], ["goals", "Goals"], ["household", "Household"],
  ["reports", "Reports"], ["year", "Year"], ["insights", "Insights"], ["planner", "Planner"],
];

const app = document.getElementById("app");
const nav = document.getElementById("nav");
let renderToken = 0;

function renderNav(route) {
  nav.innerHTML = NAV.map(([r, label]) =>
    `<a href="#/${r}" class="${r === route ? "active" : ""}">${label}</a>`).join("");
}

async function render() {
  const token = ++renderToken;
  const route = (location.hash || "#/").replace(/^#\//, "").replace(/\/$/, "");
  renderNav(route);
  const root = document.createElement("main");
  root.id = "view";
  app.innerHTML = "";
  app.appendChild(root);
  if (route === "transactions") viewTransactions(root);
  else if (route === "budgets") viewBudgets(root);
  else if (route === "bills") viewBills(root);
  else if (route === "goals") viewGoals(root);
  else if (route === "household") viewHousehold(root);
  else if (route === "year" || route === "insights" || route === "planner") {
    const mod = await import("./views2.js");
    if (token !== renderToken) return; // a newer render took over
    if (route === "year") mod.viewYear(root);
    else if (route === "insights") mod.viewInsights(root);
    else mod.viewPlanner(root);
  }
  else if (route === "reports") {
    const mod = await import("./reports.js");
    if (token !== renderToken) return; // a newer render took over
    mod.viewReports(root);
  } else viewDashboard(root);
  window.scrollTo(0, 0);
}

document.getElementById("resetBtn").addEventListener("click", () => {
  if (window.confirm("Reset all demo data back to the Hartono family's original figures?")) resetDemo();
});
window.addEventListener("hashchange", render);
listeners.add(render);
render();
