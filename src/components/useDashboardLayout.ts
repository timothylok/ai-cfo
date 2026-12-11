"use client";
import { useCallback, useSyncExternalStore } from "react";
import { DEFAULT_LAYOUT, parseLayout, STORAGE_KEY, type Layout } from "@/lib/layout";

// localStorage-backed store. The server (and first client render) use DEFAULT_LAYOUT,
// so hydration always matches; the saved layout applies straight after.
const listeners = new Set<() => void>();
let cachedRaw: string | null | undefined;
let cachedLayout: Layout = DEFAULT_LAYOUT;
let memoryOnly = false; // set when storage refuses a write: keep the layout in memory instead

function readRaw(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null; // storage blocked (private mode, policy): use the default layout
  }
}

function getSnapshot(): Layout {
  if (memoryOnly) return cachedLayout;
  const raw = readRaw();
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedLayout = parseLayout(raw);
  }
  return cachedLayout; // same object until storage changes, as useSyncExternalStore requires
}

const getServerSnapshot = () => DEFAULT_LAYOUT;

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY || e.key === null) cb(); // another tab changed the layout
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

function write(layout: Layout | null) {
  try {
    if (layout) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(layout));
    else window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Quota full or storage blocked: keep the change in memory for this page view.
    memoryOnly = true;
    cachedRaw = layout ? JSON.stringify(layout) : null;
    cachedLayout = layout ?? DEFAULT_LAYOUT;
  }
  listeners.forEach((l) => l());
}

export function useDashboardLayout() {
  const layout = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const setLayout = useCallback((next: Layout) => write(next), []); // auto-save on every change
  const reset = useCallback(() => write(null), []);
  const isDefault = JSON.stringify(layout) === JSON.stringify(DEFAULT_LAYOUT);
  return { layout, setLayout, reset, isDefault };
}
