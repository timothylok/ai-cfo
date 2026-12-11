import Link from "next/link";
import { PageHeader } from "@/components/Sidebar";
import { CashChart, RevenueMarginChart, type CashPoint } from "@/components/Charts";
import { AlertList } from "@/components/AlertList";
import { DashboardGrid } from "@/components/DashboardGrid";
import { forecast, getAgedReceivables, getAlerts, getKpis, getPnl, nzd, nzdK, pct } from "@/lib/finance";
import { COMPANY } from "@/lib/data";

function Kpi({ label, value, sub, tone = "neutral" }: { label: string; value: string; sub: string; tone?: "good" | "bad" | "neutral" }) {
  const c = tone === "good" ? "text-emerald-600" : tone === "bad" ? "text-rose-600" : "text-slate-500";
  return (
    <div className="card h-full p-4">
      <div className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</div>
      <div className="num mt-1.5 text-2xl font-semibold text-slate-900">{value}</div>
      <div className={`num mt-1 pr-6 text-xs ${c}`}>{sub}</div>
    </div>
  );
}

export default function Dashboard() {
  const k = getKpis();
  const pnl = getPnl(24);
  const f = forecast({});
  const ar = getAgedReceivables();
  const alerts = getAlerts();
  const cash: CashPoint[] = [
    ...pnl.slice(-12).map((m) => ({ month: m.month, actual: m.closingCash })),
    ...f.rows.map((r) => ({ month: r.month, forecast: r.closingCash })),
  ];
  // Join the actual and forecast lines at the last actual month
  cash[11].forecast = cash[11].actual;
  const marginDrop = (k.grossMarginPrior6m - k.grossMargin3m) * 100;

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="Good morning 👋"
        subtitle={`${COMPANY.name} · figures to ${COMPANY.asAt} · NZD`}
        right={
          <Link href="/chat" className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800">
            ✦ Ask your CFO
          </Link>
        }
      />

      <DashboardGrid
        sections={{
          banner: (
            <div className="card flex h-full flex-wrap items-center gap-3 border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              <span className="text-lg">⚠️</span>
              <span className="min-w-[14rem] flex-1">
                <b>Your CFO's take:</b> sales are up {pct(k.revenueYoY, 0)}, but gross margin has slipped {marginDrop.toFixed(1)} pts and{" "}
                {nzdK(ar.byCustomer[0].overdue)} is stuck with {ar.byCustomer[0].customer}. Fix pricing and collections before taking on new fixed costs.
              </span>
              <Link href="/chat?q=Can%20I%20afford%20a%20new%20project%20manager%3F" className="font-medium underline underline-offset-2">
                Can I afford a new hire? →
              </Link>
            </div>
          ),
          revenue: (
            <div className="card h-full p-5">
              <div className="mb-2 flex items-baseline justify-between">
                <h2 className="font-semibold">Revenue, profit & gross margin</h2>
                <span className="text-xs text-slate-500">Last 24 months</span>
              </div>
              <RevenueMarginChart data={pnl} />
            </div>
          ),
          cash: (
            <div className="card h-full p-5">
              <div className="mb-2 flex items-baseline justify-between">
                <h2 className="font-semibold">Cash: actual + 6-month forecast</h2>
                <Link href="/forecast" className="text-xs font-medium text-emerald-700 hover:underline">Model scenarios →</Link>
              </div>
              <CashChart data={cash} buffer={f.assumptions.safetyBuffer} />
            </div>
          ),
          alerts: (
            <div>
              <h2 className="mb-3 font-semibold">Health alerts <span className="ml-1 rounded-full bg-rose-100 px-2 py-0.5 text-xs text-rose-700">{alerts.length}</span></h2>
              <AlertList alerts={alerts} />
            </div>
          ),
          debtors: (
            <div>
              <h2 className="mb-3 font-semibold">Who owes you money</h2>
              <div className="card overflow-hidden">
                <table className="num w-full text-sm">
                  <thead className="bg-slate-50 text-xs text-slate-500">
                    <tr><th className="px-4 py-2 text-left font-medium">Customer</th><th className="px-4 py-2 text-right font-medium">Owed</th><th className="px-4 py-2 text-right font-medium">Overdue</th></tr>
                  </thead>
                  <tbody>
                    {ar.byCustomer.map((c) => (
                      <tr key={c.customer} className="border-t border-slate-100">
                        <td className="px-4 py-2">{c.customer}</td>
                        <td className="px-4 py-2 text-right">{nzd(c.total)}</td>
                        <td className={`px-4 py-2 text-right ${c.overdue > 50_000 ? "font-semibold text-rose-600" : c.overdue > 0 ? "text-amber-600" : "text-slate-400"}`}>{c.overdue ? nzd(c.overdue) : "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="grid grid-cols-5 border-t border-slate-100 bg-slate-50 text-center text-[11px] text-slate-500">
                  {Object.entries(ar.buckets).map(([b, v]) => (
                    <div key={b} className="px-1 py-2">
                      <div>{b === "current" ? "Current" : `${b} days`}</div>
                      <div className={`num font-medium ${b === "current" ? "text-slate-700" : v > 0 ? "text-rose-600" : "text-slate-400"}`}>{nzdK(v)}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ),
        }}
        kpis={{
          revenue: <Kpi label={`Revenue · ${k.latestMonth}`} value={nzdK(k.revenueMonth)} sub={`${k.revenueYoY >= 0 ? "▲" : "▼"} ${pct(Math.abs(k.revenueYoY), 0)} vs last year`} tone="good" />,
          margin: <Kpi label="Gross margin" value={pct(k.grossMarginMonth)} sub={`▼ ${marginDrop.toFixed(1)} pts vs prior 6m`} tone="bad" />,
          profit: <Kpi label="Net profit · TTM" value={nzdK(k.netProfitTTM)} sub={`${pct(k.netMarginTTM)} net margin`} />,
          cash: <Kpi label="Cash in bank" value={nzdK(k.cash)} sub={`${k.cashCoverMonths} months of fixed costs`} tone={k.cashCoverMonths < 1.5 ? "bad" : "neutral"} />,
          receivables: <Kpi label="Receivables" value={nzdK(k.receivables)} sub={`${nzdK(ar.overdue)} overdue`} tone="bad" />,
          debtorDays: <Kpi label="Debtor days" value={`${k.debtorDays}`} sub="Target: 35 days" tone={k.debtorDays > 40 ? "bad" : "good"} />,
        }}
      />
    </div>
  );
}
