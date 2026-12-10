// Mock accounting data for a fictional NZ SME. It stands in for a Xero connection.
// Deterministic: no randomness, so every visitor sees the same numbers.

export const COMPANY = {
  name: "Kauri Ridge Construction Ltd",
  industry: "Construction (commercial fit-out & residential)",
  location: "Auckland, NZ",
  staff: 28,
  currency: "NZD",
  financialYearEnd: "31 March",
  asAt: "30 Nov 2026",
};

export type MonthRow = {
  key: string; // 2026-11
  label: string; // Nov 26
  calMonth: number; // 1-12
  revenue: number;
  cogs: number; // subcontractors + materials
  grossProfit: number;
  wages: number;
  overheads: number;
  overheadBreakdown: Record<string, number>;
  depreciation: number;
  netProfit: number;
  cashIn: number;
  cashOut: number;
  closingCash: number;
};

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// Construction seasonality: holiday shutdown in Jan, winter dip in Jun-Aug, busy in spring.
export const SEASONALITY: Record<number, number> = {
  1: 0.7, 2: 0.95, 3: 1.05, 4: 1.02, 5: 1.0, 6: 0.88, 7: 0.84, 8: 0.9, 9: 1.05, 10: 1.1, 11: 1.12, 12: 0.95,
};

export const START = { year: 2024, month: 12 }; // first month of history
export const HISTORY_MONTHS = 24; // Dec 2024 to Nov 2026
export const OPENING_CASH = 365_000;
export const LOAN_REPAYMENT = 6_500; // equipment loan, monthly
export const OWNER_DRAWINGS = 10_500; // shareholder drawings, monthly
export const TAX_MONTHS = [3, 8, 11]; // NZ provisional tax instalments (approx.)
export const PROVISIONAL_TAX = 38_000;
// Overdue amount sitting with Coastline Property Group (a slow payer), held back from collections over the last 4 months.
export const COASTLINE_OVERDUE = 186_400;

export function monthMeta(offset: number) {
  const idx = START.month - 1 + offset;
  const year = START.year + Math.floor(idx / 12);
  const calMonth = (idx % 12) + 1;
  return {
    key: `${year}-${String(calMonth).padStart(2, "0")}`,
    label: `${MONTH_NAMES[calMonth - 1]} ${String(year).slice(2)}`,
    calMonth,
    year,
  };
}

const r = (n: number) => Math.round(n);
// Small deterministic wobble so the charts don't look synthetic.
const wobble = (i: number) => 1 + 0.035 * Math.sin(i * 1.7) + 0.02 * Math.cos(i * 0.9);

function buildHistory(): MonthRow[] {
  const rows: MonthRow[] = [];
  const revenues: number[] = [];
  const cogsArr: number[] = [];
  let cash = OPENING_CASH;

  for (let i = 0; i < HISTORY_MONTHS; i++) {
    const m = monthMeta(i);
    const growth = Math.pow(1.08, i / 12);
    const revenue = r(525_000 * growth * SEASONALITY[m.calMonth] * wobble(i));
    // Margin story: stable around 38% gross margin, then subcontractor and material inflation in the last 3 months.
    const cogsRatio = i < 21 ? 0.62 + 0.006 * Math.sin(i) : [0.655, 0.672, 0.684][i - 21];
    const cogs = r(revenue * cogsRatio);
    const wages = r(i < 12 ? 121_000 : 127_500);
    const overheadBreakdown = {
      Rent: 14_200,
      "Vehicles & fuel": r(8_900 * Math.pow(1.13, i / 12)),
      Insurance: r(i < 12 ? 3_900 : 4_600),
      "Software & IT": r(i < 14 ? 2_600 : 3_700),
      "Plant hire": r(6_200 * Math.pow(1.1, i / 12)),
      "Admin & other": r(7_400 * Math.pow(1.09, i / 12)),
    };
    const overheads = Object.values(overheadBreakdown).reduce((a, b) => a + b, 0);
    const depreciation = 4_300;
    const grossProfit = revenue - cogs;
    const netProfit = grossProfit - wages - overheads - depreciation;

    revenues.push(revenue);
    cogsArr.push(cogs);
    const rv = (k: number) => revenues[Math.max(0, k)];
    const cg = (k: number) => cogsArr[Math.max(0, k)];
    // Collections: 30% same month, 55% next, 15% the month after. Coastline's overdue amount is held back over the last 4 months.
    let cashIn = 0.3 * rv(i) + 0.55 * rv(i - 1) + 0.15 * rv(i - 2);
    if (i >= HISTORY_MONTHS - 4) cashIn -= COASTLINE_OVERDUE / 4;
    const tax = TAX_MONTHS.includes(m.calMonth) ? PROVISIONAL_TAX : 0;
    const cashOut = 0.5 * cg(i) + 0.5 * cg(i - 1) + wages + overheads + LOAN_REPAYMENT + OWNER_DRAWINGS + tax;
    cash += cashIn - cashOut;

    rows.push({
      ...m,
      revenue,
      cogs,
      grossProfit,
      wages,
      overheads,
      overheadBreakdown,
      depreciation,
      netProfit,
      cashIn: r(cashIn),
      cashOut: r(cashOut),
      closingCash: r(cash),
    });
  }
  return rows;
}

export const HISTORY: MonthRow[] = buildHistory();

export type Customer = { name: string; sector: string; shareTTM: number; avgDaysToPay: number; terms: number };

export const CUSTOMERS: Customer[] = [
  { name: "Harbourview Developments", sector: "Commercial developer", shareTTM: 0.35, avgDaysToPay: 34, terms: 30 },
  { name: "Coastline Property Group", sector: "Property management", shareTTM: 0.14, avgDaysToPay: 98, terms: 30 },
  { name: "Auckland Council", sector: "Local government", shareTTM: 0.12, avgDaysToPay: 28, terms: 20 },
  { name: "Te Atatū Schools Trust", sector: "Education", shareTTM: 0.09, avgDaysToPay: 31, terms: 30 },
  { name: "Ponsonby Homes", sector: "Residential builder", shareTTM: 0.08, avgDaysToPay: 41, terms: 30 },
  { name: "North Shore Medical Centre", sector: "Healthcare", shareTTM: 0.07, avgDaysToPay: 26, terms: 20 },
  { name: "Other (14 customers)", sector: "Various", shareTTM: 0.15, avgDaysToPay: 38, terms: 30 },
];

export type Invoice = { number: string; customer: string; issued: string; due: string; amount: number };

// Open receivables as at 30 Nov 2026
export const OPEN_INVOICES: Invoice[] = [
  { number: "INV-2291", customer: "Coastline Property Group", issued: "2026-07-18", due: "2026-08-17", amount: 52_300 },
  { number: "INV-2334", customer: "Coastline Property Group", issued: "2026-08-22", due: "2026-09-21", amount: 72_600 },
  { number: "INV-2389", customer: "Coastline Property Group", issued: "2026-09-26", due: "2026-10-26", amount: 61_500 },
  { number: "INV-2402", customer: "Ponsonby Homes", issued: "2026-10-03", due: "2026-11-02", amount: 28_900 },
  { number: "INV-2417", customer: "Harbourview Developments", issued: "2026-10-24", due: "2026-11-23", amount: 96_400 },
  { number: "INV-2431", customer: "Coastline Property Group", issued: "2026-10-30", due: "2026-11-29", amount: 44_800 },
  { number: "INV-2440", customer: "Auckland Council", issued: "2026-11-06", due: "2026-11-20", amount: 18_200 },
  { number: "INV-2448", customer: "Harbourview Developments", issued: "2026-11-14", due: "2026-12-14", amount: 131_700 },
  { number: "INV-2452", customer: "Te Atatū Schools Trust", issued: "2026-11-18", due: "2026-12-18", amount: 47_600 },
  { number: "INV-2457", customer: "North Shore Medical Centre", issued: "2026-11-21", due: "2026-12-11", amount: 39_300 },
  { number: "INV-2460", customer: "Harbourview Developments", issued: "2026-11-27", due: "2026-12-27", amount: 118_900 },
  { number: "INV-2463", customer: "Auckland Council", issued: "2026-11-28", due: "2026-12-20", amount: 54_100 },
  { number: "INV-2465", customer: "Other (14 customers)", issued: "2026-11-29", due: "2026-12-29", amount: 71_200 },
];

export type Bill = { supplier: string; due: string; amount: number; category: string };

export const OPEN_BILLS: Bill[] = [
  { supplier: "PlaceMakers", due: "2026-12-20", amount: 84_300, category: "Materials" },
  { supplier: "Carters Building Supplies", due: "2026-12-20", amount: 61_700, category: "Materials" },
  { supplier: "Apex Electrical Subcontracting", due: "2026-12-15", amount: 72_400, category: "Subcontractors" },
  { supplier: "Southern Plumbing & Gas", due: "2026-12-15", amount: 48_900, category: "Subcontractors" },
  { supplier: "Hirepool", due: "2026-12-20", amount: 9_800, category: "Plant hire" },
  { supplier: "IRD: GST (Nov period)", due: "2027-01-15", amount: 41_600, category: "Tax" },
];

export const AS_AT = new Date("2026-11-30T00:00:00Z");
