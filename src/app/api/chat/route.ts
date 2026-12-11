import {
  convertToModelMessages, createUIMessageStreamResponse, isStepCount, streamText, tool, toUIMessageStream, type UIMessage,
} from "ai";
import { z } from "zod";
import {
  forecast, getAgedReceivables, getAlerts, getCustomers, getExpenseTrends, getKpis, getPnl, hireAffordability,
} from "@/lib/finance";
import { COMPANY } from "@/lib/data";

export const maxDuration = 60;

import { aiConfigured, getModel, modelProviderOptions, usingOllama } from "@/lib/ai";
import { prefetchFor } from "@/lib/prefetch";
const MAX_MESSAGES = 20;
const MAX_CHARS = 600;

const INSTRUCTIONS = `You are "AI CFO", a virtual chief financial officer for ${COMPANY.name}, a ${COMPANY.staff}-person ${COMPANY.industry} business in ${COMPANY.location}. Data is as at ${COMPANY.asAt}. All amounts are NZD.

Rules:
- ALWAYS call tools to get numbers. Never invent, estimate or do your own arithmetic on figures not returned by a tool. For "what if" questions, use runScenario or hireAffordability.
- Every dollar amount, percentage and day count in your answer must appear in a tool result from this conversation. Do not state a change or comparison ("up $14k", "down from") unless both values were returned by a tool. If a tool did not give you a figure, leave it out.
- For "why did profit/margin change" questions, call getExpenseTrends AND getProfitAndLoss (at least 6 months), then explain using gross margin and the direct-cost ratio first, not just wages.
- For cash or customer questions, call getReceivables or getCustomers and cover every customer with overdue invoices, not only the largest.
- For forecast questions call runScenario with all zeros/false. For hire questions call hireAffordability and report its verdict exactly (affordable / affordable-if-debtors-collected / not yet affordable).
- Speak to a busy business owner, not an accountant: plain English, short. Lead with a direct answer in bold (Yes / No / the key number), then 2-4 bullets of evidence, then one concrete **Recommendation**.
- Use markdown. Use a small table only when comparing several numbers. Format money like $245k or $1.2M.
- Keep answers under 200 words. You give decision support, not regulated financial advice; mention that only if the user asks about tax or legal matters.`;

const tools = {
  getKpis: tool({ description: "Headline KPIs: revenue, margins, profit, cash, receivables, debtor days, fixed costs.", inputSchema: z.object({}), execute: async () => getKpis() }),
  getProfitAndLoss: tool({
    description: "Monthly P&L history (most recent last; at least 6 months are always returned). Includes revenue, COGS, gross margin, wages, overheads, net profit, closing cash.",
    inputSchema: z.object({ months: z.number().int().min(1).max(24).describe("How many recent months") }),
    execute: async ({ months }) => getPnl(Math.max(months, 6)), // always give enough history to compare trends
  }),
  getExpenseTrends: tool({ description: "Cost lines now vs a year ago: direct costs as % of revenue, overheads by category, wages.", inputSchema: z.object({}), execute: async () => getExpenseTrends() }),
  getReceivables: tool({ description: "Aged receivables: open invoices, overdue by customer, aging buckets.", inputSchema: z.object({}), execute: async () => getAgedReceivables() }),
  getCustomers: tool({ description: "Customers with revenue share (TTM), average days to pay and terms.", inputSchema: z.object({}), execute: async () => getCustomers() }),
  getAlerts: tool({ description: "Business health alerts: cash risk, margin, concentration, late debtors, rising costs.", inputSchema: z.object({}), execute: async () => getAlerts() }),
  runScenario: tool({
    description: "6-month cash and profit forecast under a what-if scenario. Pass all zeros/false for the base case.",
    inputSchema: z.object({
      salesChangePct: z.number().min(-50).max(50).describe("Change in sales, %"),
      costInflationPct: z.number().min(0).max(30).describe("Inflation on direct costs and overheads, %"),
      newHires: z.number().int().min(0).max(10),
      hireSalary: z.number().min(0).describe("Annual salary per new hire (NZD); 120000 if unspecified"),
      equipmentPurchase: z.number().min(0).describe("One-off equipment spend (NZD)"),
      equipmentMonth: z.number().int().min(1).max(6).describe("Forecast month (1-6) of the purchase"),
      collectOverdue: z.boolean().describe("Assume Coastline's overdue invoices are collected"),
    }),
    execute: async (s) => forecast(s),
  }),
  hireAffordability: tool({
    description: "Can we afford N new hires at a salary? Compares the cash forecast with and without the hire.",
    inputSchema: z.object({ salary: z.number().min(20_000).max(500_000), count: z.number().int().min(1).max(10) }),
    execute: async ({ salary, count }) => hireAffordability(salary, count),
  }),
};

export async function POST(req: Request) {
  const { messages }: { messages: UIMessage[] } = await req.json();

  // Guardrails for a public demo endpoint
  if (!Array.isArray(messages) || messages.length > MAX_MESSAGES) {
    return Response.json({ error: "Conversation too long: start a new chat." }, { status: 400 });
  }
  const lastText = messages.at(-1)?.parts?.map((p) => (p.type === "text" ? p.text : "")).join("") ?? "";
  const totalChars = messages.reduce((n, m) => n + (m.parts ?? []).reduce((k, p) => k + (p.type === "text" ? p.text.length : 0), 0), 0);
  if (totalChars > 8_000) {
    return Response.json({ error: "Conversation too long: start a new chat." }, { status: 400 });
  }
  if (lastText.length > MAX_CHARS) {
    return Response.json({ error: `Please keep questions under ${MAX_CHARS} characters.` }, { status: 400 });
  }
  if (!aiConfigured()) {
    return Response.json({ error: "AI unavailable" }, { status: 503 });
  }

  // Local models are slow: pre-run the tools for common questions so the model makes a single call.
  const pre = usingOllama() ? prefetchFor(lastText) : null;

  const result = streamText({
    model: getModel(),
    providerOptions: modelProviderOptions(),
    instructions: INSTRUCTIONS,
    messages: [
      ...(await convertToModelMessages(messages)),
      // Small local models follow data placed right after the question far better than data in the system prompt.
      ...(pre
        ? [{ role: "user" as const, content: `Tool results already fetched for my question (${pre.label}). Answer ONLY from this data, quoting figures exactly; do not invent months or numbers:\n${JSON.stringify(pre.data)}` }]
        : []),
    ],
    tools: pre ? {} : tools,
    stopWhen: isStepCount(6),
    maxOutputTokens: 900,
  });

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({
      stream: result.stream,
      onError: (e) => {
        console.error("chat error", e);
        return "AI_UNAVAILABLE";
      },
    }),
  });
}
