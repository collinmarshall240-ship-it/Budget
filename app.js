/* =========================================================
   THE LEDGER — Paycheck Budget App
   Single-file vanilla JS, persists to localStorage.
   ========================================================= */

const STORAGE_KEY = "theLedgerDataV1";
const MS_DAY = 86400000;

const DEFAULT_DATA = {
  settings: { currencySymbol: "$", currencyPosition: "before", weekStart: 0 },
  paychecks: [],
  categories: ["Income", "Savings", "Bills", "Expenses", "Debt Payments"],
  accounts: [],
  bills: [],
  debts: [],
  debtPlan: { strategy: "avalanche", extraPayment: 0 },
  paycheckAssignments: {},
  budgets: {}
};
const TRANSFER_CAT = "Transfer";
const AUTH_KEY = "theLedgerAuthV1";

let data = loadData();
let currentSection = "dashboard";
let calMonth = new Date().getMonth();
let calYear = new Date().getFullYear();
let reportMonth = new Date().getMonth();
let reportYear = new Date().getFullYear();
let yearlyYear = new Date().getFullYear();
let billFilter = { category: "all", status: "all", search: "" };
let editingBillId = null;
let editingDebtId = null;
let planMonth = new Date().getMonth();
let planYear = new Date().getFullYear();
let planTab = "month";

function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_DATA);
    const parsed = JSON.parse(raw);
    return Object.assign(structuredClone(DEFAULT_DATA), parsed);
  } catch (e) {
    return structuredClone(DEFAULT_DATA);
  }
}
function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}
function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}
function todayISO() {
  return new Date().toISOString().slice(0, 10);
}
function fmtMoney(n) {
  const sym = data.settings.currencySymbol || "$";
  const abs = Math.abs(n).toFixed(2);
  const sign = n < 0 ? "-" : "";
  return data.settings.currencyPosition === "after"
    ? `${sign}${abs}${sym}`
    : `${sign}${sym}${abs}`;
}
function catClass(cat) {
  return "cat-" + cat.replace(/\s+/g, "-");
}
function catColor(cat) {
  const map = { "Savings": "var(--steel)", "Bills": "var(--accent-2)", "Expenses": "var(--muted)", "Debt Payments": "var(--red)", "Transfer": "var(--steel)" };
  return map[cat] || "var(--muted-2)";
}
function isIncomeCat(cat) {
  return cat === "Income";
}
function toast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove("show"), 2200);
}

/* ---------------- Navigation ---------------- */
const NAV_ITEMS = [
  { key: "dashboard", label: "Dashboard", icon: iconGrid() },
  { key: "bills", label: "Bills & Income", icon: iconList() },
  { key: "calendar", label: "Calendar", icon: iconCal() },
  { key: "accounts", label: "Accounts", icon: iconWallet() },
  { key: "debts", label: "Debt Payoff", icon: iconDebt() },
  { key: "paycheckplan", label: "Paycheck Plan", icon: iconPaycheck() },
  { key: "reports", label: "Reports", icon: iconChart() },
  { key: "settings", label: "Settings", icon: iconGear() }
];

function iconSvg(paths) {
  return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
}
function iconGrid() { return iconSvg('<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>'); }
function iconList() { return iconSvg('<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>'); }
function iconCal() { return iconSvg('<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>'); }
function iconWallet() { return iconSvg('<path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4Z"/>'); }
function iconChart() { return iconSvg('<line x1="12" y1="20" x2="12" y2="10"/><line x1="18" y1="20" x2="18" y2="4"/><line x1="6" y1="20" x2="6" y2="16"/>'); }
function iconGear() { return iconSvg('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.14.36.4.68.73.9.24.16.52.26.82.3H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>'); }
function iconDebt() { return iconSvg('<path d="M12 1v22"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>'); }
function iconPaycheck() { return iconSvg('<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="3"/><line x1="6" y1="12" x2="6.01" y2="12"/><line x1="18" y1="12" x2="18.01" y2="12"/>'); }

function renderNav() {
  const nav = document.getElementById("navLinks");
  nav.innerHTML = NAV_ITEMS.map(item => `
    <button class="navlink ${currentSection === item.key ? "active" : ""}" data-section="${item.key}">
      ${item.icon}<span>${item.label}</span>
    </button>
  `).join("");
  nav.querySelectorAll("button").forEach(btn => {
    btn.addEventListener("click", () => {
      currentSection = btn.dataset.section;
      renderNav();
      renderMain();
    });
  });
}

function renderMain() {
  const el = document.getElementById("mainContent");
  switch (currentSection) {
    case "dashboard": el.innerHTML = dashboardHTML(); afterDashboard(); break;
    case "bills": el.innerHTML = billsHTML(); afterBills(); break;
    case "calendar": el.innerHTML = calendarHTML(); afterCalendar(); break;
    case "accounts": el.innerHTML = accountsHTML(); afterAccounts(); break;
    case "debts": el.innerHTML = debtsHTML(); afterDebts(); break;
    case "paycheckplan": el.innerHTML = paycheckPlanHTML(); afterPaycheckPlan(); break;
    case "reports": el.innerHTML = reportsHTML(); afterReports(); break;
    case "settings": el.innerHTML = settingsHTML(); afterSettings(); break;
  }
}

/* ---------------- Recurrence engine ---------------- */
function addInterval(date, freq) {
  const d = new Date(date);
  switch (freq) {
    case "weekly": d.setDate(d.getDate() + 7); break;
    case "biweekly": d.setDate(d.getDate() + 14); break;
    case "monthly": d.setMonth(d.getMonth() + 1); break;
    case "yearly": d.setFullYear(d.getFullYear() + 1); break;
    default: return null;
  }
  return d;
}

// Generate occurrences for a single bill within [rangeStart, rangeEnd] (Date objects)
function occurrencesForBill(bill, rangeStart, rangeEnd) {
  const out = [];
  if (!bill.dueDate) return out;
  let cur = new Date(bill.dueDate + "T00:00:00");
  const end = bill.endDate ? new Date(bill.endDate + "T00:00:00") : null;
  const hardCap = new Date(rangeEnd); hardCap.setFullYear(hardCap.getFullYear() + 1);
  let guard = 0;
  if (bill.frequency === "one-time") {
    if (cur >= rangeStart && cur <= rangeEnd) out.push(iso(cur));
    return out;
  }
  while (cur <= rangeEnd && guard < 2000) {
    guard++;
    if (end && cur > end) break;
    if (cur >= rangeStart) out.push(iso(cur));
    const next = addInterval(cur, bill.frequency);
    if (!next) break;
    cur = next;
  }
  return out;
}
function iso(d) { return d.toISOString().slice(0, 10); }

// All occurrences across all bills within range, flattened with bill ref + date
function allOccurrences(rangeStart, rangeEnd) {
  const out = [];
  for (const bill of data.bills) {
    const dates = occurrencesForBill(bill, rangeStart, rangeEnd);
    for (const d of dates) {
      out.push({ bill, date: d, paid: (bill.paidDates || []).includes(d) });
    }
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}
function isPaidInstance(bill, date) {
  return (bill.paidDates || []).includes(date);
}
function toggleInstancePaid(billId, date) {
  const bill = data.bills.find(b => b.id === billId);
  if (!bill) return;
  bill.paidDates = bill.paidDates || [];
  const idx = bill.paidDates.indexOf(date);
  if (idx >= 0) bill.paidDates.splice(idx, 1);
  else bill.paidDates.push(date);
  saveData();
}

/* ---------------- Dashboard ---------------- */
function dashboardHTML() {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  const occ = allOccurrences(monthStart, monthEnd);

  let income = 0, expense = 0;
  for (const o of occ) {
    if (o.bill.type === "transfer") continue;
    if (isIncomeCat(o.bill.category)) income += Number(o.bill.amount);
    else expense += Number(o.bill.amount);
  }
  const net = income - expense;

  const upcomingStart = new Date();
  const upcomingEnd = new Date(); upcomingEnd.setDate(upcomingEnd.getDate() + 14);
  const overdueStart = new Date(); overdueStart.setDate(overdueStart.getDate() - 90);
  const yesterday = new Date(); yesterday.setDate(yesterday.getDate() - 1);
  const overdue = allOccurrences(overdueStart, yesterday).filter(o => !o.paid && o.bill.type !== "transfer");
  const upcoming = [...overdue, ...allOccurrences(upcomingStart, upcomingEnd).filter(o => !o.paid)].slice(0, 8);

  const totalBalance = data.accounts.reduce((sum, a) => sum + accountBalance(a.id), 0);
  const totalDebt = data.debts.reduce((s, d) => s + Math.max(0, debtBalance(d.id)), 0);
  const netWorth = totalBalance - totalDebt;

  return `
    <div class="page-header">
      <div class="page-title"><span class="eyebrow">Overview</span>This Month</div>
      <div class="page-actions">
        <button class="btn primary" id="quickAddBill">+ Add Bill / Income</button>
      </div>
    </div>

    <div class="grid grid-3" style="margin-bottom:16px;">
      <div class="stat-card">
        <div class="stat-label">Income (month)</div>
        <div class="stat-value pos">${fmtMoney(income)}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Expenses (month)</div>
        <div class="stat-value neg">${fmtMoney(expense)}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Net (month)</div>
        <div class="stat-value ${net >= 0 ? "pos" : "neg"}">${fmtMoney(net)}</div>
      </div>
    </div>
    <div class="grid grid-3" style="margin-bottom:20px;">
      <div class="stat-card">
        <div class="stat-label">Net Worth</div>
        <div class="stat-value ${netWorth >= 0 ? "pos" : "neg"}">${fmtMoney(netWorth)}</div>
        <div class="stat-sub">Accounts minus debts</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Total Debt</div>
        <div class="stat-value ${totalDebt > 0 ? "neg" : ""}">${fmtMoney(totalDebt)}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Overdue</div>
        <div class="stat-value ${overdue.length ? "neg" : ""}">${overdue.length}</div>
        <div class="stat-sub">${overdue.length ? "Needs attention" : "You're all caught up"}</div>
      </div>
    </div>

    <div class="grid grid-2">
      <div class="panel">
        <div class="section-title">Overdue &amp; Upcoming</div>
        ${upcoming.length ? `
          <table><tbody>
            ${upcoming.map(o => {
              const isTransfer = o.bill.type === "transfer";
              const isOverdue = o.date < todayISO();
              return `
              <tr class="bill-row" data-bill="${o.bill.id}" data-date="${o.date}">
                <td style="width:26px;"><span class="priority-dot p${o.bill.priority || 3}"></span></td>
                <td>${o.bill.name}<div style="font-size:11px;color:var(--muted-2);margin-top:2px;">${o.date} ${isOverdue ? `<span style="color:var(--red);font-weight:600;">· OVERDUE</span>` : ""}</div></td>
                <td><span class="pill ${isTransfer ? "cat-Transfer" : catClass(o.bill.category)}">${isTransfer ? "⇄ Transfer" : o.bill.category}</span></td>
                <td class="amount ${isTransfer ? "" : isIncomeCat(o.bill.category) ? "pos" : "neg"}" style="text-align:right;">
                  ${isTransfer ? "" : isIncomeCat(o.bill.category) ? "+" : "-"}${fmtMoney(Math.abs(o.bill.amount))}
                </td>
              </tr>
            `;}).join("")}
          </tbody></table>
        ` : `<div class="empty-state"><div class="glyph">📭</div>Nothing due in the next two weeks.</div>`}
      </div>

      <div class="panel">
        <div class="section-title">Accounts</div>
        ${data.accounts.length ? `
          ${data.accounts.map(a => `
            <div class="acc-card">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <span class="name">${ACC_EMOJI[a.type]} ${a.name}</span>
                <span class="acc-type-label">${ACC_LABEL[a.type]}</span>
              </div>
              <div class="bal ${accountBalance(a.id) < 0 ? "neg" : "pos"}">${fmtMoney(accountBalance(a.id))}</div>
            </div>
          `).join("")}
          <div style="margin-top:10px;padding-top:10px;border-top:1px solid var(--border);display:flex;justify-content:space-between;">
            <span class="stat-label" style="margin:0;">Total across accounts</span>
            <span class="amount ${totalBalance < 0 ? "neg" : "pos"}">${fmtMoney(totalBalance)}</span>
          </div>
        ` : `<div class="empty-state"><div class="glyph">🏦</div>No accounts yet.<br><button class="btn small primary" style="margin-top:12px;" id="dashAddAccount">+ Add an account</button></div>`}
      </div>
    </div>
  `;
}
function afterDashboard() {
  document.getElementById("quickAddBill")?.addEventListener("click", () => openBillModal());
  document.getElementById("dashAddAccount")?.addEventListener("click", () => openAccountModal());
  document.querySelectorAll("#mainContent tr.bill-row").forEach(row => {
    row.addEventListener("click", () => openAnyEntryModal(row.dataset.bill));
  });
}

const ACC_EMOJI = { cash: "💵", bank: "🏦", savings: "🐷", credit: "💳", investment: "📈" };
const ACC_LABEL = { cash: "Cash", bank: "Bank", savings: "Savings", credit: "Credit Card", investment: "Investment" };

function accountBalance(accountId) {
  const acc = data.accounts.find(a => a.id === accountId);
  if (!acc) return 0;
  let bal = Number(acc.startBalance) || 0;
  const rangeStart = new Date(2000, 0, 1);
  const rangeEnd = new Date(); rangeEnd.setFullYear(rangeEnd.getFullYear() + 5);
  for (const bill of data.bills) {
    if (bill.type === "transfer") {
      if (bill.fromAccount !== accountId && bill.toAccount !== accountId) continue;
      const dates = occurrencesForBill(bill, rangeStart, rangeEnd);
      for (const d of dates) {
        if (!isPaidInstance(bill, d)) continue;
        if (bill.fromAccount === accountId) bal -= Number(bill.amount);
        if (bill.toAccount === accountId) bal += Number(bill.amount);
      }
      continue;
    }
    if (bill.account !== accountId) continue;
    const dates = occurrencesForBill(bill, rangeStart, rangeEnd);
    for (const d of dates) {
      if (!isPaidInstance(bill, d)) continue;
      bal += isIncomeCat(bill.category) ? Number(bill.amount) : -Number(bill.amount);
    }
  }
  return bal;
}

/* ---------------- Debts ---------------- */
const DEBT_TYPE_LABEL = { credit_card: "Credit Card", loan: "Loan", other: "Other Debt" };
const DEBT_TYPE_EMOJI = { credit_card: "💳", loan: "🏛️", other: "📄" };

function debtBalance(debtId) {
  const debt = data.debts.find(d => d.id === debtId);
  if (!debt) return 0;
  let bal = Number(debt.startBalance) || 0;
  const rangeStart = new Date(2000, 0, 1);
  const rangeEnd = new Date(); rangeEnd.setFullYear(rangeEnd.getFullYear() + 5);
  for (const bill of data.bills) {
    if (bill.debtId !== debtId) continue;
    const dates = occurrencesForBill(bill, rangeStart, rangeEnd);
    for (const d of dates) {
      if (!isPaidInstance(bill, d)) continue;
      bal -= Number(bill.amount);
    }
  }
  return bal;
}

// Simulate a payoff schedule given a strategy and extra monthly payment.
// Returns { months, totalInterest, order: [{id,name,payoffMonth}], schedule }
function simulatePayoff(strategy, extraPayment) {
  const debts = data.debts.map(d => ({
    id: d.id, name: d.name,
    balance: Math.max(0, debtBalance(d.id)),
    apr: Number(d.apr) || 0,
    minPayment: Number(d.minPayment) || 0
  })).filter(d => d.balance > 0);

  if (!debts.length) return { months: 0, totalInterest: 0, order: [], noDebt: true };

  const order = strategy === "avalanche"
    ? [...debts].sort((a, b) => b.apr - a.apr)
    : [...debts].sort((a, b) => a.balance - b.balance);

  const working = order.map(d => ({ ...d, paidOffMonth: null }));
  let month = 0;
  let totalInterest = 0;
  const MAX_MONTHS = 600;
  let extra = Number(extraPayment) || 0;

  while (working.some(d => d.balance > 0.005) && month < MAX_MONTHS) {
    month++;
    let freedUpThisMonth = 0;
    for (const d of working) {
      if (d.balance <= 0) continue;
      const interest = d.balance * (d.apr / 100 / 12);
      totalInterest += interest;
      d.balance += interest;
    }
    let pool = extra;
    for (const d of working) {
      if (d.balance <= 0) continue;
      const pay = Math.min(d.minPayment, d.balance);
      d.balance -= pay;
      if (d.balance <= 0.005 && d.paidOffMonth === null) { d.paidOffMonth = month; freedUpThisMonth += 0; }
    }
    for (const d of working) {
      if (d.balance <= 0) continue;
      if (pool <= 0) break;
      const pay = Math.min(pool, d.balance);
      d.balance -= pay;
      pool -= pay;
      if (d.balance <= 0.005 && d.paidOffMonth === null) d.paidOffMonth = month;
    }
    // rolled-over minimums from already-paid-off debts join the extra pool next month
    extra = extra + working.filter(d => d.paidOffMonth === month).reduce((s, d) => s + d.minPayment, 0);
  }

  return {
    months: month >= MAX_MONTHS ? null : month,
    totalInterest,
    order: working.map(d => ({ id: d.id, name: d.name, payoffMonth: d.paidOffMonth })),
    capped: month >= MAX_MONTHS
  };
}

function debtsHTML() {
  const totalDebt = data.debts.reduce((s, d) => s + Math.max(0, debtBalance(d.id)), 0);
  const plan = simulatePayoff(data.debtPlan.strategy, data.debtPlan.extraPayment);
  const payoffDate = plan.months ? monthsFromNow(plan.months) : null;

  return `
    <div class="page-header">
      <div class="page-title"><span class="eyebrow">Debt</span>Debt Payoff</div>
      <div class="page-actions"><button class="btn primary" id="addDebtBtn">+ Add Debt</button></div>
    </div>

    <div class="grid grid-3" style="margin-bottom:18px;">
      <div class="stat-card"><div class="stat-label">Total Owed</div><div class="stat-value neg">${fmtMoney(totalDebt)}</div></div>
      <div class="stat-card"><div class="stat-label">Debt-Free In</div><div class="stat-value">${plan.noDebt ? "—" : plan.capped ? "600+ mo" : plan.months + " mo"}</div>
        ${payoffDate ? `<div class="stat-sub">Around ${payoffDate}</div>` : ""}
      </div>
      <div class="stat-card"><div class="stat-label">Projected Interest</div><div class="stat-value neg">${plan.noDebt ? fmtMoney(0) : fmtMoney(plan.totalInterest)}</div></div>
    </div>

    <div class="panel" style="margin-bottom:18px;">
      <div class="section-title">Your Debts</div>
      ${data.debts.length ? `
        <table>
          <thead><tr><th>Name</th><th>Type</th><th style="text-align:right;">Balance</th><th style="text-align:right;">APR</th><th style="text-align:right;">Min Payment</th></tr></thead>
          <tbody>
            ${data.debts.map(d => `
              <tr class="bill-row" data-debt="${d.id}">
                <td>${DEBT_TYPE_EMOJI[d.type]} ${d.name}</td>
                <td style="color:var(--muted);">${DEBT_TYPE_LABEL[d.type]}</td>
                <td class="amount neg" style="text-align:right;">${fmtMoney(debtBalance(d.id))}</td>
                <td style="text-align:right;font-family:var(--font-mono);">${Number(d.apr).toFixed(2)}%</td>
                <td style="text-align:right;font-family:var(--font-mono);">${fmtMoney(d.minPayment)}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      ` : `<div class="empty-state"><div class="glyph">🎯</div>No debts tracked yet. Add a credit card or loan to build a payoff plan.</div>`}
    </div>

    <div class="panel">
      <div class="section-title">Payoff Plan</div>
      <div class="row" style="margin-bottom:6px;">
        <div class="field">
          <label>Strategy</label>
          <select id="planStrategy">
            <option value="avalanche" ${data.debtPlan.strategy === "avalanche" ? "selected" : ""}>Avalanche — highest APR first (saves the most interest)</option>
            <option value="snowball" ${data.debtPlan.strategy === "snowball" ? "selected" : ""}>Snowball — smallest balance first (fastest wins)</option>
          </select>
        </div>
        <div class="field">
          <label>Extra payment per month</label>
          <input type="number" step="1" id="planExtra" value="${data.debtPlan.extraPayment}">
        </div>
      </div>
      <button class="btn small primary" id="savePlanBtn" style="margin-bottom:16px;">Update Plan</button>
      ${!plan.noDebt ? `
        <div class="section-title" style="font-size:13px;">Payoff Order</div>
        <table>
          <thead><tr><th>#</th><th>Debt</th><th>Paid Off</th></tr></thead>
          <tbody>
            ${plan.order.slice().sort((a,b)=>(a.payoffMonth||9999)-(b.payoffMonth||9999)).map((d, i) => `
              <tr><td style="color:var(--muted-2);">${i + 1}</td><td>${d.name}</td>
              <td style="color:var(--muted);">${d.payoffMonth ? monthsFromNow(d.payoffMonth) : "beyond 50 years"}</td></tr>
            `).join("")}
          </tbody>
        </table>
      ` : `<div class="form-hint">Add at least one debt with a balance above zero to generate a plan.</div>`}
    </div>
  `;
}
function monthsFromNow(n) {
  const d = new Date();
  d.setMonth(d.getMonth() + n);
  return d.toLocaleString("default", { month: "short", year: "numeric" });
}
function afterDebts() {
  document.getElementById("addDebtBtn").addEventListener("click", () => openDebtModal());
  document.querySelectorAll("[data-debt]").forEach(el => {
    el.addEventListener("click", () => openDebtModal(el.dataset.debt));
  });
  document.getElementById("savePlanBtn").addEventListener("click", () => {
    data.debtPlan.strategy = document.getElementById("planStrategy").value;
    data.debtPlan.extraPayment = parseFloat(document.getElementById("planExtra").value) || 0;
    saveData(); renderMain(); toast("Plan updated");
  });
}
function openDebtModal(debtId = null) {
  editingDebtId = debtId;
  const debt = debtId ? data.debts.find(d => d.id === debtId) : null;
  const accOptions = `<option value="">— none —</option>` + data.accounts.map(a => `<option value="${a.id}" ${debt?.linkedAccount === a.id ? "selected" : ""}>${ACC_EMOJI[a.type]} ${a.name}</option>`).join("");
  openModal(`
    <button class="modal-close" id="closeModalBtn">✕</button>
    <h3>${debt ? "Edit Debt" : "New Debt"}</h3>
    <div class="field"><label>Type</label>
      <select id="dType">
        <option value="credit_card" ${debt?.type === "credit_card" ? "selected" : ""}>Credit Card</option>
        <option value="loan" ${debt?.type === "loan" ? "selected" : ""}>Loan</option>
        <option value="other" ${debt?.type === "other" ? "selected" : ""}>Other Debt</option>
      </select>
    </div>
    <div class="field"><label>Name</label><input type="text" id="dName" value="${debt ? escapeHTML(debt.name) : ""}" placeholder="e.g. Visa Card, Car Loan"></div>
    <div class="row">
      <div class="field"><label>Current balance owed</label><input type="number" step="0.01" id="dBalance" value="${debt ? debt.startBalance : ""}" placeholder="0.00"></div>
      <div class="field"><label>APR (%)</label><input type="number" step="0.01" id="dApr" value="${debt ? debt.apr : ""}" placeholder="e.g. 22.99"></div>
    </div>
    <div class="row">
      <div class="field"><label>Minimum monthly payment</label><input type="number" step="0.01" id="dMin" value="${debt ? debt.minPayment : ""}" placeholder="0.00"></div>
      <div class="field"><label>Due day of month</label><input type="number" min="1" max="28" id="dDueDay" value="${debt ? debt.dueDay : 1}"></div>
    </div>
    <div class="field"><label>Pay from account (optional)</label><select id="dAccount">${accOptions}</select></div>
    <div class="checkbox-row field">
      <input type="checkbox" id="dAutoTrack" ${!debt || debt.autoTrack !== false ? "checked" : ""}>
      <label style="margin:0;">Automatically add the minimum payment to Bills, Calendar &amp; the paycheck planner each month</label>
    </div>
    <div class="form-hint">Extra or one-off payments can still be logged manually as a separate "Debt Payments" entry linked to this debt — both reduce the balance above.</div>
    <div class="modal-actions">
      ${debt ? `<button class="btn danger" id="deleteDebtBtn" style="margin-right:auto;">Delete</button>` : ""}
      <button class="btn soft" id="cancelDebtBtn">Cancel</button>
      <button class="btn primary" id="saveDebtBtn">Save</button>
    </div>
  `);
  document.getElementById("closeModalBtn").addEventListener("click", closeModal);
  document.getElementById("cancelDebtBtn").addEventListener("click", closeModal);
  document.getElementById("saveDebtBtn").addEventListener("click", () => {
    const name = document.getElementById("dName").value.trim();
    const bal = parseFloat(document.getElementById("dBalance").value);
    if (!name || isNaN(bal)) { toast("Please enter a name and balance"); return; }
    const payload = {
      type: document.getElementById("dType").value,
      name, startBalance: bal,
      apr: parseFloat(document.getElementById("dApr").value) || 0,
      minPayment: parseFloat(document.getElementById("dMin").value) || 0,
      dueDay: Math.min(28, Math.max(1, parseInt(document.getElementById("dDueDay").value) || 1)),
      linkedAccount: document.getElementById("dAccount").value || null,
      autoTrack: document.getElementById("dAutoTrack").checked
    };
    let savedDebt;
    if (debt) { Object.assign(debt, payload); savedDebt = debt; }
    else { savedDebt = { id: uid(), ...payload }; data.debts.push(savedDebt); }
    syncAutoDebtBill(savedDebt);
    saveData(); closeModal(); renderMain(); toast("Saved");
  });
  document.getElementById("deleteDebtBtn")?.addEventListener("click", () => {
    if (confirm("Delete this debt? Its auto-tracked payment will be removed; manually logged payments keep their history but unlink.")) {
      data.bills = data.bills.filter(b => !(b.debtId === debtId && b.autoGenerated));
      data.bills.forEach(b => { if (b.debtId === debtId) b.debtId = null; });
      data.debts = data.debts.filter(d => d.id !== debtId);
      saveData(); closeModal(); renderMain();
    }
  });
}
function nextDueDateForDay(day) {
  const now = new Date();
  let d = new Date(now.getFullYear(), now.getMonth(), day);
  if (d < new Date(now.getFullYear(), now.getMonth(), now.getDate())) d.setMonth(d.getMonth() + 1);
  return iso(d);
}
function syncAutoDebtBill(debt) {
  const existing = data.bills.find(b => b.debtId === debt.id && b.autoGenerated);
  if (!debt.autoTrack) {
    if (existing) data.bills = data.bills.filter(b => b !== existing);
    return;
  }
  const payload = {
    name: `${debt.name} — Min Payment`,
    category: "Debt Payments",
    amount: debt.minPayment,
    frequency: "monthly",
    account: debt.linkedAccount || null,
    debtId: debt.id,
    priority: 2,
    notes: "Auto-tracked minimum payment"
  };
  if (existing) {
    Object.assign(existing, payload);
  } else {
    data.bills.push({
      id: uid(), paidDates: [], endDate: null, autoGenerated: true,
      dueDate: nextDueDateForDay(debt.dueDay), ...payload
    });
  }
}

/* ---------------- Bills & Income ---------------- */
function billsHTML() {
  const rangeStart = new Date(); rangeStart.setMonth(rangeStart.getMonth() - 1);
  const rangeEnd = new Date(); rangeEnd.setMonth(rangeEnd.getMonth() + 6);
  let occ = allOccurrences(rangeStart, rangeEnd);

  if (billFilter.category !== "all") occ = occ.filter(o => o.bill.category === billFilter.category);
  if (billFilter.status === "paid") occ = occ.filter(o => o.paid);
  if (billFilter.status === "unpaid") occ = occ.filter(o => !o.paid);
  if (billFilter.search.trim()) {
    const q = billFilter.search.trim().toLowerCase();
    occ = occ.filter(o => o.bill.name.toLowerCase().includes(q) || (o.bill.notes || "").toLowerCase().includes(q));
  }

  const catOptions = ["all", ...data.categories, TRANSFER_CAT].map(c =>
    `<option value="${c}" ${billFilter.category === c ? "selected" : ""}>${c === "all" ? "All categories" : c}</option>`).join("");

  return `
    <div class="page-header">
      <div class="page-title"><span class="eyebrow">Ledger</span>Bills &amp; Income</div>
      <div class="page-actions">
        <button class="btn soft" id="addTransferBtn">⇄ Add Transfer</button>
        <button class="btn primary" id="addBillBtn">+ Add Entry</button>
      </div>
    </div>

    <div class="panel">
      <div style="display:flex;gap:10px;margin-bottom:16px;flex-wrap:wrap;">
        <input type="text" id="filterSearch" placeholder="Search bills…" value="${escapeHTML(billFilter.search)}" style="width:200px;">
        <select id="filterCategory" style="width:auto;">${catOptions}</select>
        <select id="filterStatus" style="width:auto;">
          <option value="all" ${billFilter.status === "all" ? "selected" : ""}>All statuses</option>
          <option value="paid" ${billFilter.status === "paid" ? "selected" : ""}>Paid</option>
          <option value="unpaid" ${billFilter.status === "unpaid" ? "selected" : ""}>Unpaid</option>
        </select>
      </div>

      ${occ.length ? `
        <table>
          <thead><tr>
            <th></th><th>Name</th><th>Category</th><th>Due</th><th>Frequency</th><th style="text-align:right;">Amount</th>
          </tr></thead>
          <tbody>
            ${occ.map(o => {
              const isTransfer = o.bill.type === "transfer";
              const fromAcc = isTransfer ? data.accounts.find(a => a.id === o.bill.fromAccount) : null;
              const toAcc = isTransfer ? data.accounts.find(a => a.id === o.bill.toAccount) : null;
              return `
              <tr>
                <td>
                  <span class="paid-check ${o.paid ? "checked" : ""}" data-bill="${o.bill.id}" data-date="${o.date}">
                    <svg width="11" height="11" viewBox="0 0 20 20" fill="none" stroke="var(--green)" stroke-width="3"><polyline points="4,10 8,14 16,5"/></svg>
                  </span>
                </td>
                <td class="bill-row" data-bill="${o.bill.id}" style="cursor:pointer;">
                  ${o.bill.name}
                  ${isTransfer ? `<div style="font-size:11px;color:var(--muted-2);">${fromAcc ? fromAcc.name : "—"} → ${toAcc ? toAcc.name : "—"}</div>`
                    : o.bill.notes ? `<div style="font-size:11px;color:var(--muted-2);">${escapeHTML(o.bill.notes)}</div>` : ""}
                </td>
                <td><span class="pill ${isTransfer ? "cat-Transfer" : catClass(o.bill.category)}">${isTransfer ? "⇄ Transfer" : o.bill.category}</span></td>
                <td style="font-family:var(--font-mono);font-size:12.5px;">${o.date}${(!o.paid && o.date < todayISO() && !isTransfer) ? ` <span style="color:var(--red);font-weight:600;">OVERDUE</span>` : ""}</td>
                <td style="color:var(--muted);font-size:12.5px;text-transform:capitalize;">${o.bill.frequency.replace("-", " ")}</td>
                <td class="amount ${isTransfer ? "" : isIncomeCat(o.bill.category) ? "pos" : "neg"}" style="text-align:right;">
                  ${isTransfer ? "" : isIncomeCat(o.bill.category) ? "+" : "-"}${fmtMoney(Math.abs(o.bill.amount))}
                </td>
              </tr>
            `;}).join("")}
          </tbody>
        </table>
      ` : `<div class="empty-state"><div class="glyph">🗒️</div>No entries match. Add your first bill or paycheck.</div>`}
    </div>
  `;
}
function escapeHTML(s) { const d = document.createElement("div"); d.textContent = s; return d.innerHTML; }

function afterBills() {
  document.getElementById("addBillBtn").addEventListener("click", () => openBillModal());
  document.getElementById("addTransferBtn").addEventListener("click", () => openTransferModal());
  document.getElementById("filterSearch").addEventListener("input", (e) => {
    billFilter.search = e.target.value;
    const cursorPos = e.target.selectionStart;
    renderMain();
    const newInput = document.getElementById("filterSearch");
    if (newInput) { newInput.focus(); newInput.setSelectionRange(cursorPos, cursorPos); }
  });
  document.getElementById("filterCategory").addEventListener("change", (e) => { billFilter.category = e.target.value; renderMain(); });
  document.getElementById("filterStatus").addEventListener("change", (e) => { billFilter.status = e.target.value; renderMain(); });
  document.querySelectorAll(".paid-check").forEach(el => {
    el.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleInstancePaid(el.dataset.bill, el.dataset.date);
      renderMain();
    });
  });
  document.querySelectorAll(".bill-row").forEach(el => {
    el.addEventListener("click", () => openAnyEntryModal(el.dataset.bill));
  });
}
function openAnyEntryModal(billId) {
  const bill = data.bills.find(b => b.id === billId);
  if (!bill) return;
  if (bill.type === "transfer") openTransferModal(billId);
  else openBillModal(billId);
}

/* ---------------- Calendar ---------------- */
function calendarHTML() {
  const first = new Date(calYear, calMonth, 1);
  const startWeekday = (first.getDay() - data.settings.weekStart + 7) % 7;
  const gridStart = new Date(calYear, calMonth, 1 - startWeekday);
  const gridEnd = new Date(gridStart); gridEnd.setDate(gridEnd.getDate() + 41);
  const occ = allOccurrences(gridStart, gridEnd);
  const byDate = {};
  for (const o of occ) { (byDate[o.date] = byDate[o.date] || []).push(o); }

  const dowLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const rotated = [...dowLabels.slice(data.settings.weekStart), ...dowLabels.slice(0, data.settings.weekStart)];
  const monthName = first.toLocaleString("default", { month: "long" });
  const todayStr = todayISO();

  let cells = "";
  for (let i = 0; i < 42; i++) {
    const d = new Date(gridStart); d.setDate(d.getDate() + i);
    const dStr = iso(d);
    const items = byDate[dStr] || [];
    const isOther = d.getMonth() !== calMonth;
    const isToday = dStr === todayStr;
    cells += `
      <div class="cal-day ${isOther ? "other-month" : ""} ${isToday ? "today" : ""}" data-date="${dStr}">
        <div class="daynum">${d.getDate()}</div>
        ${items.slice(0, 3).map(o => `<div class="cal-item ${o.bill.type === "transfer" ? "cat-Transfer" : catClass(o.bill.category)}" title="${o.bill.name}">${o.bill.type === "transfer" ? "⇄ " : ""}${o.bill.name}</div>`).join("")}
        ${items.length > 3 ? `<div class="cal-more">+${items.length - 3} more</div>` : ""}
      </div>
    `;
  }

  return `
    <div class="page-header">
      <div class="page-title"><span class="eyebrow">Schedule</span>Calendar</div>
    </div>
    <div class="panel">
      <div class="cal-head">
        <div class="cal-title">${monthName} ${calYear}</div>
        <div class="cal-nav">
          <button class="icon-btn" id="calPrev">‹</button>
          <button class="btn small" id="calToday">Today</button>
          <button class="icon-btn" id="calNext">›</button>
        </div>
      </div>
      <div class="cal-grid">
        ${rotated.map(l => `<div class="cal-dow">${l}</div>`).join("")}
        ${cells}
      </div>
    </div>
  `;
}
function afterCalendar() {
  document.getElementById("calPrev").addEventListener("click", () => { calMonth--; if (calMonth < 0) { calMonth = 11; calYear--; } renderMain(); });
  document.getElementById("calNext").addEventListener("click", () => { calMonth++; if (calMonth > 11) { calMonth = 0; calYear++; } renderMain(); });
  document.getElementById("calToday").addEventListener("click", () => { calMonth = new Date().getMonth(); calYear = new Date().getFullYear(); renderMain(); });
  document.querySelectorAll(".cal-day").forEach(el => {
    el.addEventListener("click", () => {
      const dStr = el.dataset.date;
      const occ = allOccurrences(new Date(dStr), new Date(dStr));
      if (occ.length >= 1) openAnyEntryModal(occ[0].bill.id);
      else openBillModal(null, dStr);
    });
  });
}

/* ---------------- Accounts ---------------- */
function accountsHTML() {
  const types = ["cash", "bank", "savings", "credit", "investment"];
  return `
    <div class="page-header">
      <div class="page-title"><span class="eyebrow">Balances</span>Accounts</div>
      <div class="page-actions">
        <button class="btn soft" id="transferMoneyBtn">⇄ Transfer Money</button>
        <button class="btn primary" id="addAccountBtn">+ Add Account</button>
      </div>
    </div>
    <div class="grid grid-3">
      ${types.map(t => {
        const accs = data.accounts.filter(a => a.type === t);
        return `
          <div class="panel">
            <div class="acc-col-head">
              <div class="acc-type-label">${ACC_EMOJI[t]} ${ACC_LABEL[t]}</div>
            </div>
            ${accs.length ? accs.map(a => {
              const bal = accountBalance(a.id);
              const hasGoal = a.type === "savings" && a.goalAmount > 0;
              const pct = hasGoal ? Math.max(0, Math.min(100, (bal / a.goalAmount) * 100)) : 0;
              return `
              <div class="acc-card" data-account="${a.id}" style="cursor:pointer;">
                <div class="name">${a.name}</div>
                <div class="bal ${bal < 0 ? "neg" : "pos"}">${fmtMoney(bal)}</div>
                ${hasGoal ? `
                  <div class="goal-bar-track"><div class="goal-bar-fill" style="width:${pct}%;"></div></div>
                  <div style="font-size:11px;color:var(--muted-2);margin-top:5px;">${fmtMoney(bal)} of ${fmtMoney(a.goalAmount)} goal${a.goalDate ? ` · by ${a.goalDate}` : ""}</div>
                ` : ""}
              </div>
            `;}).join("") : `<div style="font-size:12px;color:var(--muted-2);padding:8px 0;">None yet</div>`}
          </div>
        `;
      }).join("")}
    </div>
  `;
}
function afterAccounts() {
  document.getElementById("addAccountBtn").addEventListener("click", () => openAccountModal());
  document.getElementById("transferMoneyBtn").addEventListener("click", () => openTransferModal());
  document.querySelectorAll(".acc-card").forEach(el => {
    el.addEventListener("click", () => openAccountModal(el.dataset.account));
  });
}

/* ---------------- Reports ---------------- */
function reportsHTML() {
  const monthStart = new Date(reportYear, reportMonth, 1);
  const monthEnd = new Date(reportYear, reportMonth + 1, 0);
  const occ = allOccurrences(monthStart, monthEnd);
  const byCat = {};
  for (const c of data.categories) byCat[c] = 0;
  let income = 0, expense = 0;
  for (const o of occ) {
    if (o.bill.type === "transfer") continue;
    byCat[o.bill.category] = (byCat[o.bill.category] || 0) + Number(o.bill.amount);
    if (isIncomeCat(o.bill.category)) income += Number(o.bill.amount); else expense += Number(o.bill.amount);
  }
  const monthName = monthStart.toLocaleString("default", { month: "long" });

  // yearly bars
  const monthsData = [];
  for (let m = 0; m < 12; m++) {
    const ms = new Date(yearlyYear, m, 1), me = new Date(yearlyYear, m + 1, 0);
    const o = allOccurrences(ms, me);
    let inc = 0, exp = 0;
    for (const x of o) {
      if (x.bill.type === "transfer") continue;
      if (isIncomeCat(x.bill.category)) inc += Number(x.bill.amount); else exp += Number(x.bill.amount);
    }
    monthsData.push({ inc, exp });
  }
  const maxVal = Math.max(1, ...monthsData.map(m => Math.max(m.inc, m.exp)));
  const expenseCats = data.categories.filter(c => c !== "Income" && (byCat[c] || 0) > 0);
  const totalExpenseForBar = expenseCats.reduce((s, c) => s + (byCat[c] || 0), 0);

  // 6-month spending trend per category
  const TREND_SPAN = 6;
  const trendMonths = [];
  for (let i = TREND_SPAN - 1; i >= 0; i--) {
    const d = new Date(reportYear, reportMonth - i, 1);
    trendMonths.push({ year: d.getFullYear(), month: d.getMonth() });
  }
  const trendData = {};
  for (const c of data.categories.filter(c => c !== "Income")) {
    trendData[c] = trendMonths.map(tm => {
      const ms = new Date(tm.year, tm.month, 1), me = new Date(tm.year, tm.month + 1, 0);
      const o = allOccurrences(ms, me);
      let total = 0;
      for (const x of o) { if (x.bill.type !== "transfer" && x.bill.category === c) total += Number(x.bill.amount); }
      return total;
    });
  }

  return `
    <div class="page-header">
      <div class="page-title"><span class="eyebrow">Analysis</span>Reports</div>
    </div>

    <div class="panel" style="margin-bottom:18px;">
      <div class="cal-head">
        <div class="cal-title">${monthName} ${reportYear} — Monthly Breakdown</div>
        <div class="cal-nav">
          <button class="icon-btn" id="repPrev">‹</button>
          <button class="icon-btn" id="repNext">›</button>
        </div>
      </div>
      <div class="grid grid-3" style="margin-bottom:16px;">
        <div class="stat-card"><div class="stat-label">Income</div><div class="stat-value pos">${fmtMoney(income)}</div></div>
        <div class="stat-card"><div class="stat-label">Expenses</div><div class="stat-value neg">${fmtMoney(expense)}</div></div>
        <div class="stat-card"><div class="stat-label">Net</div><div class="stat-value ${income - expense >= 0 ? "pos" : "neg"}">${fmtMoney(income - expense)}</div></div>
      </div>
      ${totalExpenseForBar > 0 ? `
        <div class="stat-label" style="margin-bottom:6px;">Where expenses went</div>
        <div style="display:flex;height:16px;border-radius:4px;overflow:hidden;margin-bottom:6px;">
          ${expenseCats.map(c => `<div style="width:${(byCat[c] / totalExpenseForBar) * 100}%;background:${catColor(c)};" title="${c}: ${fmtMoney(byCat[c])}"></div>`).join("")}
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:14px;margin-bottom:18px;">
          ${expenseCats.map(c => `<span style="font-size:11.5px;color:var(--muted);"><span style="display:inline-block;width:9px;height:9px;background:${catColor(c)};border-radius:2px;margin-right:5px;"></span>${c} · ${((byCat[c] / totalExpenseForBar) * 100).toFixed(0)}%</span>`).join("")}
        </div>
      ` : ""}
      <table>
        <thead><tr><th>Category</th><th style="text-align:right;">Budget</th><th style="text-align:right;">Actual</th><th>Progress</th></tr></thead>
        <tbody>
          ${data.categories.filter(c => c !== "Income").map(c => {
            const budget = Number(data.budgets[c]) || 0;
            const actual = byCat[c] || 0;
            const pct = budget > 0 ? Math.min(100, (actual / budget) * 100) : 0;
            const over = budget > 0 && actual > budget;
            return `
            <tr><td><span class="pill ${catClass(c)}">${c}</span></td>
            <td style="text-align:right;font-family:var(--font-mono);color:var(--muted);">${budget > 0 ? fmtMoney(budget) : "—"}</td>
            <td class="amount neg" style="text-align:right;">${fmtMoney(actual)}</td>
            <td style="width:140px;">
              ${budget > 0 ? `
                <div class="budget-bar-track"><div class="budget-bar-fill ${over ? "over" : ""}" style="width:${pct}%;"></div></div>
              ` : `<span style="color:var(--muted-2);font-size:11px;">No budget set</span>`}
            </td></tr>
          `;}).join("")}
          <tr><td><span class="pill cat-Income">Income</span></td>
            <td style="text-align:right;color:var(--muted-2);">—</td>
            <td class="amount pos" style="text-align:right;">${fmtMoney(byCat["Income"] || 0)}</td><td></td></tr>
        </tbody>
      </table>
    </div>

    <div class="panel" style="margin-bottom:18px;">
      <div class="section-title">Monthly Budgets</div>
      <div class="form-hint" style="margin-bottom:12px;">Set a target for each category — the breakdown above tracks how this month's actual spending compares.</div>
      <div class="grid grid-2">
        ${data.categories.filter(c => c !== "Income").map(c => `
          <div class="field">
            <label>${c}</label>
            <input type="number" step="1" class="budget-input" data-cat="${escapeHTML(c)}" value="${data.budgets[c] || ""}" placeholder="No limit">
          </div>
        `).join("")}
      </div>
      <button class="btn small primary" id="saveBudgetsBtn">Save Budgets</button>
    </div>

    <div class="panel" style="margin-bottom:18px;">
      <div class="section-title">Spending Trends — Last ${trendMonths.length} Months</div>
      <table>
        <thead><tr>
          <th>Category</th>
          ${trendMonths.map(tm => `<th style="text-align:right;">${new Date(tm.year, tm.month, 1).toLocaleString("default", { month: "short" })}</th>`).join("")}
          <th style="text-align:right;">Budget</th>
        </tr></thead>
        <tbody>
          ${data.categories.filter(c => c !== "Income").map(c => {
            const budget = Number(data.budgets[c]) || 0;
            return `
            <tr>
              <td><span class="pill ${catClass(c)}">${c}</span></td>
              ${trendData[c].map(v => `<td class="amount ${budget > 0 && v > budget ? "neg" : ""}" style="text-align:right;">${v > 0 ? fmtMoney(v) : "—"}</td>`).join("")}
              <td style="text-align:right;color:var(--muted-2);font-family:var(--font-mono);">${budget > 0 ? fmtMoney(budget) : "—"}</td>
            </tr>
          `;}).join("")}
        </tbody>
      </table>
      <div class="form-hint" style="margin-top:10px;">Amounts in red ran over that category's current monthly budget.</div>
    </div>

    <div class="panel">
      <div class="cal-head">
        <div class="cal-title">${yearlyYear} — Year at a Glance</div>
        <div class="cal-nav">
          <button class="icon-btn" id="yearPrev">‹</button>
          <button class="icon-btn" id="yearNext">›</button>
        </div>
      </div>
      <div class="year-bars">
        ${monthsData.map((m, i) => `
          <div class="year-bar-col">
            <div class="year-bar-track">
              <div class="year-bar income" style="height:${(m.inc / maxVal) * 100}%;" title="Income ${fmtMoney(m.inc)}"></div>
              <div class="year-bar expense" style="height:${(m.exp / maxVal) * 100}%;" title="Expense ${fmtMoney(m.exp)}"></div>
            </div>
            <div class="year-bar-label">${new Date(2000, i, 1).toLocaleString("default", { month: "short" })}</div>
          </div>
        `).join("")}
      </div>
      <div style="display:flex;gap:18px;margin-top:14px;font-size:12px;color:var(--muted);">
        <span><span style="display:inline-block;width:10px;height:10px;background:var(--green-dim);border-radius:2px;margin-right:6px;"></span>Income</span>
        <span><span style="display:inline-block;width:10px;height:10px;background:var(--accent-dim);border-radius:2px;margin-right:6px;"></span>Expenses</span>
      </div>
    </div>
  `;
}
function afterReports() {
  document.getElementById("repPrev").addEventListener("click", () => { reportMonth--; if (reportMonth < 0) { reportMonth = 11; reportYear--; } renderMain(); });
  document.getElementById("repNext").addEventListener("click", () => { reportMonth++; if (reportMonth > 11) { reportMonth = 0; reportYear++; } renderMain(); });
  document.getElementById("yearPrev").addEventListener("click", () => { yearlyYear--; renderMain(); });
  document.getElementById("yearNext").addEventListener("click", () => { yearlyYear++; renderMain(); });
  document.getElementById("saveBudgetsBtn").addEventListener("click", () => {
    document.querySelectorAll(".budget-input").forEach(input => {
      const val = parseFloat(input.value);
      if (input.value === "" || isNaN(val)) delete data.budgets[input.dataset.cat];
      else data.budgets[input.dataset.cat] = val;
    });
    saveData(); renderMain(); toast("Budgets saved");
  });
}

/* ---------------- Settings ---------------- */
function settingsHTML() {
  return `
    <div class="page-header">
      <div class="page-title"><span class="eyebrow">Configure</span>Settings</div>
    </div>

    <div class="grid grid-2">
      <div class="panel">
        <div class="section-title">General</div>
        <div class="field">
          <label>Currency symbol</label>
          <input type="text" id="setCurrencySymbol" value="${data.settings.currencySymbol}" maxlength="4">
        </div>
        <div class="field">
          <label>Symbol position</label>
          <select id="setCurrencyPosition">
            <option value="before" ${data.settings.currencyPosition === "before" ? "selected" : ""}>Before amount ($10.00)</option>
            <option value="after" ${data.settings.currencyPosition === "after" ? "selected" : ""}>After amount (10.00$)</option>
          </select>
        </div>
        <div class="field">
          <label>Week starts on</label>
          <select id="setWeekStart">
            <option value="0" ${data.settings.weekStart === 0 ? "selected" : ""}>Sunday</option>
            <option value="1" ${data.settings.weekStart === 1 ? "selected" : ""}>Monday</option>
          </select>
        </div>
        <button class="btn primary small" id="saveGeneral">Save Settings</button>
      </div>

      <div class="panel">
        <div class="section-title">Paychecks</div>
        <div id="paycheckList">
          ${data.paychecks.map(p => `
            <div class="acc-card" data-paycheck="${p.id}" style="cursor:pointer;">
              <div style="display:flex;justify-content:space-between;">
                <span class="name">${p.name}</span>
                <span class="acc-type-label">${p.frequency}</span>
              </div>
              <div class="bal pos">${fmtMoney(p.amount)}</div>
            </div>
          `).join("")}
        </div>
        ${data.paychecks.length < 2 ? `<button class="btn small" id="addPaycheckBtn">+ Add Paycheck</button>` : `<div class="form-hint">Two paychecks configured. Edit an existing one above.</div>`}
      </div>
    </div>

    <div class="panel" style="margin-top:18px;">
      <div class="section-title">Categories</div>
      <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px;">
        ${data.categories.map(c => `<span class="pill ${catClass(c)}">${c}${["Income","Savings","Bills","Expenses","Debt Payments"].includes(c) ? "" : ` <span data-del-cat="${escapeHTML(c)}" style="cursor:pointer;margin-left:4px;">✕</span>`}</span>`).join("")}
      </div>
      <div class="row">
        <input type="text" id="newCategoryName" placeholder="New category name">
        <button class="btn small" id="addCategoryBtn" style="flex:0 0 auto;">Add</button>
      </div>
    </div>

    <div class="panel" style="margin-top:18px;">
      <div class="section-title">Login &amp; Security</div>
      <div class="form-hint" style="margin-bottom:14px;">This password locks the app on this device only. It does not encrypt your data — see the note on the lock screen.</div>
      <div class="row">
        <div class="field"><label>Current password</label><input type="password" id="curPass"></div>
        <div class="field"><label>New password</label><input type="password" id="newPass"></div>
        <div class="field"><label>Confirm new password</label><input type="password" id="newPass2"></div>
      </div>
      <div class="lock-error" id="pwError"></div>
      <button class="btn small primary" id="changePassBtn">Change Password</button>
    </div>

    <div class="panel" style="margin-top:18px;">
      <div class="section-title">Data</div>
      <div style="display:flex;gap:10px;">
        <button class="btn" id="exportBtn">Export backup (.json)</button>
        <button class="btn" id="exportCsvBtn">Export ledger (.csv)</button>
        <button class="btn danger" id="resetBtn">Reset all data</button>
      </div>
    </div>
  `;
}
function afterSettings() {
  document.getElementById("saveGeneral").addEventListener("click", () => {
    data.settings.currencySymbol = document.getElementById("setCurrencySymbol").value || "$";
    data.settings.currencyPosition = document.getElementById("setCurrencyPosition").value;
    data.settings.weekStart = Number(document.getElementById("setWeekStart").value);
    saveData(); toast("Settings saved"); renderMain();
  });
  document.getElementById("addPaycheckBtn")?.addEventListener("click", () => openPaycheckModal());
  document.querySelectorAll("[data-paycheck]").forEach(el => {
    el.addEventListener("click", () => openPaycheckModal(el.dataset.paycheck));
  });
  document.getElementById("addCategoryBtn").addEventListener("click", () => {
    const input = document.getElementById("newCategoryName");
    const name = input.value.trim();
    if (!name) return;
    if (data.categories.includes(name)) { toast("Category already exists"); return; }
    data.categories.push(name); saveData(); renderMain();
  });
  document.querySelectorAll("[data-del-cat]").forEach(el => {
    el.addEventListener("click", () => {
      const name = el.dataset.delCat;
      data.categories = data.categories.filter(c => c !== name);
      saveData(); renderMain();
    });
  });
  document.getElementById("exportBtn").addEventListener("click", exportBackup);
  document.getElementById("exportCsvBtn").addEventListener("click", exportCsv);
  document.getElementById("changePassBtn").addEventListener("click", async () => {
    const errEl = document.getElementById("pwError");
    errEl.textContent = "";
    const cur = document.getElementById("curPass").value;
    const next = document.getElementById("newPass").value;
    const next2 = document.getElementById("newPass2").value;
    const auth = loadAuth();
    if (!auth) { errEl.textContent = "No login is set up yet."; return; }
    const curHash = await hashPass(cur, auth.salt);
    if (curHash !== auth.hash) { errEl.textContent = "Current password is incorrect."; return; }
    if (next.length < 4) { errEl.textContent = "New password should be at least 4 characters."; return; }
    if (next !== next2) { errEl.textContent = "New passwords don't match."; return; }
    const salt = randomSalt();
    const hash = await hashPass(next, salt);
    saveAuth({ username: auth.username, hash, salt });
    toast("Password changed");
    document.getElementById("curPass").value = "";
    document.getElementById("newPass").value = "";
    document.getElementById("newPass2").value = "";
  });
  document.getElementById("resetBtn").addEventListener("click", () => {
    if (confirm("This will permanently erase all bills, accounts, and settings. Continue?")) {
      data = structuredClone(DEFAULT_DATA);
      saveData(); renderMain(); toast("All data reset");
    }
  });
}
function exportBackup() {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = `ledger-backup-${todayISO()}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
function csvEscape(v) {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
function exportCsv() {
  const start = new Date(); start.setMonth(start.getMonth() - 3);
  const end = new Date(); end.setMonth(end.getMonth() + 12);
  const occ = allOccurrences(start, end);
  const rows = [["Date", "Name", "Category", "Type", "Amount", "Account", "Paid", "Notes"]];
  for (const o of occ) {
    const acc = data.accounts.find(a => a.id === o.bill.account);
    rows.push([
      o.date, o.bill.name,
      o.bill.type === "transfer" ? "Transfer" : o.bill.category,
      o.bill.type === "transfer" ? "transfer" : (isIncomeCat(o.bill.category) ? "income" : "expense"),
      o.bill.amount, acc ? acc.name : "", o.paid ? "yes" : "no", o.bill.notes || ""
    ]);
  }
  const csv = rows.map(r => r.map(csvEscape).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = `ledger-export-${todayISO()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

/* ---------------- Modals ---------------- */
function openModal(html) {
  document.getElementById("modalBox").innerHTML = html;
  document.getElementById("modalBackdrop").classList.add("open");
}
function closeModal() {
  document.getElementById("modalBackdrop").classList.remove("open");
}
document.getElementById("modalBackdrop").addEventListener("click", (e) => {
  if (e.target.id === "modalBackdrop") closeModal();
});

function openBillModal(billId = null, prefillDate = null) {
  editingBillId = billId;
  const bill = billId ? data.bills.find(b => b.id === billId) : null;
  const catOptions = data.categories.map(c => `<option value="${c}" ${bill?.category === c ? "selected" : ""}>${c}</option>`).join("");
  const accOptions = `<option value="">— none —</option>` + data.accounts.map(a => `<option value="${a.id}" ${bill?.account === a.id ? "selected" : ""}>${ACC_EMOJI[a.type]} ${a.name}</option>`).join("");

  openModal(`
    <button class="modal-close" id="closeModalBtn">✕</button>
    <h3>${bill ? "Edit Entry" : "New Bill / Income"}</h3>
    <div class="field"><label>Name</label><input type="text" id="mName" value="${bill ? escapeHTML(bill.name) : ""}" placeholder="e.g. Rent, Paycheck, Netflix"></div>
    <div class="row">
      <div class="field"><label>Category</label><select id="mCategory">${catOptions}</select></div>
      <div class="field"><label>Amount</label><input type="number" step="0.01" id="mAmount" value="${bill ? bill.amount : ""}" placeholder="0.00"></div>
    </div>
    <div class="row">
      <div class="field"><label>Due date</label><input type="date" id="mDueDate" value="${bill ? bill.dueDate : (prefillDate || todayISO())}"></div>
      <div class="field"><label>Frequency</label>
        <select id="mFrequency">
          <option value="one-time" ${bill?.frequency === "one-time" ? "selected" : ""}>One-time</option>
          <option value="weekly" ${bill?.frequency === "weekly" ? "selected" : ""}>Weekly</option>
          <option value="biweekly" ${bill?.frequency === "biweekly" ? "selected" : ""}>Every 2 weeks</option>
          <option value="monthly" ${bill?.frequency === "monthly" ? "selected" : ""}>Monthly</option>
          <option value="yearly" ${bill?.frequency === "yearly" ? "selected" : ""}>Yearly</option>
        </select>
      </div>
    </div>
    <div class="row">
      <div class="field"><label>Account</label><select id="mAccount">${accOptions}</select></div>
      <div class="field"><label>Priority</label>
        <select id="mPriority">
          <option value="1" ${bill?.priority == 1 ? "selected" : ""}>Critical</option>
          <option value="2" ${!bill || bill.priority == 2 ? "selected" : ""}>High</option>
          <option value="3" ${bill?.priority == 3 ? "selected" : ""}>Medium</option>
          <option value="4" ${bill?.priority == 4 ? "selected" : ""}>Low</option>
          <option value="5" ${bill?.priority == 5 ? "selected" : ""}>Optional</option>
        </select>
      </div>
    </div>
    <div class="field" id="debtLinkField" style="${(bill?.category || data.categories[0]) === "Debt Payments" && data.debts.length ? "" : "display:none;"}">
      <label>Applies to debt</label>
      <select id="mDebtId">
        <option value="">— not linked —</option>
        ${data.debts.map(d => `<option value="${d.id}" ${bill?.debtId === d.id ? "selected" : ""}>${DEBT_TYPE_EMOJI[d.type]} ${d.name}</option>`).join("")}
      </select>
      <div class="form-hint">Marking this paid will reduce that debt's balance automatically.</div>
    </div>
    <div class="field"><label>Notes</label><textarea id="mNotes">${bill ? escapeHTML(bill.notes || "") : ""}</textarea></div>
    <div class="modal-actions">
      ${bill ? `<button class="btn danger" id="deleteBillBtn" style="margin-right:auto;">Delete</button>` : ""}
      <button class="btn soft" id="cancelBillBtn">Cancel</button>
      <button class="btn primary" id="saveBillBtn">Save</button>
    </div>
  `);
  document.getElementById("closeModalBtn").addEventListener("click", closeModal);
  document.getElementById("cancelBillBtn").addEventListener("click", closeModal);
  document.getElementById("saveBillBtn").addEventListener("click", saveBillFromModal);
  document.getElementById("mCategory").addEventListener("change", (e) => {
    const df = document.getElementById("debtLinkField");
    df.style.display = (e.target.value === "Debt Payments" && data.debts.length) ? "" : "none";
  });
  document.getElementById("deleteBillBtn")?.addEventListener("click", () => {
    if (confirm("Delete this entry and all its future occurrences?")) {
      data.bills = data.bills.filter(b => b.id !== billId);
      saveData(); closeModal(); renderMain();
    }
  });
}
function saveBillFromModal() {
  const name = document.getElementById("mName").value.trim();
  const amount = parseFloat(document.getElementById("mAmount").value);
  if (!name || isNaN(amount)) { toast("Please enter a name and amount"); return; }
  const payload = {
    name,
    category: document.getElementById("mCategory").value,
    amount: Math.abs(amount),
    dueDate: document.getElementById("mDueDate").value,
    frequency: document.getElementById("mFrequency").value,
    account: document.getElementById("mAccount").value || null,
    priority: Number(document.getElementById("mPriority").value),
    debtId: document.getElementById("mDebtId")?.value || null,
    notes: document.getElementById("mNotes").value.trim()
  };
  if (editingBillId) {
    const bill = data.bills.find(b => b.id === editingBillId);
    Object.assign(bill, payload);
  } else {
    data.bills.push({ id: uid(), paidDates: [], endDate: null, ...payload });
  }
  saveData(); closeModal(); renderMain(); toast("Saved");
}

function openAccountModal(accountId = null) {
  const acc = accountId ? data.accounts.find(a => a.id === accountId) : null;
  const typeOptions = Object.keys(ACC_LABEL).map(t => `<option value="${t}" ${acc?.type === t ? "selected" : ""}>${ACC_EMOJI[t]} ${ACC_LABEL[t]}</option>`).join("");
  openModal(`
    <button class="modal-close" id="closeModalBtn">✕</button>
    <h3>${acc ? "Edit Account" : "New Account"}</h3>
    <div class="field"><label>Account type</label><select id="aType">${typeOptions}</select></div>
    <div class="field"><label>Name</label><input type="text" id="aName" value="${acc ? escapeHTML(acc.name) : ""}" placeholder="e.g. Main Checking"></div>
    <div class="field"><label>Start balance</label><input type="number" step="0.01" id="aBalance" value="${acc ? acc.startBalance : ""}" placeholder="0.00">
      <div class="form-hint">For credit cards, enter a negative number if you carry a balance.</div>
    </div>
    <div id="goalFields" style="${acc?.type === "savings" ? "" : "display:none;"}">
      <div class="row">
        <div class="field"><label>Savings goal (optional)</label><input type="number" step="0.01" id="aGoalAmount" value="${acc?.goalAmount || ""}" placeholder="e.g. 5000"></div>
        <div class="field"><label>Target date</label><input type="date" id="aGoalDate" value="${acc?.goalDate || ""}"></div>
      </div>
    </div>
    <div class="modal-actions">
      ${acc ? `<button class="btn danger" id="deleteAccBtn" style="margin-right:auto;">Delete</button>` : ""}
      <button class="btn soft" id="cancelAccBtn">Cancel</button>
      <button class="btn primary" id="saveAccBtn">Save</button>
    </div>
  `);
  document.getElementById("closeModalBtn").addEventListener("click", closeModal);
  document.getElementById("cancelAccBtn").addEventListener("click", closeModal);
  document.getElementById("aType").addEventListener("change", (e) => {
    document.getElementById("goalFields").style.display = e.target.value === "savings" ? "" : "none";
  });
  document.getElementById("saveAccBtn").addEventListener("click", () => {
    const name = document.getElementById("aName").value.trim();
    const bal = parseFloat(document.getElementById("aBalance").value || "0");
    if (!name) { toast("Please enter a name"); return; }
    const type = document.getElementById("aType").value;
    const payload = { type, name, startBalance: bal };
    if (type === "savings") {
      const goalAmount = parseFloat(document.getElementById("aGoalAmount").value);
      payload.goalAmount = isNaN(goalAmount) ? null : goalAmount;
      payload.goalDate = document.getElementById("aGoalDate").value || null;
    } else {
      payload.goalAmount = null; payload.goalDate = null;
    }
    if (acc) Object.assign(acc, payload);
    else data.accounts.push({ id: uid(), ...payload });
    saveData(); closeModal(); renderMain(); toast("Saved");
  });
  document.getElementById("deleteAccBtn")?.addEventListener("click", () => {
    if (confirm("Delete this account? Bills linked to it will keep their history but show no account.")) {
      data.accounts = data.accounts.filter(a => a.id !== accountId);
      data.bills.forEach(b => { if (b.account === accountId) b.account = null; });
      saveData(); closeModal(); renderMain();
    }
  });
}

function openTransferModal(billId = null, prefillDate = null) {
  editingBillId = billId;
  const bill = billId ? data.bills.find(b => b.id === billId) : null;
  if (data.accounts.length < 2) {
    openModal(`
      <button class="modal-close" id="closeModalBtn">✕</button>
      <h3>Transfer Money</h3>
      <div class="empty-state" style="padding:10px 0 4px;">You need at least two accounts to move money between them.</div>
      <div class="modal-actions"><button class="btn soft" id="cancelBillBtn">Close</button></div>
    `);
    document.getElementById("closeModalBtn").addEventListener("click", closeModal);
    document.getElementById("cancelBillBtn").addEventListener("click", closeModal);
    return;
  }
  const accOptions = (excludeId) => data.accounts
    .map(a => `<option value="${a.id}" ${a.id === excludeId ? "selected" : ""}>${ACC_EMOJI[a.type]} ${a.name}</option>`).join("");

  openModal(`
    <button class="modal-close" id="closeModalBtn">✕</button>
    <h3>${bill ? "Edit Transfer" : "Transfer Money"}</h3>
    <div class="field"><label>Label (optional)</label><input type="text" id="tName" value="${bill ? escapeHTML(bill.name) : ""}" placeholder="e.g. Move to savings"></div>
    <div class="row">
      <div class="field"><label>From account</label><select id="tFrom">${accOptions(bill?.fromAccount)}</select></div>
      <div class="field"><label>To account</label><select id="tTo">${accOptions(bill?.toAccount)}</select></div>
    </div>
    <div class="row">
      <div class="field"><label>Amount</label><input type="number" step="0.01" id="tAmount" value="${bill ? bill.amount : ""}" placeholder="0.00"></div>
      <div class="field"><label>Date</label><input type="date" id="tDate" value="${bill ? bill.dueDate : (prefillDate || todayISO())}"></div>
    </div>
    <div class="field"><label>Frequency</label>
      <select id="tFrequency">
        <option value="one-time" ${!bill || bill.frequency === "one-time" ? "selected" : ""}>One-time</option>
        <option value="weekly" ${bill?.frequency === "weekly" ? "selected" : ""}>Weekly</option>
        <option value="biweekly" ${bill?.frequency === "biweekly" ? "selected" : ""}>Every 2 weeks</option>
        <option value="monthly" ${bill?.frequency === "monthly" ? "selected" : ""}>Monthly</option>
        <option value="yearly" ${bill?.frequency === "yearly" ? "selected" : ""}>Yearly</option>
      </select>
    </div>
    <div class="form-hint">Transfers move money between your own accounts and won't count as income or an expense in your reports. Use Savings, Investment, or Debt Payments categories instead of a transfer for those kinds of moves.</div>
    <div class="modal-actions">
      ${bill ? `<button class="btn danger" id="deleteBillBtn" style="margin-right:auto;">Delete</button>` : ""}
      <button class="btn soft" id="cancelBillBtn">Cancel</button>
      <button class="btn primary" id="saveTransferBtn">Save</button>
    </div>
  `);
  document.getElementById("closeModalBtn").addEventListener("click", closeModal);
  document.getElementById("cancelBillBtn").addEventListener("click", closeModal);
  document.getElementById("saveTransferBtn").addEventListener("click", () => {
    const from = document.getElementById("tFrom").value;
    const to = document.getElementById("tTo").value;
    const amount = parseFloat(document.getElementById("tAmount").value);
    if (from === to) { toast("Pick two different accounts"); return; }
    if (isNaN(amount) || amount <= 0) { toast("Enter an amount"); return; }
    const payload = {
      type: "transfer",
      name: document.getElementById("tName").value.trim() || "Transfer",
      category: TRANSFER_CAT,
      fromAccount: from,
      toAccount: to,
      amount,
      dueDate: document.getElementById("tDate").value,
      frequency: document.getElementById("tFrequency").value
    };
    if (bill) Object.assign(bill, payload);
    else data.bills.push({ id: uid(), paidDates: [], endDate: null, priority: 3, notes: "", ...payload });
    saveData(); closeModal(); renderMain(); toast("Saved");
  });
  document.getElementById("deleteBillBtn")?.addEventListener("click", () => {
    if (confirm("Delete this transfer and all its future occurrences?")) {
      data.bills = data.bills.filter(b => b.id !== billId);
      saveData(); closeModal(); renderMain();
    }
  });
}

function openPaycheckModal(paycheckId = null) {
  const p = paycheckId ? data.paychecks.find(x => x.id === paycheckId) : null;
  openModal(`
    <button class="modal-close" id="closeModalBtn">✕</button>
    <h3>${p ? "Edit Paycheck" : "New Paycheck"}</h3>
    <div class="field"><label>Name</label><input type="text" id="pName" value="${p ? escapeHTML(p.name) : ""}" placeholder="e.g. My Job, Spouse's Job"></div>
    <div class="row">
      <div class="field"><label>Amount</label><input type="number" step="0.01" id="pAmount" value="${p ? p.amount : ""}"></div>
      <div class="field"><label>Frequency</label>
        <select id="pFrequency">
          <option value="weekly" ${p?.frequency === "weekly" ? "selected" : ""}>Weekly</option>
          <option value="biweekly" ${!p || p.frequency === "biweekly" ? "selected" : ""}>Every 2 weeks</option>
          <option value="monthly" ${p?.frequency === "monthly" ? "selected" : ""}>Monthly</option>
        </select>
      </div>
    </div>
    <div class="field"><label>First pay date</label><input type="date" id="pStart" value="${p ? p.startDate : todayISO()}"></div>
    <div class="form-hint">Saving this also creates a recurring Income entry in your Bills list so it shows on the calendar and reports.</div>
    <div class="modal-actions">
      ${p ? `<button class="btn danger" id="deletePayBtn" style="margin-right:auto;">Delete</button>` : ""}
      <button class="btn soft" id="cancelPayBtn">Cancel</button>
      <button class="btn primary" id="savePayBtn">Save</button>
    </div>
  `);
  document.getElementById("closeModalBtn").addEventListener("click", closeModal);
  document.getElementById("cancelPayBtn").addEventListener("click", closeModal);
  document.getElementById("savePayBtn").addEventListener("click", () => {
    const name = document.getElementById("pName").value.trim();
    const amount = parseFloat(document.getElementById("pAmount").value);
    if (!name || isNaN(amount)) { toast("Please enter a name and amount"); return; }
    const payload = {
      name, amount: Math.abs(amount),
      frequency: document.getElementById("pFrequency").value,
      startDate: document.getElementById("pStart").value
    };
    if (p) {
      Object.assign(p, payload);
      const linkedBill = data.bills.find(b => b.linkedPaycheck === p.id);
      if (linkedBill) Object.assign(linkedBill, { name: payload.name, amount: payload.amount, frequency: payload.frequency, dueDate: payload.startDate });
    } else {
      const newP = { id: uid(), ...payload };
      data.paychecks.push(newP);
      data.bills.push({
        id: uid(), name: payload.name, category: "Income", amount: payload.amount,
        dueDate: payload.startDate, frequency: payload.frequency, endDate: null,
        priority: 2, account: null, notes: "Auto-generated from paycheck setup",
        paidDates: [], linkedPaycheck: newP.id
      });
    }
    saveData(); closeModal(); renderMain(); toast("Saved");
  });
  document.getElementById("deletePayBtn")?.addEventListener("click", () => {
    if (confirm("Delete this paycheck and its linked income entries?")) {
      data.paychecks = data.paychecks.filter(x => x.id !== paycheckId);
      data.bills = data.bills.filter(b => b.linkedPaycheck !== paycheckId);
      saveData(); closeModal(); renderMain();
    }
  });
}

/* ---------------- Paycheck Plan ---------------- */
function assignKey(billId, date) { return `${billId}|${date}`; }
function paycheckOccKey(paycheckId, date) { return `${paycheckId}|${date}`; }
function getAssignment(billId, date) { return data.paycheckAssignments[assignKey(billId, date)] || null; }
function setAssignment(billId, date, pKey) { data.paycheckAssignments[assignKey(billId, date)] = pKey; saveData(); }
function clearAssignment(billId, date) { delete data.paycheckAssignments[assignKey(billId, date)]; saveData(); }

function paycheckOccurrencesInRange(start, end) {
  const out = [];
  for (const p of data.paychecks) {
    const bill = data.bills.find(b => b.linkedPaycheck === p.id);
    if (!bill) continue;
    const dates = occurrencesForBill(bill, start, end);
    for (const d of dates) out.push({ paycheckId: p.id, paycheckName: p.name, date: d, amount: p.amount });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}
function assignablePool(start, end) {
  return allOccurrences(start, end).filter(o => o.bill.type !== "transfer" && !isIncomeCat(o.bill.category));
}
function weekBounds(refDate) {
  const ws = data.settings.weekStart || 0;
  const d = new Date(refDate); d.setHours(0, 0, 0, 0);
  const day = (d.getDay() - ws + 7) % 7;
  const start = new Date(d); start.setDate(d.getDate() - day);
  const end = new Date(start); end.setDate(start.getDate() + 6);
  return { start, end };
}
function nearestPaycheckOcc(refDate) {
  const start = new Date(refDate); start.setDate(start.getDate() - 45);
  const end = new Date(refDate); end.setDate(end.getDate() + 45);
  const occs = paycheckOccurrencesInRange(start, end);
  if (!occs.length) return null;
  const refStr = iso(refDate);
  return occs.reduce((best, o) => {
    if (!best) return o;
    return Math.abs(new Date(o.date) - new Date(refStr)) < Math.abs(new Date(best.date) - new Date(refStr)) ? o : best;
  }, null);
}
// The span of days this paycheck occurrence is meant to cover — from its date
// up to (but not including) the next occurrence of the same paycheck.
function payPeriodEnd(paycheckId, occDate) {
  const paycheck = data.paychecks.find(p => p.id === paycheckId);
  const bill = data.bills.find(b => b.linkedPaycheck === paycheckId);
  if (!paycheck) return null;
  if (bill) {
    const searchStart = new Date(occDate); searchStart.setDate(searchStart.getDate() + 1);
    const searchEnd = new Date(occDate); searchEnd.setDate(searchEnd.getDate() + 45);
    const future = occurrencesForBill(bill, searchStart, searchEnd);
    if (future.length) return future[0];
  }
  const next = addInterval(new Date(occDate), paycheck.frequency === "monthly" ? "monthly" : paycheck.frequency === "weekly" ? "weekly" : "biweekly");
  return next ? iso(next) : null;
}

function paycheckPlanHTML() {
  if (!data.paychecks.length) {
    return `
      <div class="page-header"><div class="page-title"><span class="eyebrow">Plan</span>Paycheck Plan</div></div>
      <div class="panel"><div class="empty-state"><div class="glyph">💰</div>No paychecks set up yet. Add one in Settings to start planning.</div></div>
    `;
  }
  return `
    <div class="page-header">
      <div class="page-title"><span class="eyebrow">Plan</span>Paycheck Plan</div>
    </div>
    <div class="tabs">
      <button class="tab-btn ${planTab === "month" ? "active" : ""}" data-tab="month">This Month's Paychecks</button>
      <button class="tab-btn ${planTab === "week" ? "active" : ""}" data-tab="week">This Week's Paycheck</button>
    </div>
    <div id="planTabBody">${planTab === "month" ? monthPlanHTML() : weekPlanHTML()}</div>
  `;
}

function planCardHTML(occ, pool) {
  const key = paycheckOccKey(occ.paycheckId, occ.date);
  const assigned = pool.filter(o => getAssignment(o.bill.id, o.date) === key);
  const assignedTotal = assigned.reduce((s, o) => s + Number(o.bill.amount), 0);
  const leftover = occ.amount - assignedTotal;
  const unassignedOptions = pool.filter(o => getAssignment(o.bill.id, o.date) !== key);

  const periodEnd = payPeriodEnd(occ.paycheckId, occ.date);
  const suggested = periodEnd
    ? pool.filter(o => !getAssignment(o.bill.id, o.date) && o.date >= occ.date && o.date < periodEnd)
    : [];

  return `
    <div class="panel" style="margin-bottom:16px;">
      <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:4px;">
        <div><strong style="font-size:15px;">${occ.paycheckName}</strong> <span style="color:var(--muted-2);font-size:12px;font-family:var(--font-mono);">${occ.date}</span></div>
        <div class="amount pos" style="font-size:16px;">${fmtMoney(occ.amount)}</div>
      </div>
      ${periodEnd ? `<div class="form-hint" style="margin-top:2px;">Pay period runs through ${iso(new Date(new Date(periodEnd).getTime() - MS_DAY))}</div>` : ""}
      ${assigned.length ? `
        <table style="margin-top:8px;">
          <tbody>
            ${assigned.map(o => `
              <tr>
                <td>${o.bill.name}<div style="font-size:11px;color:var(--muted-2);">${o.date} · <span class="pill ${catClass(o.bill.category)}" style="padding:1px 7px;">${o.bill.category}</span></div></td>
                <td class="amount neg" style="text-align:right;width:100px;">-${fmtMoney(o.bill.amount)}</td>
                <td style="width:30px;"><span class="icon-btn unassign-btn" data-bill="${o.bill.id}" data-date="${o.date}" title="Unassign" style="width:26px;height:26px;">✕</span></td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      ` : `<div class="form-hint" style="margin-top:8px;">No bills assigned to this paycheck yet.</div>`}
      <div style="display:flex;justify-content:space-between;align-items:center;margin-top:12px;padding-top:10px;border-top:1px solid var(--border);">
        <span class="stat-label" style="margin:0;">Left over</span>
        <span class="amount ${leftover >= 0 ? "pos" : "neg"}" style="font-size:15px;">${fmtMoney(leftover)}</span>
      </div>
      ${suggested.length ? `
        <div style="margin-top:14px;padding-top:12px;border-top:1px dashed var(--border);">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <span class="stat-label" style="margin:0;">Due this pay period · not yet assigned</span>
            <button class="btn small soft assign-all-btn" data-key="${key}">+ Add all ${suggested.length}</button>
          </div>
          ${suggested.map(o => `
            <div style="display:flex;justify-content:space-between;align-items:center;padding:5px 0;font-size:13px;">
              <span>${o.bill.name} <span style="color:var(--muted-2);font-size:11px;">${o.date}</span></span>
              <span style="display:flex;align-items:center;gap:10px;">
                <span class="amount neg">-${fmtMoney(o.bill.amount)}</span>
                <button class="btn small soft assign-one-btn" data-bill="${o.bill.id}" data-date="${o.date}" data-key="${key}">+ Add</button>
              </span>
            </div>
          `).join("")}
        </div>
      ` : ""}
      ${unassignedOptions.length ? `
        <div class="row" style="margin-top:12px;">
          <select class="assign-select" data-key="${key}">
            <option value="">Assign a different bill to this paycheck…</option>
            ${unassignedOptions.map(o => `<option value="${assignKey(o.bill.id, o.date)}">${o.bill.name} — ${fmtMoney(o.bill.amount)} (${o.date})${getAssignment(o.bill.id, o.date) ? " · currently assigned elsewhere" : ""}</option>`).join("")}
          </select>
        </div>
      ` : ""}
    </div>
  `;
}

function monthPlanHTML() {
  const monthStart = new Date(planYear, planMonth, 1);
  const monthEnd = new Date(planYear, planMonth + 1, 0);
  const occs = paycheckOccurrencesInRange(monthStart, monthEnd);
  const pool = assignablePool(monthStart, monthEnd);
  const monthName = monthStart.toLocaleString("default", { month: "long" });
  const unassigned = pool.filter(o => !getAssignment(o.bill.id, o.date));
  const totalIncome = occs.reduce((s, o) => s + o.amount, 0);

  return `
    <div class="cal-head">
      <div class="cal-title">${monthName} ${planYear}</div>
      <div class="cal-nav">
        <button class="icon-btn" id="planPrev">‹</button>
        <button class="btn small" id="planTodayBtn">Today</button>
        <button class="icon-btn" id="planNext">›</button>
      </div>
    </div>
    ${!occs.length ? `<div class="panel"><div class="empty-state"><div class="glyph">📆</div>No paychecks land in ${monthName}.</div></div>` : `
      <div class="stat-card" style="margin-bottom:16px;display:inline-block;">
        <div class="stat-label">Total income this month</div>
        <div class="stat-value pos">${fmtMoney(totalIncome)}</div>
      </div>
      ${occs.map(o => planCardHTML(o, pool)).join("")}
    `}
    <div class="panel">
      <div class="section-title">Unassigned this month</div>
      ${unassigned.length ? `
        <table><tbody>
          ${unassigned.map(o => `
            <tr>
              <td>${o.bill.name}<div style="font-size:11px;color:var(--muted-2);">${o.date}</div></td>
              <td><span class="pill ${catClass(o.bill.category)}">${o.bill.category}</span></td>
              <td class="amount neg" style="text-align:right;">-${fmtMoney(o.bill.amount)}</td>
            </tr>
          `).join("")}
        </tbody></table>
      ` : `<div class="form-hint">Everything this month is assigned to a paycheck. Nice.</div>`}
    </div>
  `;
}

function weekPlanHTML() {
  const { start, end } = weekBounds(new Date());
  const occs = paycheckOccurrencesInRange(start, end);
  const pool = assignablePool(start, end);
  const rangeLabel = `${iso(start)} – ${iso(end)}`;

  if (!occs.length) {
    const nearest = nearestPaycheckOcc(new Date());
    return `
      <div class="panel"><div class="empty-state">
        <div class="glyph">📭</div>No paycheck lands this week (${rangeLabel}).
        ${nearest ? `<div style="margin-top:8px;">Nearest paycheck: <strong>${nearest.paycheckName}</strong> on ${nearest.date} for ${fmtMoney(nearest.amount)}.</div>` : ""}
      </div></div>
    `;
  }
  const totalIncome = occs.reduce((s, o) => s + o.amount, 0);
  return `
    <div class="cal-head"><div class="cal-title">Week of ${rangeLabel}</div></div>
    <div class="stat-card" style="margin-bottom:16px;display:inline-block;">
      <div class="stat-label">Income this week</div>
      <div class="stat-value pos">${fmtMoney(totalIncome)}</div>
    </div>
    ${occs.map(o => planCardHTML(o, pool)).join("")}
  `;
}

function afterPaycheckPlan() {
  document.querySelectorAll(".tab-btn").forEach(btn => {
    btn.addEventListener("click", () => { planTab = btn.dataset.tab; renderMain(); });
  });
  document.getElementById("planPrev")?.addEventListener("click", () => { planMonth--; if (planMonth < 0) { planMonth = 11; planYear--; } renderMain(); });
  document.getElementById("planNext")?.addEventListener("click", () => { planMonth++; if (planMonth > 11) { planMonth = 0; planYear++; } renderMain(); });
  document.getElementById("planTodayBtn")?.addEventListener("click", () => { planMonth = new Date().getMonth(); planYear = new Date().getFullYear(); renderMain(); });
  document.querySelectorAll(".assign-select").forEach(sel => {
    sel.addEventListener("change", (e) => {
      const val = e.target.value;
      if (!val) return;
      const [billId, date] = val.split("|");
      setAssignment(billId, date, e.target.dataset.key);
      renderMain();
    });
  });
  document.querySelectorAll(".unassign-btn").forEach(el => {
    el.addEventListener("click", () => {
      clearAssignment(el.dataset.bill, el.dataset.date);
      renderMain();
    });
  });
  document.querySelectorAll(".assign-one-btn").forEach(el => {
    el.addEventListener("click", () => {
      setAssignment(el.dataset.bill, el.dataset.date, el.dataset.key);
      renderMain();
    });
  });
  document.querySelectorAll(".assign-all-btn").forEach(el => {
    el.addEventListener("click", () => {
      const key = el.dataset.key;
      document.querySelectorAll(`.assign-one-btn[data-key="${key}"]`).forEach(btn => {
        setAssignment(btn.dataset.bill, btn.dataset.date, key);
      });
      renderMain();
    });
  });
}

/* ---------------- Local Login Lock ----------------
   This is a screen lock for casual privacy on a shared computer —
   it gates the UI with a username/password stored (hashed) in this
   browser's localStorage. It is NOT encryption: the budget data
   itself is still stored in plain text in this browser and anyone
   with developer-tools access to this device/file can view it.
------------------------------------------------------ */
function bufToHex(buf) { return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join(""); }
function randomSalt() {
  if (window.crypto && window.crypto.getRandomValues) {
    const arr = new Uint8Array(16); window.crypto.getRandomValues(arr);
    return bufToHex(arr.buffer);
  }
  return Math.random().toString(16).slice(2) + Date.now().toString(16);
}
async function hashPass(password, saltHex) {
  const payload = saltHex + ":" + password;
  if (window.crypto && window.crypto.subtle) {
    try {
      const enc = new TextEncoder().encode(payload);
      const digest = await window.crypto.subtle.digest("SHA-256", enc);
      return "sha256$" + bufToHex(digest);
    } catch (e) { /* fall through to fallback */ }
  }
  let hash = 5381;
  for (let i = 0; i < payload.length; i++) hash = ((hash * 33) ^ payload.charCodeAt(i)) >>> 0;
  return "fallback$" + hash.toString(16);
}
function loadAuth() {
  try { return JSON.parse(localStorage.getItem(AUTH_KEY)); } catch (e) { return null; }
}
function saveAuth(auth) { localStorage.setItem(AUTH_KEY, JSON.stringify(auth)); }

function showLockScreen(mode) {
  document.getElementById("app").style.display = "none";
  const ls = document.getElementById("lockScreen");
  ls.style.display = "flex";
  ls.innerHTML = mode === "setup" ? setupFormHTML() : signinFormHTML(loadAuth());
  wireLockScreen(mode);
}
function hideLockScreen() {
  document.getElementById("lockScreen").style.display = "none";
  document.getElementById("app").style.display = "flex";
}
function setupFormHTML() {
  return `
    <div class="lock-card">
      <div class="lock-brand"><span class="rivet" style="width:9px;height:9px;border-radius:50%;background:var(--accent-2);display:inline-block;"></span>THE LEDGER</div>
      <div class="lock-sub">Set up your login</div>
      <form id="lockForm">
        <div class="field"><label>Username</label><input type="text" id="setupUser" autocomplete="username" placeholder="e.g. your first name"></div>
        <div class="field"><label>Password</label><input type="password" id="setupPass" autocomplete="new-password" placeholder="At least 4 characters"></div>
        <div class="field"><label>Confirm password</label><input type="password" id="setupPass2" autocomplete="new-password"></div>
        <div class="lock-error" id="lockError"></div>
        <button type="submit" class="btn primary" style="width:100%;justify-content:center;">Create Login</button>
      </form>
      <div class="lock-note">This locks the app on this device with a username and password stored locally in your browser. It's a privacy screen for a shared computer, not encryption — your data itself stays in plain local storage.</div>
    </div>
  `;
}
function signinFormHTML(auth) {
  return `
    <div class="lock-card">
      <div class="lock-brand"><span class="rivet" style="width:9px;height:9px;border-radius:50%;background:var(--accent-2);display:inline-block;"></span>THE LEDGER</div>
      <div class="lock-sub">Welcome back${auth?.username ? ", " + escapeHTML(auth.username) : ""}</div>
      <form id="lockForm">
        <div class="field"><label>Username</label><input type="text" id="signinUser" autocomplete="username" value="${auth?.username ? escapeHTML(auth.username) : ""}"></div>
        <div class="field"><label>Password</label><input type="password" id="signinPass" autocomplete="current-password"></div>
        <div class="lock-error" id="lockError"></div>
        <button type="submit" class="btn primary" style="width:100%;justify-content:center;">Unlock</button>
      </form>
      <div class="lock-foot">Forgot your password? <a id="resetLoginLink">Reset login</a></div>
    </div>
  `;
}
function wireLockScreen(mode) {
  document.getElementById("lockForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const errEl = document.getElementById("lockError");
    errEl.textContent = "";
    if (mode === "setup") {
      const username = document.getElementById("setupUser").value.trim();
      const pw = document.getElementById("setupPass").value;
      const pw2 = document.getElementById("setupPass2").value;
      if (!username || !pw) { errEl.textContent = "Enter a username and password."; return; }
      if (pw.length < 4) { errEl.textContent = "Password should be at least 4 characters."; return; }
      if (pw !== pw2) { errEl.textContent = "Passwords don't match."; return; }
      const salt = randomSalt();
      const hash = await hashPass(pw, salt);
      saveAuth({ username, hash, salt });
      hideLockScreen();
      renderNav(); renderMain(); updateSignedInAs();
      toast("Login created");
    } else {
      const username = document.getElementById("signinUser").value.trim();
      const pw = document.getElementById("signinPass").value;
      const auth = loadAuth();
      if (!auth) { showLockScreen("setup"); return; }
      const hash = await hashPass(pw, auth.salt);
      if (username === auth.username && hash === auth.hash) {
        hideLockScreen();
        renderNav(); renderMain(); updateSignedInAs();
      } else {
        errEl.textContent = "Incorrect username or password.";
      }
    }
  });
  document.getElementById("resetLoginLink")?.addEventListener("click", (e) => {
    e.preventDefault();
    if (confirm("This clears your saved username and password so you can set a new login. Your budget data is not affected. Continue?")) {
      localStorage.removeItem(AUTH_KEY);
      showLockScreen("setup");
    }
  });
}
function updateSignedInAs() {
  const auth = loadAuth();
  const el = document.getElementById("signedInAs");
  if (el) el.textContent = auth?.username ? `Signed in as ${auth.username}` : "";
}
function lockNow() {
  showLockScreen("signin");
}

/* ---------------- Init ---------------- */
(function initApp() {
  const auth = loadAuth();
  if (!auth) {
    showLockScreen("setup");
  } else {
    showLockScreen("signin");
  }
  document.getElementById("lockBtn").addEventListener("click", lockNow);
})();
