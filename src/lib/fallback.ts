// Rule-based CFO answers. Used when the AI model is unavailable (no key, or credits used up).
// Built from the same finance functions, so the numbers always match the dashboard.
import {
  forecast, getAgedReceivables, getAlerts, getCustomers, getExpenseTrends, getKpis, hireAffordability, nzd, nzdK, pct,
} from "./finance";

export function parseMoney(q: string): number | null {
  const m = q.match(/\$?\s?(\d+(?:[.,]\d+)?)\s?(k|K|m|M)?/);
  if (!m) return null;
  let n = parseFloat(m[1].replace(",", ""));
  if (m[2]?.toLowerCase() === "k") n *= 1_000;
  if (m[2]?.toLowerCase() === "m") n *= 1_000_000;
  return n >= 20_000 ? n : null;
}

export function fallbackAnswer(question: string): string {
  const q = question.toLowerCase();
  const k = getKpis();

  const scenarioTable = (s: Parameters<typeof forecast>[0], label: string) => {
    const base = forecast({});
    const f = forecast(s);
    return `| 6-month cash forecast | Lowest balance | Ending balance | 6-month net profit |
|---|---|---|---|
| Today's plan | ${nzdK(base.lowestCash)} (${base.lowestCashMonth}) | ${nzdK(base.endingCash)} | ${nzdK(base.totalNetProfit)} |
| ${label} | ${nzdK(f.lowestCash)} (${f.lowestCashMonth}) | ${nzdK(f.endingCash)} | ${nzdK(f.totalNetProfit)} |

Safety buffer (1 month of fixed costs): **${nzdK(f.assumptions.safetyBuffer)}**. ${f.goesNegative ? "⚠️ Cash goes **negative**." : f.breachesBuffer ? `⚠️ Cash falls **below the buffer** in ${f.lowestCashMonth}.` : "✅ Cash stays above the buffer."}`;
  };

  if (/excavator|equipment|machine|truck|vehicle|ute|buy|purchase/.test(q)) {
    const amount = parseMoney(question) ?? 150_000;
    const months = forecast({}).rows.map((r) => r.month.slice(0, 3).toLowerCase());
    const named = months.findIndex((m) => q.includes(m) || q.includes({ jan: "january", feb: "february", mar: "march", apr: "april", may: "may", dec: "december" }[m] ?? "~"));
    const month = named >= 0 ? named + 1 : 3;
    const f = forecast({ equipmentPurchase: amount, equipmentMonth: month });
    const fc = forecast({ equipmentPurchase: amount, equipmentMonth: month, collectOverdue: true });
    const label = forecast({}).rows[month - 1].month;
    return `${!f.breachesBuffer ? "**Yes, cash can absorb it.**" : !fc.breachesBuffer ? "**Yes, but only if you collect Coastline's 30+ day overdue invoices first, or finance it.**" : "**Not from cash. Consider asset finance or a lease.**"}

Paying **${nzd(amount)}** cash in **${label}**:

${scenarioTable({ equipmentPurchase: amount, equipmentMonth: month }, `+ ${nzdK(amount)} purchase`)}

**Recommendation:** ${f.breachesBuffer ? "use asset finance (spread over 3-5 years) rather than cash, or wait until the Coastline arrears are collected." : "go ahead, ideally after the January shutdown."} Try other amounts on the Forecast & Scenarios page.`;
  }

  if (/what if|what happens|scenario|%/.test(q) && /sales|revenue|cost|price|inflat/.test(q)) {
    const signed = (re: RegExp) => {
      const m = q.match(re);
      if (!m) return 0;
      const n = parseFloat(m[2] ?? m[1]);
      return /drop|fall|down|lose|decrease|decline|cut/.test(m[0]) ? -n : n;
    };
    const sales = signed(/(?:sales|revenue)[^%\d]*?(drop|fall|down|lose|decrease|decline|cut|rise|up|increase|grow)?[^%\d]*?(\d+(?:\.\d+)?)\s?%/);
    const costs = Math.abs(signed(/(?:cost|inflation|prices?)[^%\d]*?(rise|up|increase|go up)?[^%\d]*?(\d+(?:\.\d+)?)\s?%/));
    const label = [sales ? `Sales ${sales > 0 ? "+" : ""}${sales}%` : "", costs ? `Costs +${costs}%` : ""].filter(Boolean).join(", ") || "Scenario";
    return `**Scenario: ${label}**

${scenarioTable({ salesChangePct: sales, costInflationPct: costs }, label)}

**Recommendation:** ${forecast({ salesChangePct: sales, costInflationPct: costs }).breachesBuffer ? "this scenario squeezes cash. Line up an overdraft facility, collect the Coastline arrears and hold off on new fixed costs." : "the business can absorb this, but watch gross margin closely."} Fine-tune it with the sliders on the Forecast & Scenarios page.`;
  }

  if (/hire|afford|employ|staff|recruit|manager|salary|headcount/.test(q)) {
    const salary = parseMoney(question) ?? 120_000;
    const h = hireAffordability(salary, 1);
    const verdict =
      h.verdict === "affordable" ? "**Yes, you can afford it.**"
      : h.verdict === "affordable-if-debtors-collected" ? "**Yes, but only if you collect Coastline's 30+ day overdue invoices first.**"
      : "**Not yet.**";
    return `${verdict}

A ${nzd(salary)} hire costs about **${nzd(h.monthlyCost)}/month** including on-costs (KiwiSaver, ACC, leave).

| 6-month cash forecast | Lowest balance | Ending balance |
|---|---|---|
| Today's plan | ${nzdK(h.base.lowestCash)} (${h.base.lowestCashMonth}) | ${nzdK(h.base.endingCash)} |
| + new hire | ${nzdK(h.withHire.lowestCash)} (${h.withHire.lowestCashMonth}) | ${nzdK(h.withHire.endingCash)} |
| + hire and overdue debtors collected | ${nzdK(h.withHireAndCollectOverdue.lowestCash)} | ${nzdK(h.withHireAndCollectOverdue.endingCash)} |

Your safety buffer (1 month of fixed costs) is **${nzdK(h.safetyBuffer)}**. ${h.withHire.breachesBuffer ? `With the hire, cash falls below that buffer in ${h.withHire.lowestCashMonth}.` : "Cash stays above that buffer."}

**Recommendation:** collect the Coastline Property Group arrears, then make the hire with a February start, after the January shutdown.`;
  }

  if (/margin|profit|why|declin|fall|drop/.test(q)) {
    const t = getExpenseTrends();
    const cogs = t[0];
    const rising = t.slice(1).filter((e) => e.change > 0.05);
    return `**Profit is under pressure because gross margin has fallen**, not because sales are down. Revenue is actually up ${pct(k.revenueYoY, 0)} year on year.

- Gross margin: **${pct(k.grossMargin3m)}** over the last 3 months vs **${pct(k.grossMarginPrior6m)}** in the prior 6 (${k.latestMonth}: ${pct(k.grossMarginMonth)}).
- Subcontractors and materials have risen from ${pct(cogs.monthlyYearAgo)} to **${pct(cogs.monthlyNow)} of revenue**.
- Overheads rising: ${rising.map((e) => `${e.category} +${pct(e.change, 0)}`).join(", ")}.

Each 1 pt of margin is worth about **${nzdK(k.revenueTTM * 0.01)}/year**.

**Recommendation:** reprice new quotes by 4-5%, add cost-escalation clauses to contracts, and renegotiate rates with your top 2 subcontractors.`;
  }

  if (/customer|debtor|owe|late|pay|receivable|collect|concentrat/.test(q)) {
    const ar = getAgedReceivables();
    const cust = getCustomers();
    return `**Receivables: ${nzdK(ar.total)}, of which ${nzdK(ar.overdue)} is overdue** (debtor days: ${k.debtorDays}).

| Customer | Overdue | Total owed |
|---|---|---|
${ar.byCustomer.filter((c) => c.total > 0).slice(0, 5).map((c) => `| ${c.customer} | ${nzd(c.overdue)} | ${nzd(c.total)} |`).join("\n")}

- **Coastline Property Group** is the cash-flow problem: they pay in about ${cust[1].avgDaysToPay} days on 30-day terms.
- **Harbourview Developments** is ${pct(cust[0].shareTTM, 0)} of revenue: a concentration risk if they slow down or leave.

**Recommendation:** call Coastline this week, agree a payment plan for the arrears, and consider requiring deposits on their new jobs.`;
  }

  if (/cash|forecast|runway|flow|bank|month|next/.test(q)) {
    const f = forecast({});
    return `**6-month cashflow forecast** (starting cash ${nzdK(f.openingCash)}):

| Month | Revenue | Net profit | Closing cash |
|---|---|---|---|
${f.rows.map((r) => `| ${r.month} | ${nzdK(r.revenue)} | ${nzdK(r.netProfit)} | **${nzdK(r.closingCash)}** |`).join("\n")}

Cash bottoms out at **${nzdK(f.lowestCash)} in ${f.lowestCashMonth}** (January shutdown and provisional tax), against a 1-month buffer of ${nzdK(f.assumptions.safetyBuffer)}. The forecast assumes a ${pct(f.assumptions.grossMarginAssumed)} gross margin.

**Recommendation:** collecting Coastline's ${nzdK(186_400)} of 30+ day overdue invoices would lift the low point by the same amount. Try it on the Forecast & Scenarios page.`;
  }

  if (/cost|expense|spend|overhead/.test(q)) {
    const t = getExpenseTrends();
    return `**Cost trends (last 3 months vs the same period last year):**

| Category | Now | Year ago | Change |
|---|---|---|---|
${t.map((e, i) => i === 0 ? `| ${e.category} | ${pct(e.monthlyNow)} | ${pct(e.monthlyYearAgo)} | +${(e.change * 100).toFixed(1)} pts |` : `| ${e.category} | ${nzd(e.monthlyNow)} | ${nzd(e.monthlyYearAgo)} | ${e.change >= 0 ? "+" : ""}${pct(e.change, 0)} |`).join("\n")}

The biggest lever is direct costs (subcontractors and materials), not overheads.`;
  }

  const alerts = getAlerts();
  return `Here's where **${k.latestMonth}** stands:

- Revenue **${nzdK(k.revenueMonth)}** (${pct(k.revenueYoY, 0)} YoY) · TTM ${nzdK(k.revenueTTM)}
- Gross margin **${pct(k.grossMarginMonth)}** · net profit TTM ${nzdK(k.netProfitTTM)} (${pct(k.netMarginTTM)})
- Cash **${nzdK(k.cash)}** (${k.cashCoverMonths} months of fixed costs) · receivables ${nzdK(k.receivables)}

**Top issues:**
${alerts.slice(0, 3).map((a) => `- ${a.title}`).join("\n")}

Try asking: *"Can I afford a new project manager?"*, *"Why did profit decline?"* or *"Forecast cashflow for the next six months."*`;
}
