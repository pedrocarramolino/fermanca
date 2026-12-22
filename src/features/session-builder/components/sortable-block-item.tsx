"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useTranslations } from "next-intl";
import { GripVertical, Minus, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { DraftBlock } from "@/features/session-builder/hooks/use-session-draft";

/** Lo que suma o resta cada toque de − / +, y el mínimo de una fase. */
export const BLOCK_STEP_SECONDS = 5 * 60;
const MIN_BLOCK_SECONDS = 5 * 60;
const MAX_BLOCK_SECONDS = 240 * 60;

export function SortableBlockItem({
  block,
  onRemove,
  onDurationChange,
}: {
  block: DraftBlock;
  onRemove: (localId: string) => void;
  onDurationChange: (localId: string, durationSeconds: number) => void;
}) {
  const t = useTranslations("BlockList");
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: block.localId,
  });
  const minutes = Math.round(block.durationSeconds / 60);

  function step(direction: 1 | -1) {
    // Redondea al múltiplo de 5 más cercano en la dirección del toque: una
    // fase de 12 min pasa a 15 o a 10, no a 17 o 7.
    const current = block.durationSeconds;
    const next =
      direction === 1
        ? Math.floor(current / BLOCK_STEP_SECONDS) * BLOCK_STEP_SECONDS + BLOCK_STEP_SECONDS
        : Math.ceil(current / BLOCK_STEP_SECONDS) * BLOCK_STEP_SECONDS - BLOCK_STEP_SECONDS;
    onDurationChange(block.localId, Math.min(MAX_BLOCK_SECONDS, Math.max(MIN_BLOCK_SECONDS, next)));
  }

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className="border-foreground/8 data-[dragging]:bg-card relative flex items-center gap-2 border-t py-2.5 first:border-t-0 data-[dragging]:z-10 data-[dragging]:rounded-2xl data-[dragging]:shadow-lg"
      data-dragging={isDragging || undefined}
    >
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label={t("reorder", { name: block.name })}
        className="text-muted-foreground hover:text-foreground -ml-1.5 cursor-grab touch-none active:cursor-grabbing"
        {...attributes}
        {...listeners}
      >
        <GripVertical className="size-4" />
      </Button>

      <span
        className="size-2.5 shrink-0 rounded-full"
        style={{ backgroundColor: block.color }}
        aria-hidden
      />

      <span className="min-w-0 flex-1 truncate text-[15px] font-bold">{block.name}</span>

      <div className="bg-foreground/6 flex shrink-0 items-center gap-0.5 rounded-full p-0.5">
        <button
          type="button"
          aria-label={t("less", { name: block.name })}
          disabled={block.durationSeconds <= MIN_BLOCK_SECONDS}
          onClick={() => step(-1)}
          className="bg-card focus-visible:ring-ring/50 flex size-7 items-center justify-center rounded-full shadow-xs transition-transform focus-visible:ring-3 focus-visible:outline-none active:scale-90 disabled:opacity-40"
        >
          <Minus className="size-3.5" aria-hidden />
        </button>
        <span
          key={minutes}
          className="fm-pop-in min-w-10 text-center text-sm font-extrabold tabular-nums"
          aria-live="polite"
        >
          {minutes}′
        </span>
        <button
          type="button"
          aria-label={t("more", { name: block.name })}
          disabled={block.durationSeconds >= MAX_BLOCK_SECONDS}
          onClick={() => step(1)}
          className="bg-card focus-visible:ring-ring/50 flex size-7 items-center justify-center rounded-full shadow-xs transition-transform focus-visible:ring-3 focus-visible:outline-none active:scale-90 disabled:opacity-40"
        >
          <Plus className="size-3.5" aria-hidden />
        </button>
      </div>

      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        className="text-muted-foreground -mr-1.5"
        aria-label={t("remove", { name: block.name })}
        onClick={() => onRemove(block.localId)}
      >
        <X className="size-4" />
      </Button>
    </li>
  );
}
