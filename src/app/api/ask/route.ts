import { fallbackAnswer } from "@/lib/fallback";

// Rule-based answers. Used by the chat UI when the AI model is unavailable.
export async function POST(req: Request) {
  const { question } = (await req.json()) as { question?: string };
  const q = String(question ?? "").slice(0, 600);
  return Response.json({ answer: fallbackAnswer(q) });
}
