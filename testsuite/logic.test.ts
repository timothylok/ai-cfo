// Unit tests for the calculation layer and rule-based answers. No server needed.
// Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { HISTORY } from "../src/lib/data";
import { forecast, getAgedReceivables, getAlerts, getKpis, hireAffordability } from "../src/lib/finance";
import { fallbackAnswer } from "../src/lib/fallback";

test("history covers 24 months, Dec 24 to Nov 26", () => {
  assert.equal(HISTORY.length, 24);
  assert.equal(HISTORY[0].label, "Dec 24");
  assert.equal(HISTORY.at(-1)!.label, "Nov 26");
});

test("KPIs match the demo story", () => {
  const k = getKpis();
  assert.equal(k.revenueMonth, 701204);
  assert.equal(k.cash, 252226);
  assert.equal(k.receivables, 837500);
  assert.equal(k.debtorDays, 45);
  assert.ok(Math.abs(k.grossMarginMonth - 0.316) < 0.001);
  assert.ok(k.grossMarginPrior6m - k.grossMargin3m > 0.04, "margin should have fallen > 4 pts");
});

test("receivables: Coastline is the big overdue debtor", () => {
  const ar = getAgedReceivables();
  assert.equal(ar.total, 837500);
  assert.equal(ar.byCustomer[0].customer, "Coastline Property Group");
  assert.equal(ar.byCustomer[0].overdue, 231200);
  assert.equal(Object.values(ar.buckets).reduce((a, b) => a + b, 0), ar.total, "buckets must sum to total");
});

test("base forecast: 6 months, low point Mar 27", () => {
  const f = forecast({});
  assert.equal(f.rows.length, 6);
  assert.equal(f.rows[0].month, "Dec 26");
  assert.equal(f.lowestCash, 206968);
  assert.equal(f.lowestCashMonth, "Mar 27");
  assert.equal(f.breachesBuffer, false);
});

test("scenarios move cash in the right direction", () => {
  const base = forecast({});
  assert.ok(forecast({ salesChangePct: 20 }).endingCash > base.endingCash);
  assert.ok(forecast({ salesChangePct: -20 }).endingCash < base.endingCash);
  assert.ok(forecast({ costInflationPct: 8 }).endingCash < base.endingCash);
  assert.ok(forecast({ newHires: 1 }).endingCash < base.endingCash);
  assert.ok(forecast({ collectOverdue: true }).endingCash > base.endingCash);
  assert.equal(forecast({ equipmentPurchase: 150_000, equipmentMonth: 3 }).endingCash, base.endingCash - 150_000);
});

test("hire affordability: yes only if Coastline is collected", () => {
  const h = hireAffordability(120_000, 1);
  assert.equal(h.monthlyCost, 11000);
  assert.equal(h.verdict, "affordable-if-debtors-collected");
  assert.equal(h.withHire.breachesBuffer, true);
  assert.equal(h.withHireAndCollectOverdue.breachesBuffer, false);
});

test("alerts: expected set, high severity first", () => {
  const a = getAlerts();
  const titles = a.map((x) => x.title).join(" | ");
  assert.match(titles, /Gross margin down/);
  assert.match(titles, /Coastline Property Group/);
  assert.match(titles, /Harbourview Developments = 35%/);
  assert.match(titles, /Cash headroom tight/);
  assert.equal(a[0].severity, "high");
  const order = { high: 0, medium: 1, low: 2 };
  for (let i = 1; i < a.length; i++) assert.ok(order[a[i - 1].severity] <= order[a[i].severity]);
});

test("rule-based chat routes each suggested question correctly", () => {
  const cases: [string, RegExp][] = [
    ["Can I afford a new project manager on $120k?", /\$11,000\/month/],
    ["Why did profit decline this month?", /gross margin has fallen/i],
    ["Forecast cashflow for the next six months.", /6-month cashflow forecast/],
    ["Which customers are hurting our cash flow?", /Coastline/],
    ["What happens if sales drop 20% and costs rise 5%?", /Scenario: Sales -20%, Costs \+5%/],
    ["What should I worry about most right now?", /Top issues/],
    ["Can I afford to buy a new excavator in March?", /\$150,000[\s\S]*Mar 27/],
  ];
  for (const [q, re] of cases) assert.match(fallbackAnswer(q), re, q);
});
