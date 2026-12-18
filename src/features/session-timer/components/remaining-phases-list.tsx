"use client";

import { useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { useTranslations } from "next-intl";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ChevronDown, GripVertical, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { formatDurationShort } from "@/core/domain/duration";
import type { RuntimeBlockInput } from "@/features/session-timer/hooks/use-session-runtime";

// Distancia de arrastre horizontal (px) a partir de la cual soltar borra la
// fase — por debajo, el gesto se cancela y la fila vuelve a su sitio.
const DELETE_THRESHOLD_PX = 96;
// Umbral (px) para decidir si el gesto es un swipe horizontal o un scroll
// vertical normal de la página — por debajo de esto no se toca nada.
const DIRECTION_LOCK_PX = 8;

function SortablePhaseItem({
  block,
  onRemove,
}: {
  block: RuntimeBlockInput;
  onRemove: (blockId: string) => void;
}) {
  const t = useTranslations("RemainingPhases");
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: block.id,
  });

  const [offsetX, setOffsetX] = useState(0);
  const [isSwiping, setIsSwiping] = useState(false);
  const offsetXRef = useRef(0);
  const dragRef = useRef<{
    startX: number;
    startY: number;
    pointerId: number;
    locked: boolean;
  } | null>(null);

  function handlePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    dragRef.current = {
      startX: event.clientX,
      startY: event.clientY,
      pointerId: event.pointerId,
      locked: false,
    };
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag) return;
    const deltaX = event.clientX - drag.startX;
    const deltaY = event.clientY - drag.startY;

    if (!drag.locked) {
      if (Math.abs(deltaX) < DIRECTION_LOCK_PX && Math.abs(deltaY) < DIRECTION_LOCK_PX) return;
      if (Math.abs(deltaY) > Math.abs(deltaX)) {
        // El gesto es más vertical que horizontal — es un scroll de página,
        // no un swipe: se deja de seguir este puntero.
        dragRef.current = null;
        return;
      }
      drag.locked = true;
      event.currentTarget.setPointerCapture(drag.pointerId);
      setIsSwiping(true);
    }

    event.preventDefault();
    offsetXRef.current = deltaX;
    setOffsetX(deltaX);
  }

  function endSwipe() {
    const drag = dragRef.current;
    dragRef.current = null;
    setIsSwiping(false);
    if (!drag?.locked) {
      offsetXRef.current = 0;
      setOffsetX(0);
      return;
    }

    if (Math.abs(offsetXRef.current) > DELETE_THRESHOLD_PX) {
      const direction = offsetXRef.current > 0 ? 1 : -1;
      setOffsetX(direction * 400);
      window.setTimeout(() => onRemove(block.id), 150);
    } else {
      offsetXRef.current = 0;
      setOffsetX(0);
    }
  }

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className="relative flex items-stretch overflow-hidden rounded-2xl bg-white/10 text-sm text-white ring-1 ring-white/15 backdrop-blur-md"
      data-dragging={isDragging || undefined}
    >
      <button
        type="button"
        aria-label={t("reorder", { name: block.name })}
        className="flex shrink-0 cursor-grab touch-none items-center pl-2.5 text-white/60 hover:text-white active:cursor-grabbing"
        {...attributes}
        {...listeners}
      >
        <GripVertical className="size-4" />
      </button>

      <div className="relative min-w-0 flex-1">
        {/* La capa roja de "eliminar" solo existe mientras se desliza: así
            la fila puede ser de vidrio translúcido como el resto de la
            sesión sin que se transparente el rojo por debajo. Se va
            encendiendo según se acerca al umbral de borrado. */}
        {offsetX !== 0 && (
          <div
            aria-hidden
            className="bg-destructive text-destructive-foreground absolute inset-0 flex items-center justify-center gap-2 font-medium"
            style={{ opacity: Math.min(1, Math.abs(offsetX) / DELETE_THRESHOLD_PX) }}
          >
            <Trash2 className="size-4" />
            {t("deleteLabel")}
          </div>
        )}

        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={endSwipe}
          onPointerCancel={endSwipe}
          style={{
            transform: `translateX(${offsetX}px)`,
            transition: isSwiping ? "none" : "transform 200ms ease-out",
          }}
          className={cn(
            "relative flex touch-pan-y items-center gap-2 py-3 pr-2.5 pl-2 select-none",
            // Solo mientras se desliza, para tapar la capa roja de debajo.
            offsetX !== 0 && "bg-[oklch(0.4_0.075_184)]",
          )}
        >
          <span
            className="size-2.5 shrink-0 rounded-full"
            style={{ backgroundColor: block.color }}
            aria-hidden
          />

          <span className="min-w-0 flex-1 truncate font-medium">{block.name}</span>

          <span className="shrink-0 font-mono text-xs text-white/70 tabular-nums">
            {formatDurationShort(block.plannedDurationSeconds)}
          </span>

          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={t("remove", { name: block.name })}
            onClick={() => onRemove(block.id)}
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
      </div>
    </li>
  );
}

/**
 * Cola de fases pendientes tras la que se acaba de completar, arrastrable
 * para reordenar — mismo patrón que BlockList en la pantalla de inicio
 * (añadir siempre deja la fase al final, arrastrar la coloca donde haga
 * falta), para que la experiencia sea la misma en los dos sitios. Cada fila
 * también se puede deslizar a izquierda o derecha para eliminarla (como en
 * iOS), con un botón de papelera siempre visible como alternativa accesible
 * para quien no pueda o no quiera hacer el gesto.
 */
export function RemainingPhasesList({
  blocks,
  onReorder,
  onRemove,
}: {
  blocks: RuntimeBlockInput[];
  onReorder: (orderedBlockIds: string[]) => void;
  onRemove: (blockId: string) => void;
}) {
  const t = useTranslations("RemainingPhases");
  // Colapsada por defecto: en la pantalla de fin de fase el foco es "siguiente
  // fase" / "más tiempo", no reordenar — se despliega solo si se pide.
  const [expanded, setExpanded] = useState(false);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = blocks.findIndex((block) => block.id === active.id);
    const newIndex = blocks.findIndex((block) => block.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;

    onReorder(arrayMove(blocks, oldIndex, newIndex).map((block) => block.id));
  }

  if (blocks.length === 0) return null;

  return (
    <div className="flex w-full flex-col gap-2 text-left">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        className="flex w-full items-center justify-center gap-1 rounded-full p-1.5 text-xs font-semibold text-white/75 hover:text-white focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:outline-none"
      >
        {t("title")}
        <ChevronDown
          className={cn("size-3.5 motion-safe:transition-transform", expanded && "rotate-180")}
        />
      </button>
      {expanded && (
        <DndContext
          id="remaining-phases"
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={blocks.map((block) => block.id)}
            strategy={verticalListSortingStrategy}
          >
            <ul className="flex flex-col gap-1.5">
              {blocks.map((block) => (
                <SortablePhaseItem key={block.id} block={block} onRemove={onRemove} />
              ))}
            </ul>
          </SortableContext>
        </DndContext>
      )}
    </div>
  );
}
