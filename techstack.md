# Tech stack: AI CFO (iCFO)

## Framework and language
- Next.js 16.5 (App Router, Turbopack), React 19.3, TypeScript 5
- Node.js 22

## UI
- Tailwind CSS 4 for styling, with Geist fonts via `next/font`
- Recharts 3 for charts
- `react-markdown` with `remark-gfm` to render AI and fallback answers (including tables)

## AI
- Vercel AI SDK 7 (`ai`) with `@ai-sdk/react` (`useChat` on the client)
- Vercel AI Gateway, with the model referenced as the string `anthropic/claude-haiku-5.5`. It authenticates with the deployment's OIDC token, so there's no API key in the code.
- `zod` 4 for the tool input schemas
- The AI answers by calling 8 finance tools (KPIs, P&L, receivables, scenarios and so on) and only narrates the results.

## Backend (Next.js route handlers, Node runtime on Vercel Functions)
- `/api/chat` streams AI answers and has input-size guardrails.
- `/api/ask` gives rule-based answers when the AI is unavailable.
- `/api/board-pack` writes the board commentary, with a template fallback.

## Data and logic
- There's no database. `src/lib/data.ts` generates the mock Xero-style data deterministically, and `src/lib/finance.ts` is the pure calculation layer for KPIs, receivables aging, alerts, forecasts and scenarios.
- `src/lib/fallback.ts` holds the rule-based CFO answers, built from the same functions.

## Hosting
- Vercel Hobby (free), deployed with the Vercel CLI to production at https://ai-cfo-steel.vercel.app
- No auth, storage or other external services

## Where the Xero connection would go
Replace `data.ts` with a Xero API sync (OAuth, read-only scopes). The calculation and AI layers can stay as they are.
