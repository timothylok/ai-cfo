import type { Alert } from "@/lib/finance";

const STYLE = {
  high: { dot: "bg-rose-500", chip: "bg-rose-50 text-rose-700 border-rose-200" },
  medium: { dot: "bg-amber-500", chip: "bg-amber-50 text-amber-700 border-amber-200" },
  low: { dot: "bg-sky-500", chip: "bg-sky-50 text-sky-700 border-sky-200" },
};

export function AlertList({ alerts, compact = false }: { alerts: Alert[]; compact?: boolean }) {
  return (
    <div className="space-y-3">
      {alerts.map((a) => (
        <div key={a.id} className="card p-4">
          <div className="flex items-start gap-3">
            <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${STYLE[a.severity].dot}`} />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium text-slate-900">{a.title}</span>
                <span className={`rounded-full border px-2 py-0.5 text-[11px] ${STYLE[a.severity].chip}`}>{a.category}</span>
              </div>
              {!compact && <p className="mt-1 text-sm text-slate-600">{a.detail}</p>}
              <p className="mt-1.5 text-sm text-emerald-800"><b>→</b> {a.action}</p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
