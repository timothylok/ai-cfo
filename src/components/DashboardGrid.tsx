"use client";
import { type ReactNode } from "react";
import {
  closestCenter, DndContext, KeyboardSensor, PointerSensor, TouchSensor, useSensor, useSensors,
  type Announcements, type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove, rectSortingStrategy, SortableContext, sortableKeyboardCoordinates, useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useDashboardLayout } from "./useDashboardLayout";
import { KPI_NAMES, nextWidth, SECTION_NAMES, type KpiId, type SectionId, type Width } from "@/lib/layout";

// Literal class names so Tailwind generates them. Below lg everything is one full-width column.
const SPAN: Record<Width, string> = { narrow: "lg:col-span-2", wide: "lg:col-span-4", full: "lg:col-span-6" };
const WIDTH_LABEL: Record<Width, string> = { narrow: "narrow", wide: "wide", full: "full width" };

function useDndSensors() {
  return useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 6 } }), // long-press so scrolling still works
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
}

function announcements(names: Record<string, string>): Announcements {
  const n = (id: string | number) => names[String(id)] ?? String(id);
  return {
    onDragStart: ({ active }) => `Picked up ${n(active.id)}.`,
    onDragOver: ({ active, over }) => (over ? `${n(active.id)} is over ${n(over.id)}.` : `${n(active.id)} is no longer over a drop position.`),
    onDragEnd: ({ active, over }) => (over ? `${n(active.id)} was moved to the position of ${n(over.id)}.` : `${n(active.id)} was dropped.`),
    onDragCancel: ({ active }) => `Moving ${n(active.id)} was cancelled.`,
  };
}

function GripIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden className={className}>
      {[3, 8, 13].flatMap((y) => [5.5, 10.5].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.4" />))}
    </svg>
  );
}

const controlBtn =
  "flex items-center justify-center rounded-md border border-slate-200 bg-white/95 text-slate-500 shadow-sm hover:bg-slate-50 hover:text-slate-800 focus-visible:outline-2 focus-visible:outline-emerald-500";

function SortableSection({ id, width, onWidth, children }: { id: SectionId; width: Width; onWidth: () => void; children: ReactNode }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id });
  return (
    <section
      ref={setNodeRef}
      aria-label={SECTION_NAMES[id]}
      // Translate only: sections differ in size, so scaling would distort them mid-drag.
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`group/section relative min-w-0 ${SPAN[width]} ${isDragging ? "z-20 opacity-80 shadow-xl ring-2 ring-emerald-400 rounded-xl" : ""}`}
    >
      <div className="absolute -top-3 right-2 z-10 flex gap-1 opacity-100 transition-opacity lg:opacity-0 lg:group-hover/section:opacity-100 lg:group-focus-within/section:opacity-100">
        <button
          type="button"
          onClick={onWidth}
          className={`${controlBtn} hidden h-7 px-2 text-[11px] font-medium lg:flex`}
          aria-label={`Change width of ${SECTION_NAMES[id]}, currently ${WIDTH_LABEL[width]}`}
          title="Change width"
        >
          ⇔ {WIDTH_LABEL[width]}
        </button>
        <button
          type="button"
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          className={`${controlBtn} h-7 w-7 cursor-grab touch-none active:cursor-grabbing`}
          aria-label={`Move ${SECTION_NAMES[id]}`}
          title="Drag to move"
        >
          <GripIcon />
        </button>
      </div>
      {children}
    </section>
  );
}

function SortableKpi({ id, children }: { id: KpiId; children: ReactNode }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id });
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`group/kpi relative min-w-0 ${isDragging ? "z-20 rounded-xl opacity-80 shadow-lg ring-2 ring-emerald-400" : ""}`}
    >
      <button
        type="button"
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        className="absolute bottom-1.5 right-1.5 z-10 flex h-6 w-6 cursor-grab touch-none items-center justify-center rounded text-slate-400 opacity-100 hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-emerald-500 active:cursor-grabbing lg:opacity-0 lg:group-hover/kpi:opacity-100 lg:focus-visible:opacity-100"
        aria-label={`Move ${KPI_NAMES[id]} card`}
        title="Drag to move"
      >
        <GripIcon className="h-3.5 w-3.5" />
      </button>
      {children}
    </div>
  );
}

function KpiStrip({ order, cards, onReorder }: { order: KpiId[]; cards: Record<KpiId, ReactNode>; onReorder: (next: KpiId[]) => void }) {
  const sensors = useDndSensors();
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    onReorder(arrayMove(order, order.indexOf(active.id as KpiId), order.indexOf(over.id as KpiId)));
  };
  // Separate DndContext: KPI cards can only be reordered among themselves.
  return (
    <DndContext id="kpi-dnd" sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd} accessibility={{ announcements: announcements(KPI_NAMES) }}>
      <SortableContext items={order} strategy={rectSortingStrategy}>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-6">
          {order.map((id) => (
            <SortableKpi key={id} id={id}>{cards[id]}</SortableKpi>
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
}

export function DashboardGrid({
  sections, kpis,
}: { sections: Record<Exclude<SectionId, "kpis">, ReactNode>; kpis: Record<KpiId, ReactNode> }) {
  const { layout, setLayout, reset, isDefault } = useDashboardLayout();
  const sensors = useDndSensors();

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const s = layout.sections;
    setLayout({ ...layout, sections: arrayMove(s, s.indexOf(active.id as SectionId), s.indexOf(over.id as SectionId)) });
  };

  const content = (id: SectionId) =>
    id === "kpis" ? <KpiStrip order={layout.kpis} cards={kpis} onReorder={(k) => setLayout({ ...layout, kpis: k })} /> : sections[id];

  return (
    <>
      <div className="mb-3 flex items-center justify-end gap-3 text-xs text-slate-500">
        <span className="hidden sm:inline">Drag <GripIcon className="inline h-3.5 w-3.5 align-[-2px]" /> to rearrange · saved automatically</span>
        {!isDefault && (
          <button type="button" onClick={reset} className="font-medium text-emerald-700 underline-offset-2 hover:underline">
            Reset layout
          </button>
        )}
      </div>
      <DndContext id="section-dnd" sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd} accessibility={{ announcements: announcements(SECTION_NAMES) }}>
        <SortableContext items={layout.sections} strategy={rectSortingStrategy}>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-6">
            {layout.sections.map((id) => (
              <SortableSection
                key={id}
                id={id}
                width={layout.widths[id]}
                onWidth={() => setLayout({ ...layout, widths: { ...layout.widths, [id]: nextWidth(layout.widths[id]) } })}
              >
                {content(id)}
              </SortableSection>
            ))}
          </div>
        </SortableContext>
      </DndContext>
    </>
  );
}
