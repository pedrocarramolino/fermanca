"use client";

import { Gauge, Pause, Play, SkipForward } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { HoldToConfirmButton } from "@/features/session-timer/components/hold-to-confirm-button";
import {
  SESSION_GLASS_PILL,
  SESSION_PRIMARY_PILL,
} from "@/features/session-timer/components/session-glass";

/**
 * Los mandos con la fase corriendo: pausar/reanudar en un botón redondo de
 * vidrio y "Terminar fase" como píldora blanca que hay que mantener
 * pulsada (ver HoldToConfirmButton), la acción principal. Debajo,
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
            <Play key="play" className="fm-pop-in size-6 fill-current" />
          ) : (
            <Pause key="pause" className="fm-pop-in size-6 fill-current" />
          )}
        </Button>
        {/* Mantener pulsado, no tocar: está pegado a pausar y terminar una
            fase no se deshace. */}
        <HoldToConfirmButton
          onConfirm={onFinishPhase}
          hint={t("holdToFinish")}
          className={cn(SESSION_PRIMARY_PILL, "w-full gap-2 px-4")}
        >
          <SkipForward className="size-5 fill-current" />
          {t("finishPhaseNow")}
        </HoldToConfirmButton>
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
