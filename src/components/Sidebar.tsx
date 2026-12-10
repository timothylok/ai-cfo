"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { COMPANY } from "@/lib/data";

const NAV = [
  { href: "/", label: "Dashboard", icon: "▦" },
  { href: "/chat", label: "Ask your CFO", icon: "✦" },
  { href: "/forecast", label: "Forecast & scenarios", icon: "↗" },
  { href: "/board-pack", label: "Board pack", icon: "▤" },
];

export function Sidebar() {
  const path = usePathname();
  return (
    <aside className="no-print sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-slate-950 px-4 py-6 text-slate-300 md:flex">
      <div className="flex items-center gap-2 px-2">
        <div className="grid h-8 w-8 place-items-center rounded-lg bg-emerald-500 font-bold text-slate-950">$</div>
        <div>
          <div className="text-sm font-semibold text-white">AI CFO</div>
          <div className="text-[11px] text-slate-500">Financial intelligence</div>
        </div>
      </div>

      <nav className="mt-8 space-y-1">
        {NAV.map((n) => {
          const active = n.href === "/" ? path === "/" : path.startsWith(n.href);
          return (
            <Link
              key={n.href}
              href={n.href}
              className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition ${active ? "bg-slate-800 text-white" : "hover:bg-slate-900 hover:text-white"}`}
            >
              <span className={`w-4 text-center ${active ? "text-emerald-400" : "text-slate-500"}`}>{n.icon}</span>
              {n.label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto space-y-3">
        <div className="rounded-lg border border-slate-800 bg-slate-900 p-3">
          <div className="text-[11px] uppercase tracking-wide text-slate-500">Organisation</div>
          <div className="mt-1 text-sm font-medium text-white">{COMPANY.name}</div>
          <div className="text-xs text-slate-500">{COMPANY.staff} staff · {COMPANY.location}</div>
          <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-400">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-400" /> Xero: demo data
          </div>
        </div>
        <div className="flex items-center gap-1.5 px-1 text-[11px] text-slate-500">
          <span>🔒</span> Read-only access · nothing stored
        </div>
      </div>
    </aside>
  );
}

export function MobileNav() {
  return (
    <nav className="no-print mb-4 flex gap-2 overflow-x-auto md:hidden">
      {NAV.map((n) => (
        <Link key={n.href} href={n.href} className="whitespace-nowrap rounded-full border border-slate-200 bg-white px-3 py-1 text-sm">
          {n.label}
        </Link>
      ))}
    </nav>
  );
}

export function PageHeader({ title, subtitle, right }: { title: string; subtitle?: string; right?: React.ReactNode }) {
  return (
    <>
      <MobileNav />
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
        </div>
        {right}
      </div>
    </>
  );
}
