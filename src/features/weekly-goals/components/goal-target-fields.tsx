"use client";

import { useLocale, useTranslations } from "next-intl";
import { Minus, Plus } from "lucide-react";
import { GlassSegmented } from "@/components/ui/glass-segmented";
import { Label } from "@/components/ui/label";
import { formatDurationShort } from "@/core/domain/duration";
import { MAX_WEEKLY_GOAL_HOURS, parseWeeklyGoalHours } from "@/core/domain/weekly-goal";
import { cn } from "@/lib/utils";

const DAY_OPTIONS = [1, 2, 3, 4, 5, 6, 7].map((value) => ({ value, label: String(value) }));
const HOUR_PRESETS = [3, 5, 7, 10, 15];
const MIN_STEP_HOURS = 0.5;
const STEP_BUTTON =
  "bg-card focus-visible:ring-ring/50 flex size-11 shrink-0 items-center justify-center rounded-full shadow-xs transition-transform focus-visible:ring-3 focus-visible:outline-none active:scale-90 disabled:opacity-40";

/** Días y horas de un objetivo semanal (personal o de grupo).
 *
 * Los días son botones: antes eran un número que se corregía en cada
 * pulsación, y al borrar "5" para escribir "3" el campo se volvía "1" y
 * acababa en "13" → 7. Las horas se guardan como texto tal cual se escriben
 * y solo se interpretan al guardar, por lo mismo ("0.5" + "3" = "0.53").
 * Se pueden escribir, subir o bajar de hora en hora, o elegir de un toque. */
export function GoalTargetFields({
  idPrefix,
  days,
  onDaysChange,
  hoursText,
  onHoursTextChange,
  daysLabel,
  hoursLabel,
}: {
  idPrefix: string;
  days: number;
  onDaysChange: (days: number) => void;
  hoursText: string;
  onHoursTextChange: (text: string) => void;
  daysLabel: string;
  hoursLabel: string;
}) {
  const t = useTranslations("WeeklyGoal.form");
  const locale = useLocale();
  const hours = parseWeeklyGoalHours(hoursText);
  const hoursInvalid = hoursText.trim() !== "" && hours === null;

  // De hora en hora y a horas enteras (1,5 sube a 2 y baja a 1); por debajo
  // de una hora solo queda la media.
  function step(direction: 1 | -1) {
    const current = hours ?? 0;
    const next = direction === 1 ? Math.floor(current) + 1 : Math.ceil(current) - 1;
    onHoursTextChange(
      hoursToText(Math.min(MAX_WEEKLY_GOAL_HOURS, Math.max(MIN_STEP_HOURS, next)), locale),
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label id={`${idPrefix}-days-label`}>{daysLabel}</Label>
        <GlassSegmented
          options={DAY_OPTIONS}
          value={days}
          onChange={onDaysChange}
          ariaLabelledBy={`${idPrefix}-days-label`}
          // Siete botones no caben con su ancho mínimo en un móvil estrecho.
          className="w-full [&>button]:min-w-0 [&>button]:px-0"
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${idPrefix}-hours`}>{hoursLabel}</Label>
        <div className="bg-foreground/6 flex items-center gap-2 rounded-full p-1">
          <button
            type="button"
            aria-label={t("hoursLess")}
            disabled={hours === null || hours <= MIN_STEP_HOURS}
            onClick={() => step(-1)}
            className={STEP_BUTTON}
          >
            <Minus className="size-4" aria-hidden />
          </button>
          <div className="flex min-w-0 flex-1 items-baseline justify-center gap-1">
            <input
              id={`${idPrefix}-hours`}
              type="text"
              inputMode="decimal"
              autoComplete="off"
              maxLength={6}
              className="focus-visible:ring-ring/50 aria-invalid:text-destructive max-w-full rounded-xl bg-transparent text-center text-3xl leading-tight font-extrabold tracking-tight tabular-nums focus-visible:ring-3 focus-visible:outline-none"
              // Tan ancho como lo escrito, para que la "h" quede pegada.
              style={{ width: `${Math.max(2, hoursText.length) + 0.5}ch` }}
              value={hoursText}
              aria-invalid={hoursInvalid || undefined}
              aria-describedby={`${idPrefix}-hours-hint`}
              onChange={(event) => onHoursTextChange(event.target.value)}
            />
            <span className="text-muted-foreground text-base font-bold" aria-hidden>
              h
            </span>
          </div>
          <button
            type="button"
            aria-label={t("hoursMore")}
            disabled={hours !== null && hours >= MAX_WEEKLY_GOAL_HOURS}
            onClick={() => step(1)}
            className={STEP_BUTTON}
          >
            <Plus className="size-4" aria-hidden />
          </button>
        </div>
        <div className="flex gap-1.5">
          {HOUR_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              aria-pressed={hours === preset}
              onClick={() => onHoursTextChange(hoursToText(preset, locale))}
              className={cn(
                "focus-visible:ring-ring/50 h-9 min-w-0 flex-1 rounded-full border text-[13px] font-bold tabular-nums transition-[transform,background-color,color] focus-visible:ring-3 focus-visible:outline-none active:scale-95",
                hours === preset
                  ? "bg-foreground text-background border-transparent"
                  : "border-foreground/15 text-foreground/80 hover:bg-foreground/5",
              )}
            >
              {preset} h
            </button>
          ))}
        </div>
        <span
          id={`${idPrefix}-hours-hint`}
          className={hoursInvalid ? "text-destructive text-xs" : "text-muted-foreground text-xs"}
        >
          {hoursInvalid
            ? t("hoursInvalid")
            : hours === null
              ? t("hoursHint")
              : t("perDay", { time: formatDurationShort(Math.round((hours * 60) / days) * 60) })}
        </span>
      </div>
    </div>
  );
}

/** Horas guardadas → texto del campo, con la coma decimal si toca. */
export function hoursToText(hours: number, locale: string): string {
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 2, useGrouping: false }).format(
    hours,
  );
}
