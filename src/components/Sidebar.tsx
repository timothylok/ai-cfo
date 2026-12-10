"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { COMPANY } from "@/lib/data";

const NAV = [
  { href: "/", label: "Dashboard", short: "Home", icon: "▦" },
  { href: "/chat", label: "Ask your CFO", short: "Ask CFO", icon: "✦" },
  { href: "/forecast", label: "Forecast & scenarios", short: "Forecast", icon: "↗" },
  { href: "/board-pack", label: "Board pack", short: "Board", icon: "▤" },
];

export function Sidebar() {
  const path = usePathname();
  return (
    <aside className="no-print sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-slate-950 px-4 py-6 text-slate-300 md:flex">
      <div className="flex items-center gap-2 px-2">
        <div className="grid h-8 w-8 place-items-center rounded-lg bg-emerald-500 font-bold text-slate-950">$</div>
        <div>
          <div className="text-sm font-semibold text-white">AI CFO</div>
          <div className="text-xs text-slate-300">Financial intelligence</div>
        </div>
      </div>

      <nav className="mt-8 space-y-1">
        {NAV.map((n) => {
          const active = n.href === "/" ? path === "/" : path.startsWith(n.href);
          return (
            <Link
              key={n.href}
              href={n.href}
              aria-current={active ? "page" : undefined}
              className={`relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${
                active
                  ? "bg-emerald-500/15 font-semibold text-white ring-3 ring-inset ring-emerald-400/30"
                  : "text-slate-300 hover:bg-slate-800/70 hover:text-white"
              }`}
            >
              {active && <span className="absolute inset-y-2 left-0 w-1 rounded-r-full bg-emerald-400" aria-hidden />}
              <span className={`w-4 text-center ${active ? "text-emerald-300" : "text-slate-400"}`}>{n.icon}</span>
              {n.label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto space-y-3">
        <div className="rounded-lg border border-slate-800 bg-slate-900 p-3">
          <div className="text-[11px] uppercase tracking-wide text-slate-400">Organisation</div>
          <div className="mt-1 text-sm font-medium text-white">{COMPANY.name}</div>
          <div className="text-xs text-slate-400">{COMPANY.staff} staff · {COMPANY.location}</div>
          <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-400">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-400" /> Xero: demo data
          </div>
        </div>
        <div className="flex items-center gap-1.5 px-1 text-xs text-slate-400">
          <span>🔒</span> Read-only access · nothing stored
        </div>
      </div>
    </aside>
  );
}

export function MobileTopBar() {
  return (
    <header className="no-print sticky top-0 z-30 flex h-12 items-center gap-2 bg-slate-950 px-4 md:hidden">
      <div className="grid h-7 w-7 place-items-center rounded-md bg-emerald-500 text-sm font-bold text-slate-950">$</div>
      <span className="text-sm font-semibold text-white">AI CFO</span>
      <span className="ml-auto flex items-center gap-1.5 text-[11px] text-slate-400">
        <span className="h-1.5 w-1.5 rounded-full bg-amber-400" /> Demo data
      </span>
    </header>
  );
}

export function MobileTabBar() {
  const path = usePathname();
  return (
    <nav
      aria-label="Primary"
      className="no-print fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      {NAV.map((n) => {
        const active = n.href === "/" ? path === "/" : path.startsWith(n.href);
        return (
          <Link
            key={n.href}
            href={n.href}
            aria-current={active ? "page" : undefined}
            className={`flex min-h-14 flex-col items-center justify-center gap-0.5 px-1 text-[11px] ${active ? "font-semibold text-emerald-800" : "text-slate-600"}`}
          >
            <span className={`grid h-7 w-12 place-items-center rounded-full text-lg leading-none transition ${active ? "bg-emerald-100" : ""}`}>{n.icon}</span>
            <span className="truncate">{n.short}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function PageHeader({ title, subtitle, right }: { title: string; subtitle?: string; right?: React.ReactNode }) {
  return (
    <>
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
