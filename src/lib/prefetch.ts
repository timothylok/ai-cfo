import { BASE_SCENARIO, forecast, hireAffordability } from "./finance";
import { parseMoney } from "./fallback";

/**
 * Speed-up for slow local models: for the common question types, run the finance tools on the server
 * and hand the results to the model up front, so it needs ONE model call instead of two (tool call + answer).
 * Only hire and forecast questions are pre-fetched: benchmarked on qwen3:8b, they got ~40% faster with good answers,
 * while profit/customer questions got slower and less accurate when given the big data dump, so the model
 * calls its own tools for those. Returns null for everything else.
 */
export function prefetchFor(question: string): { label: string; data: unknown } | null {
  const q = question.toLowerCase();
  if (/equipment|excavator|purchase|what if|what happens if|scenario|drop|inflation|lose /.test(q)) return null;
  // Customer/debtor questions mention "cash flow" too: leave those to the model's own tools.
  if (/customer|debtor|overdue|owe|late pay|invoice|profit|margin|declin|why/.test(q)) return null;
  if (/hire|afford|employ|recruit|staff member|project manager/.test(q)) {
    const salary = parseMoney(question) ?? 120_000;
    return { label: "hireAffordability", data: hireAffordability(salary, 1) };
  }
  if (/forecast|cash ?flow|runway|cash/.test(q)) {
    return { label: "runScenario(base case)", data: forecast({ ...BASE_SCENARIO }) };
  }
  return null;
}
