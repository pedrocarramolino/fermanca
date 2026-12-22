"use client";

import { ArrowRight, Check, Flag } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { PhaseStatusPicker } from "@/features/probespiel/components/phase-status-picker";
import { AddPhaseButton } from "@/features/session-timer/components/add-phase-button";
import { RemainingPhasesList } from "@/features/session-timer/components/remaining-phases-list";
import {
  SESSION_GLASS_PANEL,
  SESSION_PRIMARY_PILL,
} from "@/features/session-timer/components/session-glass";
import type { RuntimeBlockInput } from "@/features/session-timer/hooks/use-session-runtime";

const EXTRA_MINUTES = [5, 10, 15] as const;

/**
 * Fin de fase, rediseño "Cristal": un panel de vidrio con la fase recién
 * terminada (con su check), la siguiente en grande y la píldora blanca para
 * seguir. Debajo, añadir tiempo (control segmentado), añadir una fase y las
 * que quedan.
 */
export function PhaseCompleteCard({
  completedBlock,
  nextBlock,
  remainingBlocks,
  onConfirm,
  onAddTime,
  onAddPhase,
  onReorderPhases,
  onRemovePhase,
}: {
  completedBlock: RuntimeBlockInput;
  nextBlock: RuntimeBlockInput | null;
  remainingBlocks: RuntimeBlockInput[];
  onConfirm: () => void;
  onAddTime: (seconds: number) => void;
  onAddPhase: (input: {
    categoryId: string;
    name: string;
    color: string;
    plannedDurationSeconds: number;
    beforeBlockId: string | null;
  }) => Promise<void>;
  onReorderPhases: (orderedBlockIds: string[]) => void;
  onRemovePhase: (blockId: string) => void;
}) {
  const t = useTranslations("PhaseComplete");

  return (
    <div
      role="status"
      aria-live="polite"
      className="motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-3 flex w-full flex-col items-center gap-5 text-center motion-safe:duration-300"
    >
      <div className={cn(SESSION_GLASS_PANEL, "flex w-full flex-col items-center gap-5 p-6")}>
        <div className="flex flex-col items-center gap-2">
          <span className="fm-pop-in grid size-12 place-items-center rounded-full bg-white text-[oklch(0.42_0.09_183)] shadow-[0_10px_24px_-10px_rgba(0,0,0,0.5)]">
            <Check className="size-6" strokeWidth={3} aria-hidden />
          </span>
          <p className="text-sm text-white/80">{t("completed", { name: completedBlock.name })}</p>
        </div>

        {nextBlock ? (
          <div className="flex flex-col items-center gap-1.5">
            <p className="text-xs font-semibold tracking-[0.14em] text-white/70 uppercase">
              {t("next")}
            </p>
            <div className="flex items-center gap-2.5">
              <span
                className="size-3.5 shrink-0 rounded-full ring-2 ring-white/60"
                style={{ backgroundColor: nextBlock.color }}
                aria-hidden
              />
              <p className="text-3xl leading-tight font-extrabold tracking-tight text-balance">
                {nextBlock.name}
              </p>
            </div>
          </div>
        ) : (
          <p className="text-3xl leading-tight font-extrabold tracking-tight text-balance">
            {t("lastPhaseCompleted")}
          </p>
        )}

        <Button
          type="button"
          size="lg"
          className={cn(SESSION_PRIMARY_PILL, "w-full gap-2")}
          onClick={onConfirm}
        >
          {nextBlock ? t("nextPhase") : t("finishSession")}
          {nextBlock ? <ArrowRight className="size-5" /> : <Flag className="size-5" />}
        </Button>

        {completedBlock.soloId && (
          <PhaseStatusPicker key={completedBlock.id} soloId={completedBlock.soloId} />
        )}
      </div>

      <div className="flex w-full flex-col items-center gap-2">
        <p className="text-xs text-white/75">
          {t("addTimeQuestion", { name: completedBlock.name })}
        </p>
        <div
          role="group"
          aria-label={t("addTimeQuestion", { name: completedBlock.name })}
          className="flex w-full rounded-full bg-white/10 p-1 ring-1 ring-white/20 backdrop-blur-md"
        >
          {EXTRA_MINUTES.map((minutes) => (
            <button
              key={minutes}
              type="button"
              onClick={() => onAddTime(minutes * 60)}
              className="h-10 flex-1 rounded-full text-sm font-semibold text-white transition-colors hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:outline-none active:scale-[0.97] active:bg-white/25"
            >
              +{minutes} min
            </button>
          ))}
        </div>
      </div>

      <AddPhaseButton onAdd={onAddPhase} />

      <RemainingPhasesList
        blocks={remainingBlocks}
        onReorder={onReorderPhases}
        onRemove={onRemovePhase}
      />
    </div>
  );
}
