import { PageHeader } from "@/components/Sidebar";
import { BoardCommentary, PrintButton } from "@/components/BoardCommentary";
import { RevenueMarginChart } from "@/components/Charts";
import { AlertList } from "@/components/AlertList";
import { forecast, getAlerts, getKpis, getPnl, nzdK, pct } from "@/lib/finance";
import { COMPANY } from "@/lib/data";

export default function BoardPack() {
  const k = getKpis();
  const pnl = getPnl(12);
  const last3 = getPnl(3);
  const f = forecast({});
  const rows: [string, (m: (typeof pnl)[number]) => string][] = [
    ["Revenue", (m) => nzdK(m.revenue)],
    ["Gross profit", (m) => nzdK(m.grossProfit)],
    ["Gross margin", (m) => pct(m.grossMargin)],
    ["Wages", (m) => nzdK(m.wages)],
    ["Overheads", (m) => nzdK(m.overheads)],
    ["Net profit", (m) => nzdK(m.netProfit)],
    ["Closing cash", (m) => nzdK(m.closingCash)],
  ];

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title="Monthly board pack" subtitle={`${COMPANY.name} · period ended ${COMPANY.asAt}`} right={<PrintButton />} />

      <div className="space-y-6">
        <div className="card grid grid-cols-2 gap-4 p-5 md:grid-cols-4">
          {[
            ["Revenue (TTM)", nzdK(k.revenueTTM), `${pct(k.revenueYoY, 0)} YoY (${k.latestMonth})`],
            ["Net profit (TTM)", nzdK(k.netProfitTTM), `${pct(k.netMarginTTM)} margin`],
            ["Cash", nzdK(k.cash), `Low point ${nzdK(f.lowestCash)} in ${f.lowestCashMonth}`],
            ["Debtor days", String(k.debtorDays), `${nzdK(k.receivables)} receivables`],
          ].map(([l, v, s]) => (
            <div key={l}>
              <div className="text-xs uppercase tracking-wide text-slate-500">{l}</div>
              <div className="num mt-1 text-2xl font-semibold">{v}</div>
              <div className="text-xs text-slate-500">{s}</div>
            </div>
          ))}
        </div>

        <section>
          <h2 className="mb-3 font-semibold">1. CFO commentary</h2>
          <BoardCommentary />
        </section>

        <section>
          <h2 className="mb-3 font-semibold">2. Financial performance: last 3 months</h2>
          <div className="card overflow-x-auto">
            <table className="num w-full text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500">
                <tr><th className="px-4 py-2 text-left font-medium">NZD</th>{last3.map((m) => <th key={m.month} className="px-4 py-2 text-right font-medium">{m.month}</th>)}</tr>
              </thead>
              <tbody>
                {rows.map(([label, fn]) => (
                  <tr key={label} className="border-t border-slate-100">
                    <td className="px-4 py-2 text-slate-600">{label}</td>
                    {last3.map((m) => <td key={m.month} className="px-4 py-2 text-right">{fn(m)}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="card mt-4 p-5"><RevenueMarginChart data={pnl} /></div>
        </section>

        <section>
          <h2 className="mb-3 font-semibold">3. Risk register</h2>
          <AlertList alerts={getAlerts()} compact />
        </section>
      </div>
    </div>
  );
}
