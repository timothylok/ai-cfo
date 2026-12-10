// The pure calculation layer. Every number the UI or the AI shows comes from here.
import {
  AS_AT, COASTLINE_OVERDUE, COMPANY, CUSTOMERS, HISTORY, LOAN_REPAYMENT, OWNER_DRAWINGS, OPEN_BILLS, OPEN_INVOICES,
  PROVISIONAL_TAX, SEASONALITY, TAX_MONTHS, monthMeta, HISTORY_MONTHS,
} from "./data";

const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
const avg = (a: number[]) => (a.length ? sum(a) / a.length : 0);
const round = (n: number, d = 0) => Math.round(n * 10 ** d) / 10 ** d;

export const nzd = (n: number) =>
  (n < 0 ? "-" : "") + "$" + Math.abs(Math.round(n)).toLocaleString("en-NZ");
export const nzdK = (n: number) =>
  Math.abs(n) >= 1_000_000 ? `${n < 0 ? "-" : ""}$${(Math.abs(n) / 1e6).toFixed(2)}M` : `${n < 0 ? "-" : ""}$${Math.round(Math.abs(n) / 1000)}k`;
export const pct = (n: number, d = 1) => `${(n * 100).toFixed(d)}%`;

// KPIs
export function getKpis() {
  const h = HISTORY;
  const last = h[h.length - 1];
  const prev = h[h.length - 2];
  const yearAgo = h[h.length - 13];
  const ttm = h.slice(-12);
  const ttmRevenue = sum(ttm.map((m) => m.revenue));
  const ttmNet = sum(ttm.map((m) => m.netProfit));
  const gm = (rows: typeof h) => sum(rows.map((m) => m.grossProfit)) / sum(rows.map((m) => m.revenue));
  const gm3 = gm(h.slice(-3));
  const gmPrior6 = gm(h.slice(-9, -3));
  const ar = sum(OPEN_INVOICES.map((i) => i.amount));
  const ap = sum(OPEN_BILLS.map((b) => b.amount));
  const fixedMonthly = last.wages + last.overheads + LOAN_REPAYMENT + OWNER_DRAWINGS;
  return {
    asAt: COMPANY.asAt,
    latestMonth: last.label,
    revenueMonth: last.revenue,
    revenueMoM: last.revenue / prev.revenue - 1,
    revenueYoY: last.revenue / yearAgo.revenue - 1,
    revenueTTM: ttmRevenue,
    grossMarginMonth: last.grossProfit / last.revenue,
    grossMargin3m: gm3,
    grossMarginPrior6m: gmPrior6,
    netProfitMonth: last.netProfit,
    netProfitTTM: ttmNet,
    netMarginTTM: ttmNet / ttmRevenue,
    cash: last.closingCash,
    receivables: ar,
    payables: ap,
    debtorDays: round(ar / (ttmRevenue / 365)),
    fixedCostsMonthly: fixedMonthly,
    cashCoverMonths: round(last.closingCash / fixedMonthly, 1),
  };
}

// Receivables
export function getAgedReceivables() {
  const buckets = { current: 0, "1-30": 0, "31-60": 0, "61-90": 0, "90+": 0 } as Record<string, number>;
  const invoices = OPEN_INVOICES.map((inv) => {
    const daysOverdue = Math.max(0, Math.round((AS_AT.getTime() - new Date(inv.due).getTime()) / 86_400_000));
    const bucket = daysOverdue === 0 ? "current" : daysOverdue <= 30 ? "1-30" : daysOverdue <= 60 ? "31-60" : daysOverdue <= 90 ? "61-90" : "90+";
    buckets[bucket] += inv.amount;
    return { ...inv, daysOverdue, bucket };
  });
  const byCustomer: Record<string, { total: number; overdue: number }> = {};
  for (const i of invoices) {
    byCustomer[i.customer] ??= { total: 0, overdue: 0 };
    byCustomer[i.customer].total += i.amount;
    if (i.daysOverdue > 0) byCustomer[i.customer].overdue += i.amount;
  }
  return {
    total: sum(invoices.map((i) => i.amount)),
    overdue: sum(invoices.filter((i) => i.daysOverdue > 0).map((i) => i.amount)),
    buckets,
    byCustomer: Object.entries(byCustomer).map(([customer, v]) => ({ customer, ...v })).sort((a, b) => b.overdue - a.overdue),
    invoices: invoices.sort((a, b) => b.daysOverdue - a.daysOverdue),
  };
}

export function getCustomers() {
  const ttmRevenue = getKpis().revenueTTM;
  return CUSTOMERS.map((c) => ({ ...c, revenueTTM: Math.round(c.shareTTM * ttmRevenue) }));
}

// P&L
export function getPnl(months = 12) {
  return HISTORY.slice(-months).map((m) => ({
    month: m.label,
    revenue: m.revenue,
    cogs: m.cogs,
    grossProfit: m.grossProfit,
    grossMargin: round(m.grossProfit / m.revenue, 3),
    wages: m.wages,
    overheads: m.overheads,
    netProfit: m.netProfit,
    closingCash: m.closingCash,
  }));
}

export function getExpenseTrends() {
  const last3 = HISTORY.slice(-3);
  const yearAgo3 = HISTORY.slice(-15, -12);
  const cats = Object.keys(last3[0].overheadBreakdown);
  const lines = cats.map((c) => {
    const now = avg(last3.map((m) => m.overheadBreakdown[c]));
    const then = avg(yearAgo3.map((m) => m.overheadBreakdown[c]));
    return { category: c, monthlyNow: Math.round(now), monthlyYearAgo: Math.round(then), change: round(now / then - 1, 3) };
  });
  const cogsNow = sum(last3.map((m) => m.cogs)) / sum(last3.map((m) => m.revenue));
  const cogsThen = sum(yearAgo3.map((m) => m.cogs)) / sum(yearAgo3.map((m) => m.revenue));
  lines.unshift({ category: "Subcontractors & materials (% of revenue)", monthlyNow: round(cogsNow, 3), monthlyYearAgo: round(cogsThen, 3), change: round(cogsNow - cogsThen, 3) });
  const wagesNow = HISTORY[HISTORY.length - 1].wages;
  const wagesThen = HISTORY[HISTORY.length - 13].wages;
  lines.push({ category: "Wages", monthlyNow: wagesNow, monthlyYearAgo: wagesThen, change: round(wagesNow / wagesThen - 1, 3) });
  return lines;
}

// Forecast and scenarios
export type Scenario = {
  salesChangePct: number; // -30..+30
  costInflationPct: number; // 0..20, applied to COGS and overheads
  newHires: number; // 0..5
  hireSalary: number; // annual, per hire
  equipmentPurchase: number; // one-off capex
  equipmentMonth: number; // 1..6
  collectOverdue: boolean; // recover Coastline's overdue amount in month 2
};

export const BASE_SCENARIO: Scenario = {
  salesChangePct: 0, costInflationPct: 0, newHires: 0, hireSalary: 120_000, equipmentPurchase: 0, equipmentMonth: 3, collectOverdue: false,
};

export type ForecastRow = {
  month: string; revenue: number; grossProfit: number; netProfit: number; cashIn: number; cashOut: number; closingCash: number;
};

export function forecast(s: Partial<Scenario> = {}, months = 6) {
  const sc = { ...BASE_SCENARIO, ...s };
  const h = HISTORY;
  const last12 = h.slice(-12);
  // Deseasonalised run-rate with about 8% annual growth
  const runRate = avg(last12.map((m) => m.revenue / SEASONALITY[m.calMonth])) * Math.pow(1.08, 6 / 12);
  const last3 = h.slice(-3);
  const cogsRatio = sum(last3.map((m) => m.cogs)) / sum(last3.map((m) => m.revenue));
  const last = h[h.length - 1];
  const inflation = 1 + sc.costInflationPct / 100;
  const hireCost = (sc.newHires * sc.hireSalary * 1.1) / 12; // about 10% on-costs (KiwiSaver, ACC, leave)

  const revenues = h.map((m) => m.revenue);
  const cogsArr = h.map((m) => m.cogs);
  let cash = last.closingCash;
  const rows: ForecastRow[] = [];

  for (let k = 1; k <= months; k++) {
    const meta = monthMeta(HISTORY_MONTHS - 1 + k);
    const revenue = Math.round(runRate * SEASONALITY[meta.calMonth] * Math.pow(1.08, k / 12) * (1 + sc.salesChangePct / 100));
    const cogs = Math.round(revenue * cogsRatio * inflation);
    const wages = Math.round(last.wages + hireCost);
    const overheads = Math.round(last.overheads * inflation);
    const netProfit = revenue - cogs - wages - overheads - last.depreciation;
    revenues.push(revenue);
    cogsArr.push(cogs);
    const n = revenues.length - 1;
    let cashIn = 0.3 * revenues[n] + 0.55 * revenues[n - 1] + 0.15 * revenues[n - 2];
    if (sc.collectOverdue && k === 2) cashIn += COASTLINE_OVERDUE;
    const tax = TAX_MONTHS.includes(meta.calMonth) ? PROVISIONAL_TAX : 0;
    const capex = k === sc.equipmentMonth ? sc.equipmentPurchase : 0;
    const cashOut = 0.5 * cogsArr[n] + 0.5 * cogsArr[n - 1] + wages + overheads + LOAN_REPAYMENT + OWNER_DRAWINGS + tax + capex;
    cash += cashIn - cashOut;
    rows.push({
      month: meta.label, revenue, grossProfit: revenue - cogs, netProfit,
      cashIn: Math.round(cashIn), cashOut: Math.round(cashOut), closingCash: Math.round(cash),
    });
  }
  const min = rows.reduce((a, b) => (b.closingCash < a.closingCash ? b : a));
  const fixed = last.wages + hireCost + last.overheads * inflation + LOAN_REPAYMENT + OWNER_DRAWINGS;
  const bufferTarget = Math.round(fixed); // keep at least 1 month of fixed costs in the bank
  return {
    scenario: sc,
    assumptions: {
      grossMarginAssumed: round(1 - cogsRatio * inflation, 3),
      monthlyHireCost: Math.round(hireCost),
      safetyBuffer: bufferTarget,
    },
    rows,
    openingCash: last.closingCash,
    endingCash: rows[rows.length - 1].closingCash,
    lowestCash: min.closingCash,
    lowestCashMonth: min.month,
    totalNetProfit: sum(rows.map((r) => r.netProfit)),
    breachesBuffer: min.closingCash < bufferTarget,
    goesNegative: min.closingCash < 0,
  };
}

// Hiring affordability: the "Can I afford X?" question
export function hireAffordability(salary = 120_000, count = 1) {
  const base = forecast({});
  const withHire = forecast({ newHires: count, hireSalary: salary });
  const withHireAndCollect = forecast({ newHires: count, hireSalary: salary, collectOverdue: true });
  return {
    salary, count,
    monthlyCost: withHire.assumptions.monthlyHireCost,
    base: { lowestCash: base.lowestCash, lowestCashMonth: base.lowestCashMonth, endingCash: base.endingCash },
    withHire: { lowestCash: withHire.lowestCash, lowestCashMonth: withHire.lowestCashMonth, endingCash: withHire.endingCash, breachesBuffer: withHire.breachesBuffer },
    withHireAndCollectOverdue: { lowestCash: withHireAndCollect.lowestCash, endingCash: withHireAndCollect.endingCash, breachesBuffer: withHireAndCollect.breachesBuffer },
    safetyBuffer: withHire.assumptions.safetyBuffer,
    verdict: !withHire.breachesBuffer ? "affordable" : !withHireAndCollect.breachesBuffer ? "affordable-if-debtors-collected" : "not-yet",
  };
}

// Health alerts
export type Alert = { id: string; severity: "high" | "medium" | "low"; category: string; title: string; detail: string; action: string };

export function getAlerts(): Alert[] {
  const k = getKpis();
  const ar = getAgedReceivables();
  const f = forecast({});
  const alerts: Alert[] = [];

  const marginDrop = k.grossMarginPrior6m - k.grossMargin3m;
  if (marginDrop > 0.02) {
    alerts.push({
      id: "margin", severity: marginDrop > 0.04 ? "high" : "medium", category: "Margin deterioration",
      title: `Gross margin down ${(marginDrop * 100).toFixed(1)} pts`,
      detail: `Gross margin averaged ${pct(k.grossMargin3m)} over the last 3 months vs ${pct(k.grossMarginPrior6m)} in the prior 6. ${k.latestMonth} was ${pct(k.grossMarginMonth)}. Subcontractor and material costs are rising faster than pricing. Each point of margin is worth about ${nzdK(k.revenueTTM * 0.01)} a year.`,
      action: "Review quoting rates on new jobs and add cost-escalation clauses; renegotiate with your top 2 subcontractors.",
    });
  }

  const top = [...CUSTOMERS].sort((a, b) => b.shareTTM - a.shareTTM)[0];
  if (top.shareTTM > 0.25) {
    alerts.push({
      id: "concentration", severity: "medium", category: "Customer concentration",
      title: `${top.name} = ${pct(top.shareTTM, 0)} of revenue`,
      detail: `One customer makes up ${pct(top.shareTTM, 0)} of trailing-12-month revenue (${nzdK(top.shareTTM * k.revenueTTM)}). Losing or delaying them would remove about ${nzdK((top.shareTTM * k.revenueTTM) / 12)} a month.`,
      action: "Target no single client above 25%: build the pipeline with council and education work.",
    });
  }

  const late = ar.byCustomer.filter((c) => c.overdue > 50_000 && ar.invoices.some((i) => i.customer === c.customer && i.daysOverdue > 30));
  for (const c of late) {
    const oldest = ar.invoices.find((i) => i.customer === c.customer)!;
    alerts.push({
      id: `debtor-${c.customer}`, severity: oldest.daysOverdue > 60 ? "high" : "medium", category: "Late-paying debtor",
      title: `${c.customer}: ${nzdK(c.overdue)} overdue`,
      detail: `Oldest invoice ${oldest.number} is ${oldest.daysOverdue} days overdue. Overdue debtors total ${nzdK(ar.overdue)} of ${nzdK(ar.total)} receivables (debtor days: ${k.debtorDays}).`,
      action: "Escalate collection now: a statement plus a phone call this week, and consider pausing work until it is brought current.",
    });
  }

  if (f.lowestCash < f.assumptions.safetyBuffer * 1.25) {
    alerts.push({
      id: "cash", severity: f.goesNegative ? "high" : "medium", category: "Cashflow risk",
      title: `Cash headroom tight: ${nzdK(f.lowestCash)} by ${f.lowestCashMonth}`,
      detail: `The 6-month forecast shows cash falling to ${nzdK(f.lowestCash)} in ${f.lowestCashMonth}${f.breachesBuffer ? ", below" : ", close to"} your 1-month fixed-cost buffer (${nzdK(f.assumptions.safetyBuffer)}). The drivers are the January shutdown, provisional tax, the lower gross margin and ${nzdK(COASTLINE_OVERDUE)} stuck with Coastline. Any new commitment (such as a hire) will breach the buffer unless debtors are collected.`,
      action: "Collect overdue debtors before Christmas and check that the bank overdraft facility is in place for Jan-Feb.",
    });
  }

  const exp = getExpenseTrends().filter((e) => e.category !== "Subcontractors & materials (% of revenue)" && e.change > 0.1);
  if (exp.length) {
    alerts.push({
      id: "expenses", severity: "low", category: "Rising expenses",
      title: `${exp.length} overhead lines up more than 10% YoY`,
      detail: exp.map((e) => `${e.category} +${pct(e.change, 0)} (${nzd(e.monthlyNow)}/mo)`).join(" · "),
      action: "Review vehicle and software subscriptions at the next quarterly cost review.",
    });
  }

  const order = { high: 0, medium: 1, low: 2 };
  return alerts.sort((a, b) => order[a.severity] - order[b.severity]);
}

// A compact snapshot for the LLM and the board pack
export function getSnapshot() {
  return {
    company: COMPANY,
    kpis: getKpis(),
    alerts: getAlerts().map(({ severity, title, detail }) => ({ severity, title, detail })),
    forecast: (({ rows, lowestCash, lowestCashMonth, endingCash, assumptions }) => ({ rows, lowestCash, lowestCashMonth, endingCash, assumptions }))(forecast({})),
    receivables: (({ total, overdue, buckets, byCustomer }) => ({ total, overdue, buckets, byCustomer }))(getAgedReceivables()),
    customers: getCustomers(),
    pnlLast6: getPnl(6),
    expenseTrends: getExpenseTrends(),
  };
}
