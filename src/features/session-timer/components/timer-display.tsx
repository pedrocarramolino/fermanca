"use client";

import { useTranslations } from "next-intl";
import { formatDurationClock } from "@/core/domain/duration";

const RADIUS = 46;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/**
 * Reloj de la fase en marcha (rediseño "Cristal"): un círculo de vidrio con
 * un anillo que se vacía según pasa el tiempo. `totalSeconds` es la
 * duración de la fase con el tiempo añadido ya sumado (ver
 * useSessionRuntime), así que el anillo nunca se pasa de lleno.
 */
export function TimerDisplay({
  blockName,
  color,
  remainingSeconds,
  totalSeconds,
  nextBlockName,
  isPaused,
}: {
  blockName: string;
  color: string;
  remainingSeconds: number;
  totalSeconds: number;
  nextBlockName: string | null;
  isPaused?: boolean;
}) {
  const t = useTranslations("TimerDisplay");
  const fraction = totalSeconds > 0 ? Math.min(1, Math.max(0, remainingSeconds / totalSeconds)) : 0;

  return (
    <div className="flex flex-col items-center gap-6 text-center">
      <div className="flex items-center gap-2">
        <span
          className="size-3 shrink-0 rounded-full ring-2 ring-white/60"
          style={{ backgroundColor: color }}
          aria-hidden
        />
        <h1 className="text-3xl font-extrabold tracking-tight">{blockName}</h1>
      </div>

      <div className="relative grid size-72 place-items-center rounded-full border border-white/35 bg-white/12 shadow-[inset_0_1px_0_rgba(255,255,255,0.5),0_30px_60px_-30px_rgba(0,0,0,0.6)] backdrop-blur-md sm:size-80">
        <svg
          viewBox="0 0 100 100"
          className="absolute -inset-2 size-[calc(100%+1rem)] -rotate-90"
          aria-hidden
        >
          <circle
            cx="50"
            cy="50"
            r={RADIUS}
            fill="none"
            stroke="rgba(255,255,255,0.18)"
            strokeWidth="2.2"
          />
          <circle
            cx="50"
            cy="50"
            r={RADIUS}
            fill="none"
            stroke="white"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={CIRCUMFERENCE * (1 - fraction)}
            // Al entrar en la sesión el anillo se dibuja desde cero.
            style={{ "--ring-len": CIRCUMFERENCE } as React.CSSProperties}
            className="fm-ring-draw transition-[stroke-dashoffset] duration-1000 ease-linear"
          />
        </svg>
        <div className="flex flex-col items-center gap-2">
          <span
            className="text-6xl font-extrabold tracking-tight tabular-nums sm:text-7xl"
            aria-live="off"
          >
            {formatDurationClock(Math.ceil(remainingSeconds))}
          </span>
          <p className="min-h-5 px-6 text-sm text-white/80">
            {isPaused
              ? t("paused")
              : nextBlockName
                ? t("next", { name: nextBlockName })
                : t("lastBlock")}
          </p>
        </div>
      </div>
    </div>
  );
}
