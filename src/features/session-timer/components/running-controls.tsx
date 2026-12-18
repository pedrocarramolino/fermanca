"use client";

import { Gauge, Pause, Play, SkipForward } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  SESSION_GLASS_PILL,
  SESSION_PRIMARY_PILL,
} from "@/features/session-timer/components/session-glass";

/**
 * Los mandos con la fase corriendo: pausar/reanudar en un botón redondo de
 * vidrio y "Terminar fase" como píldora blanca, la acción principal. Debajo,
 * el acceso al metrónomo como un chip de vidrio.
 */
export function RunningControls({
  isPaused,
  onTogglePause,
  onFinishPhase,
  showMetronomeButton,
  onOpenMetronome,
}: {
  isPaused: boolean;
  onTogglePause: () => void;
  onFinishPhase: () => void;
  showMetronomeButton: boolean;
  onOpenMetronome: () => void;
}) {
  const t = useTranslations("SessionRunner");

  return (
    <div className="flex w-full flex-col items-center gap-4">
      <div className="flex w-full items-center gap-3">
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label={isPaused ? t("resume") : t("pause")}
          className={cn(SESSION_GLASS_PILL, "size-14 shrink-0")}
          onClick={onTogglePause}
        >
          {isPaused ? (
            <Play className="size-6 fill-current" />
          ) : (
            <Pause className="size-6 fill-current" />
          )}
        </Button>
        <Button
          type="button"
          size="lg"
          className={cn(SESSION_PRIMARY_PILL, "flex-1 gap-2")}
          onClick={onFinishPhase}
        >
          <SkipForward className="size-5 fill-current" />
          {t("finishPhaseNow")}
        </Button>
      </div>
      {showMetronomeButton && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className={cn(SESSION_GLASS_PILL, "h-9 gap-1.5 px-4")}
          onClick={onOpenMetronome}
        >
          <Gauge className="size-4" />
          {t("metronome")}
        </Button>
      )}
    </div>
  );
}
