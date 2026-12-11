"use client";
import { useChat } from "@ai-sdk/react";
import type { UIMessage } from "ai";
import { useEffect, useRef, useState } from "react";
import { PageHeader } from "@/components/Sidebar";
import { Markdown } from "@/components/Markdown";

const SUGGESTIONS = [
  "Can I afford a new project manager on $120k?",
  "Why did profit decline this month?",
  "Forecast cashflow for the next six months.",
  "Which customers are hurting our cash flow?",
  "What happens if sales drop 20% and costs rise 5%?",
  "What should I worry about most right now?",
];

const TOOL_LABELS: Record<string, string> = {
  getKpis: "Read KPIs",
  getProfitAndLoss: "Read P&L",
  getExpenseTrends: "Analysed cost trends",
  getReceivables: "Checked receivables",
  getCustomers: "Checked customers",
  getAlerts: "Ran health checks",
  runScenario: "Ran cashflow scenario",
  hireAffordability: "Modelled hire affordability",
};

const textOf = (m: UIMessage) => m.parts.map((p) => (p.type === "text" ? p.text : "")).join("");
const mkMsg = (role: "user" | "assistant", text: string): UIMessage => ({ id: crypto.randomUUID(), role, parts: [{ type: "text", text }] });

async function ruleBasedAnswer(question: string) {
  const r = await fetch("/api/ask", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question }) });
  const { answer } = await r.json();
  return answer as string;
}

export default function ChatPage() {
  const [input, setInput] = useState("");
  const [offline, setOffline] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [modelName, setModelName] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/model")
      .then((r) => r.json())
      .then((d: { configured: boolean; model: string }) => {
        setModelName(d.model);
        if (!d.configured) setOffline(true);
      })
      .catch(() => {});
  }, []);
  const messagesRef = useRef<UIMessage[]>([]);
  const bottomRef = useRef<HTMLDivElement>(null);

  const { messages, sendMessage, setMessages, status } = useChat({
    onError: async () => {
      // AI unavailable (no key, credits used up or rate limited): answer from the rule-based CFO instead.
      setOffline(true);
      const msgs = messagesRef.current;
      const lastUserIdx = msgs.findLastIndex((m) => m.role === "user");
      if (lastUserIdx < 0) return;
      const base = msgs.slice(0, lastUserIdx + 1);
      setThinking(true);
      const answer = await ruleBasedAnswer(textOf(msgs[lastUserIdx]));
      setThinking(false);
      setMessages([...base, mkMsg("assistant", answer)]);
    },
  });
  messagesRef.current = messages;
  const busy = status === "submitted" || status === "streaming" || thinking;

  async function ask(text: string) {
    const q = text.trim().slice(0, 600);
    if (!q || busy) return;
    setInput("");
    if (offline) {
      const withUser = [...messagesRef.current, mkMsg("user", q)];
      setMessages(withUser);
      setThinking(true);
      const answer = await ruleBasedAnswer(q);
      setThinking(false);
      setMessages([...withUser, mkMsg("assistant", answer)]);
    } else {
      sendMessage({ text: q });
    }
  }

  // Questions linked from the dashboard (?q=...)
  const asked = useRef(false);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("q");
    if (q && !asked.current) {
      asked.current = true;
      ask(q);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (messages.length > 0) bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages, thinking]);

  return (
    <div className="mx-auto flex h-[calc(100dvh-10rem)] md:h-[calc(100dvh-3rem)] max-w-3xl flex-col">
      <PageHeader
        title="Ask your CFO"
        subtitle="Ask in plain English. Answers come from your live accounts."
        right={
          <div className="flex items-center gap-3">
            <span className={`rounded-full px-2.5 py-1 text-xs ${offline ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-800"}`}>
              {offline ? "Rule-based mode (AI offline)" : `AI Mode: ${modelName ?? "…"}`}
            </span>
            {messages.length > 0 && (
              <button onClick={() => setMessages([])} className="text-xs text-slate-500 hover:text-slate-900">New chat</button>
            )}
          </div>
        }
      />

      <div className="flex-1 space-y-5 overflow-y-auto pb-4">
        {messages.length === 0 && (
          <div className="card p-6">
            <div className="text-sm text-slate-600">I've analysed 24 months of your accounts, open invoices and bills. Try one of these:</div>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {SUGGESTIONS.map((s) => (
                <button key={s} onClick={() => ask(s)} className="rounded-lg border border-slate-200 px-3 py-2.5 text-left text-sm hover:border-emerald-400 hover:bg-emerald-50">
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m) =>
          m.role === "user" ? (
            <div key={m.id} className="flex justify-end">
              <div className="max-w-[80%] rounded-2xl rounded-br-sm bg-slate-900 px-4 py-2.5 text-sm text-white">{textOf(m)}</div>
            </div>
          ) : (
            <div key={m.id} className="flex gap-3">
              <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-emerald-500 text-sm font-bold text-slate-950">$</div>
              <div className="card min-w-0 flex-1 px-4 py-3">
                <div className="mb-1 flex flex-wrap gap-1.5">
                  {m.parts.filter((p) => p.type.startsWith("tool-")).map((p, i) => (
                    <span key={i} className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-500">
                      ✓ {TOOL_LABELS[p.type.slice(5)] ?? p.type.slice(5)}
                    </span>
                  ))}
                </div>
                <Markdown>{textOf(m)}</Markdown>
              </div>
            </div>
          ),
        )}
        {busy && messages.at(-1)?.role === "user" && (
          <div className="flex gap-3 text-sm text-slate-500">
            <div className="grid h-8 w-8 place-items-center rounded-lg bg-emerald-500 font-bold text-slate-950">$</div>
            <div className="py-2">Analysing your accounts<span className="animate-pulse">…</span></div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={(e) => { e.preventDefault(); ask(input); }} className="card flex items-center gap-2 p-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          maxLength={600}
          placeholder="e.g. Can I afford to buy a new excavator in March?"
          className="flex-1 bg-transparent px-3 py-2 text-sm outline-none"
        />
        <button disabled={busy || !input.trim()} className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-40">
          Ask
        </button>
      </form>
      <p className="mt-2 text-center text-[11px] text-slate-400">Decision support, not regulated financial advice. Demo company data.</p>
    </div>
  );
}
