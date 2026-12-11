import { generateText } from "ai";
import { aiConfigured, getModel, modelProviderOptions } from "@/lib/ai";
import { getAlerts, getExpenseTrends, getKpis, getSnapshot, hireAffordability, nzdK, pct } from "@/lib/finance";
import { COMPANY } from "@/lib/data";

export const maxDuration = 60;

function templateCommentary(): string {
  const k = getKpis();
  const alerts = getAlerts();
  const cogs = getExpenseTrends()[0];
  const h = hireAffordability(120_000, 1);
  return `### Executive summary
${k.latestMonth} revenue was **${nzdK(k.revenueMonth)}**, up ${pct(k.revenueYoY, 0)} year on year, and trailing-12-month revenue reached **${nzdK(k.revenueTTM)}**. Growth is healthy, but **profitability is being squeezed**: gross margin fell to ${pct(k.grossMarginMonth)} in ${k.latestMonth}, against ${pct(k.grossMarginPrior6m)} in the prior six months. Cash is **${nzdK(k.cash)}**, about ${k.cashCoverMonths} months of fixed costs.

### Performance commentary
- **Revenue:** spring trading is strong; the pipeline is weighted towards Harbourview Developments.
- **Margin:** subcontractor and material costs rose from ${pct(cogs.monthlyYearAgo)} to ${pct(cogs.monthlyNow)} of revenue. Pricing has not kept pace.
- **Overheads:** vehicles, plant hire and software are each up more than 10% YoY. This is manageable, but worth reviewing.
- **Working capital:** receivables are ${nzdK(k.receivables)} (${k.debtorDays} debtor days); ${nzdK(186_400)} is more than 30 days overdue from Coastline Property Group.

### Key risks
${alerts.map((a) => `- **${a.category}:** ${a.title}`).join("\n")}

### Recommendations for the board
1. **Reprice:** apply a 4-5% increase to new quotes and add cost-escalation clauses; target a gross margin back above 36% by March.
2. **Collect:** escalate the Coastline arrears and require deposits on their new work.
3. **Diversify:** cap any single client at 25% of revenue; pursue council and education tenders.
4. **Hiring decision:** the project-manager hire (${nzdK(120_000)}) is ${h.verdict === "affordable" ? "affordable now" : h.verdict === "affordable-if-debtors-collected" ? "affordable **once the Coastline arrears are collected**; we propose a February start" : "not yet affordable"}.
5. **Cash:** confirm the overdraft facility ahead of the January shutdown and March provisional tax.`;
}

export async function POST() {
  if (aiConfigured()) {
    try {
      const { text } = await generateText({
        model: getModel(),
        providerOptions: modelProviderOptions(),
        maxOutputTokens: 1400,
        instructions: `You are the CFO of ${COMPANY.name}, writing the narrative section of the monthly board pack. Use ONLY the numbers in the JSON provided and do not invent figures. NZD. Format money as $245k / $6.84M.
Output markdown with exactly these H3 sections: "### Executive summary" (one paragraph), "### Performance commentary" (4 bullets: revenue, margin, overheads, working capital), "### Key risks" (bullets), "### Recommendations for the board" (numbered list of 4-5 concrete actions, including a view on the proposed $120k project-manager hire based on hireAffordability). Under 450 words. Direct, board-level tone.`,
        prompt: JSON.stringify({ ...getSnapshot(), hireAffordability: hireAffordability(120_000, 1) }),
      });
      return Response.json({ markdown: text, source: "ai" });
    } catch (e) {
      console.error("board-pack AI error", e);
    }
  }
  return Response.json({ markdown: templateCommentary(), source: "template" });
}
