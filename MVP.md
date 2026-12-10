# AI CFO: MVP definition (4-hour prototype)

**Goal:** show an SME owner and an investor, in a 5-minute demo, that AI CFO turns accounting data into
decisions. The demo uses one realistic company; Xero is left out for now.

## Demo company (mock data)
**Kauri Ridge Construction Ltd**: fictional, Auckland, 28 staff, about NZ$6M revenue.
24 months of monthly P&L (Dec 2024 to Nov 2026), plus customers, open invoices and bills. All figures are NZD.

Stories seeded in the data for the AI (and the demo) to find:
1. Gross margin has fallen about 6 pts over the last 3 months (subcontractor and material inflation).
2. One customer (Harbourview Developments) is about 35% of revenue: concentration risk.
3. Coastline Property Group pays about 70 days late: NZ$180k+ overdue.
4. Seasonal winter dip (Jun to Aug) and a holiday shutdown (Jan).
5. The owner wants to hire a project manager (about NZ$120k). Can they afford it?

## In scope
| # | Feature | What it does | AI or deterministic |
|---|---------|--------------|---------------------|
| 1 | **Dashboard** | KPIs (revenue, gross margin, net profit, cash, runway, debtor days), 24-month charts | Deterministic |
| 2 | **Health alerts** | Rule-based alerts: cashflow risk, margin deterioration, rising costs, concentration, late debtors | Deterministic |
| 3 | **Cashflow forecast** | 6-month bank-balance forecast from seasonality, trend and current cost base | Deterministic |
| 4 | **Scenario modelling** | Sliders: sales ±%, cost inflation, new hires, equipment purchase, faster debtor collection; the forecast updates instantly | Deterministic |
| 5 | **Ask your CFO** | Plain-English chat. The LLM calls finance *tools* and explains their output; it never invents numbers | AI (with a rule-based fallback) |
| 6 | **Board pack** | One-click monthly board report: KPIs, commentary, risks, recommendations; printable to PDF | AI (with a template fallback) |

## Out of scope (next phases)
Xero OAuth and sync · auth and multi-tenant · billing · database · accountant partner portal ·
banking, payroll and CRM feeds · anomaly-detection ML · white-label.

## Architecture
- **Next.js (App Router) on Vercel**, free Hobby plan. No database: the mock data is a TypeScript module.
- `src/lib/data.ts`: deterministic mock-data generator.
- `src/lib/finance.ts`: pure calculation layer (KPIs, aging, alerts, forecast, scenarios). It is the single source of truth.
- **AI via Vercel AI Gateway** (AI SDK 7, `anthropic/claude-haiku-5.5`), cheap and fast. The model only narrates tool results.
- **Graceful degradation:** with no key, or with credits used up, chat and the board pack fall back to rule-based answers built from the same functions, so the demo never breaks.
- **Abuse guardrails:** message length cap, turn cap and output-token cap on the public endpoint.

## Security posture (matches the brief's differentiator)
Read-only by design · no data stored · no credentials stored · tenant isolation and audit logs planned for the Xero phase.

## Success criteria for today
- [x] A public production URL on Vercel: https://ai-cfo-steel.vercel.app
- [x] All 6 features work end to end on mock data (verified in rule-based mode)
- [x] The demo works even with AI unavailable
- [ ] AI mode: blocked until a card is added to the Vercel account to unlock the free AI Gateway credit; re-test chat tools and the board pack afterwards
