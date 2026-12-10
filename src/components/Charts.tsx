"use client";
import {
  Area, Bar, CartesianGrid, ComposedChart, Legend, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";

const k = (n: number) => `$${Math.round(n / 1000)}k`;
const money = (v: unknown) => (typeof v === "number" ? `$${Math.round(v).toLocaleString("en-NZ")}` : String(v));
const axis = { fontSize: 11, fill: "#64748b" };

export function RevenueMarginChart({ data }: { data: { month: string; revenue: number; netProfit: number; grossMargin: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <ComposedChart data={data} margin={{ top: 8, right: 4, left: 4, bottom: 0 }}>
        <CartesianGrid stroke="#eef2f6" vertical={false} />
        <XAxis dataKey="month" tick={axis} tickLine={false} axisLine={false} interval={2} />
        <YAxis yAxisId="l" tick={axis} tickFormatter={k} tickLine={false} axisLine={false} width={48} />
        <YAxis yAxisId="r" orientation="right" tick={axis} tickFormatter={(v) => `${Math.round(v * 100)}%`} domain={[0.25, 0.42]} tickLine={false} axisLine={false} width={36} />
        <Tooltip formatter={(v, name) => (name === "Gross margin" ? `${(Number(v) * 100).toFixed(1)}%` : money(v))} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Bar yAxisId="l" dataKey="revenue" name="Revenue" fill="#cbd5e1" radius={[3, 3, 0, 0]} />
        <Bar yAxisId="l" dataKey="netProfit" name="Net profit" fill="#10b981" radius={[3, 3, 0, 0]} />
        <Line yAxisId="r" dataKey="grossMargin" name="Gross margin" stroke="#f59e0b" strokeWidth={2.5} dot={false} />
      </ComposedChart>
    </ResponsiveContainer>
  );
}

export type CashPoint = { month: string; actual?: number; forecast?: number; scenario?: number };

export function CashChart({ data, buffer, height = 260 }: { data: CashPoint[]; buffer?: number; height?: number }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <ComposedChart data={data} margin={{ top: 8, right: 8, left: 4, bottom: 0 }}>
        <defs>
          <linearGradient id="cashFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10b981" stopOpacity={0.25} />
            <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke="#eef2f6" vertical={false} />
        <XAxis dataKey="month" tick={axis} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={16} />
        <YAxis tick={axis} tickFormatter={k} tickLine={false} axisLine={false} width={52} />
        <Tooltip formatter={money} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        {buffer !== undefined && (
          <ReferenceLine y={buffer} stroke="#ef4444" strokeDasharray="4 4" label={{ value: "Safety buffer", fontSize: 11, fill: "#ef4444", position: "insideBottomLeft" }} />
        )}
        <ReferenceLine y={0} stroke="#94a3b8" />
        <Area dataKey="actual" name="Actual cash" stroke="#10b981" strokeWidth={2} fill="url(#cashFill)" connectNulls />
        <Line dataKey="forecast" name="Forecast (base)" stroke="#64748b" strokeWidth={2} strokeDasharray="6 4" dot={false} connectNulls />
        {data.some((d) => d.scenario !== undefined) && (
          <Line dataKey="scenario" name="Your scenario" stroke="#6366f1" strokeWidth={2.5} dot={{ r: 3 }} connectNulls />
        )}
      </ComposedChart>
    </ResponsiveContainer>
  );
}
