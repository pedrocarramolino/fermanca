"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { formatDurationShort } from "@/core/domain/duration";
import { dayKey } from "@/core/domain/calendar-day";
import { INTL_TAG } from "@/lib/format-date";
import { cn } from "@/lib/utils";
import type { Locale } from "@/core/domain/user-settings";
import type { HeatmapCell } from "@/core/domain/streaks";

const LEVEL_CLASS: Record<HeatmapCell["level"], string> = {
  0: "bg-foreground/8",
  1: "bg-primary/30",
  2: "bg-primary/50",
  3: "bg-primary/75",
  4: "bg-primary",
};
const CELL = "size-3.5 rounded-[4px] md:size-4 lg:size-5";

const keyOf = (cell: HeatmapCell) => dayKey(cell.date);

/**
 * Calendario de actividad. Al tocar un día se lee debajo cuánto se practicó:
 * antes ese dato solo salía al pasar el ratón, así que en el móvil no había
 * forma de verlo.
 */
export function ActivityHeatmap({ weeks, todayKey }: { weeks: HeatmapCell[][]; todayKey: string }) {
  const t = useTranslations("Streaks");
  const intlTag = INTL_TAG[useLocale() as Locale];
  const [selectedKey, setSelectedKey] = useState(todayKey);
  // Las casillas son días del calendario (ver calendar-day.ts): se rotulan
  // en UTC, que es como están guardados.
  const dayFormat = new Intl.DateTimeFormat(intlTag, {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
  const monthFormat = new Intl.DateTimeFormat(intlTag, { month: "short", timeZone: "UTC" });

  const describe = (cell: HeatmapCell) =>
    `${dayFormat.format(cell.date)}: ${cell.seconds > 0 ? formatDurationShort(cell.seconds) : t("noPractice")}`;
  const selected = weeks.flat().find((cell) => keyOf(cell) === selectedKey);

  return (
    <div className="flex flex-col gap-3">
      {/* row-reverse: si no cabe entero, empieza desplazado al final, que es
          donde está hoy, y no en lo de hace seis meses. */}
      <div className="-mx-1 flex [scrollbar-width:none] flex-row-reverse overflow-x-auto px-1 py-1">
        <div className="mr-auto flex gap-1">
          {weeks.map((week, i) => {
            const monday = week[0]!.date;
            return (
              <div
                key={keyOf(week[0]!)}
                className="fm-heat flex flex-col gap-1"
                style={{ "--i": i } as React.CSSProperties}
              >
                <span className="text-muted-foreground h-4 w-0 text-[10px] font-semibold whitespace-nowrap">
                  {monday.getUTCDate() <= 7 ? monthFormat.format(monday) : ""}
                </span>
                {week.map((cell) => {
                  const key = keyOf(cell);
                  // Lo que queda de semana aún no ha pasado: ni cuenta como
                  // "sin práctica" ni se puede consultar.
                  if (key > todayKey) return <span key={key} className={CELL} />;
                  return (
                    <button
                      key={key}
                      type="button"
                      aria-label={describe(cell)}
                      aria-pressed={key === selectedKey}
                      onClick={() => setSelectedKey(key)}
                      className={cn(
                        CELL,
                        LEVEL_CLASS[cell.level],
                        "aria-pressed:ring-foreground/70 focus-visible:ring-ring transition-transform focus-visible:ring-2 focus-visible:outline-none active:scale-90 aria-pressed:scale-110 aria-pressed:ring-2",
                      )}
                    />
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <p className="text-sm font-bold" aria-live="polite">
          {selected && (
            <span key={selectedKey} className="fm-pop-soft inline-block">
              {describe(selected)}
            </span>
          )}
        </p>
        <div className="text-muted-foreground flex items-center gap-1 text-[11px] font-semibold">
          <span>{t("less")}</span>
          {([0, 1, 2, 3, 4] as const).map((level) => (
            <span key={level} className={`size-3 rounded-[4px] ${LEVEL_CLASS[level]}`} />
          ))}
          <span>{t("more")}</span>
        </div>
      </div>
    </div>
  );
}
