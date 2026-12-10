"use client";
import { useState } from "react";
import { Markdown } from "./Markdown";

export function BoardCommentary() {
  const [md, setMd] = useState<string | null>(null);
  const [source, setSource] = useState<string>("");
  const [loading, setLoading] = useState(false);

  async function generate() {
    setLoading(true);
    try {
      const r = await fetch("/api/board-pack", { method: "POST" });
      const j = await r.json();
      setMd(j.markdown);
      setSource(j.source);
    } finally {
      setLoading(false);
    }
  }

  if (!md)
    return (
      <div className="card no-print flex flex-col items-center gap-3 p-10 text-center">
        <div className="text-sm text-slate-600">Generate the CFO commentary, risks and board recommendations from this month's numbers.</div>
        <button onClick={generate} disabled={loading} className="rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-medium text-white disabled:opacity-60">
          {loading ? "Writing board commentary…" : "✦ Generate commentary"}
        </button>
      </div>
    );

  return (
    <div className="card p-6">
      <div className="no-print mb-2 flex items-center justify-between">
        <span className="text-[11px] text-slate-400">{source === "ai" ? "✦ Written by AI CFO from your ledger data" : "Generated from template (AI offline)"}</span>
        <button onClick={generate} className="text-xs text-slate-500 hover:text-slate-900">↻ Regenerate</button>
      </div>
      <Markdown>{md}</Markdown>
    </div>
  );
}

export function PrintButton() {
  return (
    <button onClick={() => window.print()} className="no-print rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-50">
      ⎙ Print / save PDF
    </button>
  );
}
