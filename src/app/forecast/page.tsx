"use client";
import { useMemo, useState } from "react";
import { PageHeader } from "@/components/Sidebar";
import { CashChart, type CashPoint } from "@/components/Charts";
import { BASE_SCENARIO, forecast, getPnl, nzd, nzdK, pct, type Scenario } from "@/lib/finance";

const PRESETS: { label: string; s: Partial<Scenario> }[] = [
  { label: "Hire a project manager", s: { newHires: 1, hireSalary: 120_000 } },
  { label: "Hire + collect Coastline", s: { newHires: 1, hireSalary: 120_000, collectOverdue: true } },
  { label: "Sales +20%", s: { salesChangePct: 20 } },
  { label: "Cost inflation 8%", s: { costInflationPct: 8 } },
  { label: "Buy a $150k excavator", s: { equipmentPurchase: 150_000, equipmentMonth: 3 } },
  { label: "Lose Harbourview (−35%)", s: { salesChangePct: -35 } },
];

function Slider({ label, value, min, max, step, onChange, fmt }: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; fmt: (v: number) => string }) {
  return (
    <label className="block">
      <div className="flex justify-between text-sm"><span className="text-slate-600">{label}</span><span className="num font-medium">{fmt(value)}</span></div>
      <input type="range" className="mt-1 w-full accent-emerald-600" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}

export default function ForecastPage() {
  const [s, setS] = useState<Scenario>(BASE_SCENARIO);
  const set = (patch: Partial<Scenario>) => setS((p) => ({ ...p, ...patch }));
  const base = useMemo(() => forecast({}), []);
  const sc = useMemo(() => forecast(s), [s]);
  const hist = useMemo(() => getPnl(6), []);

  const data: CashPoint[] = [
    ...hist.map((m) => ({ month: m.month, actual: m.closingCash })),
    ...base.rows.map((r, i) => ({ month: r.month, forecast: r.closingCash, scenario: sc.rows[i].closingCash })),
  ];
  data[5].forecast = data[5].actual;
  data[5].scenario = data[5].actual;

  const delta = sc.endingCash - base.endingCash;
  const status = sc.goesNegative ? { t: "Cash goes negative", c: "bg-rose-600" } : sc.breachesBuffer ? { t: "Breaches safety buffer", c: "bg-amber-500" } : { t: "Cash stays healthy", c: "bg-emerald-600" };

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader title="Forecast & scenarios" subtitle="6-month cashflow forecast. Drag the sliders and the impact is recalculated instantly." />

      <div className="mb-4 flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <button key={p.label} onClick={() => setS({ ...BASE_SCENARIO, ...p.s })} className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm hover:border-emerald-400 hover:text-emerald-700">
            {p.label}
          </button>
        ))}
        <button onClick={() => setS(BASE_SCENARIO)} className="rounded-full px-3 py-1.5 text-sm text-slate-500 hover:text-slate-900">Reset</button>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card min-w-0 space-y-5 p-5">
          <h2 className="font-semibold">What if…</h2>
          <Slider label="Sales change" value={s.salesChangePct} min={-40} max={40} step={5} onChange={(v) => set({ salesChangePct: v })} fmt={(v) => `${v > 0 ? "+" : ""}${v}%`} />
          <Slider label="Cost inflation" value={s.costInflationPct} min={0} max={20} step={1} onChange={(v) => set({ costInflationPct: v })} fmt={(v) => `${v}%`} />
          <Slider label="New hires" value={s.newHires} min={0} max={5} step={1} onChange={(v) => set({ newHires: v })} fmt={(v) => `${v}`} />
          {s.newHires > 0 && <Slider label="Salary per hire" value={s.hireSalary} min={50_000} max={200_000} step={5_000} onChange={(v) => set({ hireSalary: v })} fmt={nzd} />}
          <Slider label="Equipment purchase" value={s.equipmentPurchase} min={0} max={400_000} step={10_000} onChange={(v) => set({ equipmentPurchase: v })} fmt={nzd} />
          {s.equipmentPurchase > 0 && <Slider label="Purchase month" value={s.equipmentMonth} min={1} max={6} step={1} onChange={(v) => set({ equipmentMonth: v })} fmt={(v) => base.rows[v - 1].month} />}
          <label className="flex items-start gap-2 text-sm text-slate-600">
            <input type="checkbox" className="mt-1 shrink-0 accent-emerald-600" checked={s.collectOverdue} onChange={(e) => set({ collectOverdue: e.target.checked })} />
            Collect Coastline's 30+ day overdue invoices ($186k) in {base.rows[1].month}
          </label>
        </div>

        <div className="min-w-0 space-y-6 lg:col-span-2">
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <div className="card p-4"><div className="text-xs text-slate-500">Lowest cash</div><div className="num mt-1 text-xl font-semibold">{nzdK(sc.lowestCash)}</div><div className="text-xs text-slate-500">{sc.lowestCashMonth}</div></div>
            <div className="card p-4"><div className="text-xs text-slate-500">Cash in {sc.rows.at(-1)!.month}</div><div className="num mt-1 text-xl font-semibold">{nzdK(sc.endingCash)}</div><div className={`num text-xs ${delta >= 0 ? "text-emerald-600" : "text-rose-600"}`}>{delta >= 0 ? "+" : ""}{nzdK(delta)} vs base</div></div>
            <div className="card p-4"><div className="text-xs text-slate-500">6-month net profit</div><div className="num mt-1 text-xl font-semibold">{nzdK(sc.totalNetProfit)}</div><div className="text-xs text-slate-500">GM {pct(sc.assumptions.grossMarginAssumed)}</div></div>
            <div className="card flex flex-col justify-center p-4"><span className={`rounded-md px-2 py-1 text-center text-xs font-medium text-white ${status.c}`}>{status.t}</span><div className="mt-1 text-center text-[11px] text-slate-500">Buffer {nzdK(sc.assumptions.safetyBuffer)}</div></div>
          </div>
          <div className="card p-5">
            <CashChart data={data} buffer={sc.assumptions.safetyBuffer} height={300} />
          </div>
          <div className="card overflow-x-auto">
            <table className="num w-full text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500">
                <tr>{["Month", "Revenue", "Gross profit", "Net profit", "Cash in", "Cash out", "Closing cash"].map((h) => <th key={h} className="px-3 py-2 text-right font-medium first:text-left">{h}</th>)}</tr>
              </thead>
              <tbody>
                {sc.rows.map((r) => (
                  <tr key={r.month} className="border-t border-slate-100">
                    <td className="px-3 py-2">{r.month}</td>
                    <td className="px-3 py-2 text-right">{nzdK(r.revenue)}</td>
                    <td className="px-3 py-2 text-right">{nzdK(r.grossProfit)}</td>
                    <td className={`px-3 py-2 text-right ${r.netProfit < 0 ? "text-rose-600" : ""}`}>{nzdK(r.netProfit)}</td>
                    <td className="px-3 py-2 text-right">{nzdK(r.cashIn)}</td>
                    <td className="px-3 py-2 text-right">{nzdK(r.cashOut)}</td>
                    <td className={`px-3 py-2 text-right font-medium ${r.closingCash < sc.assumptions.safetyBuffer ? "text-rose-600" : ""}`}>{nzdK(r.closingCash)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-slate-500">Assumptions: seasonality from the last 12 months · 8% underlying growth · current 3-month gross margin · collections 30/55/15% over 3 months · hires carry 10% on-costs · provisional tax in Mar · owner drawings and loan repayments continue.</p>
        </div>
      </div>
    </div>
  );
}
