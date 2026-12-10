// API + page smoke tests against a running server.
// Run: npm run dev (other terminal), then npm run test:api
// Override target: BASE_URL=https://ai-cfo-steel.vercel.app npm run test:api
import { test } from "node:test";
import assert from "node:assert/strict";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const post = (path: string, body?: unknown) =>
  fetch(BASE + path, { method: "POST", headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
const userMsg = (text: string) => ({ id: "1", role: "user", parts: [{ type: "text", text }] });

test("all pages return 200", async () => {
  for (const p of ["/", "/chat", "/forecast", "/board-pack"]) {
    const r = await fetch(BASE + p);
    assert.equal(r.status, 200, p);
  }
});

test("dashboard shows key numbers", async () => {
  const html = await (await fetch(BASE + "/")).text();
  for (const s of ["Kea Construction Ltd", "$701k", "31.6%", "$252k", "Coastline Property Group"]) assert.ok(html.includes(s), s);
});

test("/api/ask returns a rule-based answer", async () => {
  const r = await post("/api/ask", { question: "Can I afford a new project manager?" });
  assert.equal(r.status, 200);
  const { answer } = await r.json();
  assert.match(answer, /Coastline/);
});

test("/api/board-pack returns commentary (ai or template)", async () => {
  const r = await post("/api/board-pack");
  assert.equal(r.status, 200);
  const j = await r.json();
  assert.ok(["ai", "template"].includes(j.source));
  assert.match(j.markdown, /Executive summary/);
  assert.match(j.markdown, /Recommendations for the board/);
});

test("/api/chat guardrail: question over 600 chars is rejected", async () => {
  const r = await post("/api/chat", { messages: [userMsg("x".repeat(601))] });
  assert.equal(r.status, 400);
});

test("/api/chat guardrail: more than 20 messages is rejected", async () => {
  const r = await post("/api/chat", { messages: Array.from({ length: 21 }, () => userMsg("hi")) });
  assert.equal(r.status, 400);
});

test("/api/chat guardrail: total history over 8000 chars is rejected", async () => {
  const r = await post("/api/chat", { messages: Array.from({ length: 15 }, () => userMsg("y".repeat(590))) });
  assert.equal(r.status, 400);
});

test("/api/chat valid request streams (AI) or signals AI_UNAVAILABLE / 503 (fallback)", async () => {
  const r = await post("/api/chat", { messages: [userMsg("What is my cash balance?")] });
  const body = await r.text();
  if (r.status === 503) return;
  assert.equal(r.status, 200);
  assert.ok(body.includes('"type":"start"'));
  assert.ok(/AI_UNAVAILABLE|text-delta|tool-/.test(body), "expected AI output or AI_UNAVAILABLE marker");
});
