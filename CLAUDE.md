# AI CFO (iCFO)

@AGENTS.md

## Objective
AI CFO is a SaaS platform that turns SME accounting data (Xero) into financial intelligence. It acts as a virtual finance manager: owners ask questions in plain English and get instant insights, forecasts, reports and recommendations.

Mission: move SMEs from bookkeeping to financial intelligence.
Vision: become the financial operating system for SMEs, giving every owner CFO-level guidance on demand.

## Problem
- SMEs are data rich but insight poor. Xero holds sales, expenses, payroll, cash, debtors and creditors, but owners can't turn them into decisions ("Can I hire?", "Why is profit falling?", "What will cash look like in 3 months?").
- CFOs are expensive: fractional NZ$2k-10k/month, full-time NZ$150k-350k+/year.
- Accountants are reactive (monthly, quarterly, year-end), but decisions happen daily.

## Product (target capabilities)
- Conversational finance: plain-English Q&A over live accounting data.
- Predictive cash flow: bank balances, burn, funding needs, seasonality.
- Health monitoring and alerts: cashflow risk, margin deterioration, rising expenses, customer concentration, late debtors.
- Board and investor reporting: monthly board packs, investor updates, commentary, management reports.
- Scenario modelling ("what if"): sales up, cost inflation, extra staff, new equipment.

## Market
- Initial: New Zealand SMEs (construction, professional services, trades, engineering, property services, manufacturing), 5-200 staff, revenue NZ$500k-50M. Too big to go without financial guidance, too small for a dedicated CFO.
- Expansion: Australia, then UK and Canada (strong Xero adoption).

## Business model
- Subscription SaaS: Starter NZ$49/mo, Growth NZ$149/mo, Professional NZ$399/mo, Enterprise custom.
- Extra revenue: accountant partner program, white-label platform, API licensing, industry benchmarking datasets.
- Go-to-market: (1) accountants as resellers, (2) Xero App Marketplace, (3) industry associations.

## Differentiation
- Versus accounting software: it provides decisions, not just records.
- Versus generic AI: it understands business finances.
- Versus accountants: available 24/7, not periodic.
- Versus fractional CFOs: scales to thousands of companies.
- Security and least privilege are a core differentiator from day one: read-only access by default, encrypted data, tenant isolation, audit logs, NZ/AU compliance options.

## This repo: prototype scope
A 4-hour prototype on Vercel's free tier. It skips Xero and uses mock data for one fictional company (Kauri Ridge Construction Ltd). Live at https://ai-cfo-steel.vercel.app.
- See `MVP.md` for scope (in and out) and success criteria, and `techstack.md` for the stack.
- Design rule: every number comes from the pure calculation layer (`src/lib/finance.ts`). The AI calls it as tools and only narrates results; it must never invent figures.
- Design rule: chat and the board pack must keep working with a rule-based fallback (`src/lib/fallback.ts`) when the AI is unavailable.
- Next steps beyond the prototype: real Xero OAuth sync (read-only scopes) replacing `src/lib/data.ts`, auth and multi-tenancy, billing, accountant partner portal.
