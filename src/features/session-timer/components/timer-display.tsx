"use client";

import { useTranslations } from "next-intl";
import { formatDurationClock } from "@/core/domain/duration";
import { cn } from "@/lib/utils";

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
  extraAdded,
}: {
  blockName: string;
  color: string;
  remainingSeconds: number;
  totalSeconds: number;
  nextBlockName: string | null;
  isPaused?: boolean;
  /** Tiempo que se acaba de añadir a la fase: se enseña un momento como
   * chapa sobre el reloj, y el anillo da un pequeño latido. */
  extraAdded?: { id: number; minutes: number } | null;
}) {
  const t = useTranslations("TimerDisplay");
  const shownSeconds = Math.ceil(remainingSeconds);
  // En la recta final el tiempo late una vez por segundo: se nota de reojo,
  // sin tener que estar leyendo el reloj.
  const finalStretch = !isPaused && shownSeconds > 0 && shownSeconds <= 10;
  const fraction = totalSeconds > 0 ? Math.min(1, Math.max(0, remainingSeconds / totalSeconds)) : 0;

  return (
    <div className="flex flex-col items-center gap-6 text-center">
      <div className="flex items-center gap-2 px-2">
        <span
          className="size-3 shrink-0 rounded-full ring-2 ring-white/60"
          style={{ backgroundColor: color }}
          aria-hidden
        />
        <h1 className="text-3xl font-extrabold tracking-tight">{blockName}</h1>
      </div>

      <div
        className={cn(
          extraAdded && "fm-pop-soft",
          "relative grid size-72 place-items-center rounded-full border border-white/35 bg-white/12 shadow-[inset_0_1px_0_rgba(255,255,255,0.5),0_30px_60px_-30px_rgba(0,0,0,0.6)] backdrop-blur-md sm:size-80",
        )}
      >
        {!isPaused && (
          <span
            aria-hidden
            className="fm-halo absolute inset-0 -z-10 rounded-full bg-white/25 blur-2xl"
          />
        )}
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
        {extraAdded && (
          <span
            role="status"
            className="fm-pop-in absolute top-[18%] rounded-full bg-white px-3 py-1 text-xs font-bold text-[oklch(0.38_0.09_183)] shadow-[0_10px_24px_-12px_rgba(0,0,0,0.5)]"
          >
            {t("extraAdded", { minutes: extraAdded.minutes })}
          </span>
        )}
        <div className="flex flex-col items-center gap-2">
          <span
            key={finalStretch ? shownSeconds : "clock"}
            className={cn(
              "text-6xl font-extrabold tracking-tight tabular-nums sm:text-7xl",
              finalStretch && "fm-tick",
              isPaused && "fm-blink",
            )}
            aria-live="off"
          >
            {formatDurationClock(shownSeconds)}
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
