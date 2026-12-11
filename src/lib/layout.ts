// Dashboard layout: which order the sections and KPI cards appear in, and how wide each section is.
// Pure and framework-free so it can be unit tested. Saved per browser in localStorage.

export const SECTION_IDS = ["banner", "kpis", "revenue", "cash", "alerts", "debtors"] as const;
export const KPI_IDS = ["revenue", "margin", "profit", "cash", "receivables", "debtorDays"] as const;
export const WIDTHS = ["narrow", "wide", "full"] as const;

export type SectionId = (typeof SECTION_IDS)[number];
export type KpiId = (typeof KPI_IDS)[number];
export type Width = (typeof WIDTHS)[number];

export type Layout = {
  sections: SectionId[];
  widths: Record<SectionId, Width>;
  kpis: KpiId[];
};

export const STORAGE_KEY = "ai-cfo:dashboard-layout:v1";

export const SECTION_NAMES: Record<SectionId, string> = {
  banner: "CFO's take",
  kpis: "Key numbers",
  revenue: "Revenue chart",
  cash: "Cash chart",
  alerts: "Health alerts",
  debtors: "Who owes you money",
};

export const KPI_NAMES: Record<KpiId, string> = {
  revenue: "Revenue",
  margin: "Gross margin",
  profit: "Net profit",
  cash: "Cash in bank",
  receivables: "Receivables",
  debtorDays: "Debtor days",
};

export const DEFAULT_LAYOUT: Layout = {
  sections: [...SECTION_IDS],
  widths: { banner: "full", kpis: "full", revenue: "wide", cash: "narrow", alerts: "wide", debtors: "narrow" },
  kpis: [...KPI_IDS],
};

/** Next width when the user clicks the width toggle. */
export const nextWidth = (w: Width): Width => WIDTHS[(WIDTHS.indexOf(w) + 1) % WIDTHS.length];

/** Keep known ids once each, in saved order, then append any ids the save is missing. */
function normalizeOrder<T extends string>(saved: unknown, all: readonly T[]): T[] {
  if (!Array.isArray(saved)) return [...all];
  const seen = new Set<T>();
  for (const id of saved) if ((all as readonly unknown[]).includes(id)) seen.add(id as T);
  for (const id of all) seen.add(id);
  return [...seen];
}

/** Turn whatever was in storage (possibly old, hand-edited or garbage) into a valid layout. */
export function normalizeLayout(saved: unknown): Layout {
  if (!saved || typeof saved !== "object") return structuredClone(DEFAULT_LAYOUT);
  const s = saved as Partial<Record<keyof Layout, unknown>>;
  const w = (s.widths && typeof s.widths === "object" ? s.widths : {}) as Record<string, unknown>;
  const widths = { ...DEFAULT_LAYOUT.widths };
  for (const id of SECTION_IDS) if ((WIDTHS as readonly unknown[]).includes(w[id])) widths[id] = w[id] as Width;
  return {
    sections: normalizeOrder(s.sections, SECTION_IDS),
    widths,
    kpis: normalizeOrder(s.kpis, KPI_IDS),
  };
}

/** Parse the raw localStorage string. */
export function parseLayout(raw: string | null): Layout {
  if (!raw) return structuredClone(DEFAULT_LAYOUT);
  try {
    return normalizeLayout(JSON.parse(raw));
  } catch {
    return structuredClone(DEFAULT_LAYOUT);
  }
}
