"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Flame, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { formatDurationShort } from "@/core/domain/duration";
import { useCountUp } from "@/hooks/use-count-up";
import { getYearRecap, type YearRecap } from "@/features/monthly-recap/application/actions";

function seenKey(year: number) {
  return `fermanca:new-year:${year}`;
}

/** El año que se despide si hoy (hora local) es 31 de diciembre o 1 de
 * enero; null cualquier otro día. */
function farewellYear(now: Date): number | null {
  if (now.getMonth() === 11 && now.getDate() === 31) return now.getFullYear();
  if (now.getMonth() === 0 && now.getDate() === 1) return now.getFullYear() - 1;
  return null;
}

/**
 * Felicitación de Año Nuevo de Pedro y Alejandro, el 31 de diciembre y el
 * 1 de enero: el año de práctica de cada uno (si practicó) y un abrazo del
 * equipo. Es adonde lleva el aviso programado del 31 (ver la migración
 * scheduled_broadcasts). Una vez por año y dispositivo.
 */
export function NewYearDialog({ onResolved }: { onResolved: (shown: boolean) => void }) {
  const t = useTranslations("NewYear");
  const [recap, setRecap] = useState<YearRecap | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const year = farewellYear(new Date());
    let seen = year === null;
    if (year !== null) {
      try {
        seen = localStorage.getItem(seenKey(year)) === "1";
      } catch {
        seen = true;
      }
    }
    if (seen || year === null) {
      onResolved(false);
      return;
    }
    let cancelled = false;
    getYearRecap(year)
      .then((result) => {
        if (cancelled) return;
        if (!result) {
          onResolved(false);
          return;
        }
        setRecap(result);
        setOpen(true);
      })
      .catch(() => {
        if (!cancelled) onResolved(false);
      });
    return () => {
      cancelled = true;
    };
    // Solo al montar: onResolved puede cambiar de identidad sin que importe.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const summary = recap?.summary ?? null;
  const minutes = useCountUp(summary ? Math.round(summary.totalSeconds / 60) : 0, open, 400);
  const sessions = useCountUp(summary?.sessions ?? 0, open, 550);
  const activeDays = useCountUp(summary?.activeDays ?? 0, open, 700);

  if (!recap) return null;
  const nextYear = recap.year + 1;

  function close() {
    try {
      localStorage.setItem(seenKey(recap!.year), "1");
    } catch {
      // Sin almacenamiento: como mucho se vería otra vez.
    }
    setOpen(false);
    onResolved(true);
  }

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? setOpen(true) : close())}>
      <DialogContent className="gap-5 overflow-hidden p-6 sm:max-w-md">
        <div className="flex flex-col items-center gap-2 text-center">
          <span className="fm-pop-in rounded-full bg-amber-400/20 px-3 py-1 text-xs font-bold tracking-wide text-amber-700 uppercase dark:text-amber-300">
            {t("eyebrow")}
          </span>
          <DialogTitle className="fm-pop-in to-primary bg-linear-to-br from-amber-500 via-amber-400 bg-clip-text text-4xl leading-tight font-extrabold tracking-tight text-transparent">
            {t("title", { year: nextYear })}
          </DialogTitle>
          <DialogDescription className="text-base text-balance">
            {summary
              ? t("intro", { username: recap.username, year: recap.year })
              : t("introNoPractice", { username: recap.username, year: nextYear })}
          </DialogDescription>
        </div>

        {summary && (
          <>
            <div
              className="fm-pop-in flex flex-col items-center"
              style={{ animationDelay: "200ms" }}
            >
              <span className="text-primary text-5xl font-extrabold tracking-tight tabular-nums">
                {formatDurationShort(minutes * 60)}
              </span>
              <span className="text-muted-foreground text-sm">
                {t("practiced", { year: recap.year })}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {[
                { value: sessions, label: t("sessions") },
                { value: activeDays, label: t("activeDays") },
              ].map((stat, index) => (
                <div
                  key={stat.label}
                  className="fm-pop-in bg-primary/10 flex flex-col items-center rounded-2xl px-2 py-3 text-center"
                  style={{ animationDelay: `${350 + index * 120}ms` }}
                >
                  <span className="text-primary text-3xl font-extrabold tabular-nums">
                    {stat.value}
                  </span>
                  <span className="text-muted-foreground text-xs leading-tight">{stat.label}</span>
                </div>
              ))}
            </div>
            <ul className="flex flex-col gap-2">
              {summary.topCategory && (
                <li
                  className="fm-pop-in bg-foreground/5 flex items-center gap-3 rounded-2xl p-3"
                  style={{ animationDelay: "600ms" }}
                >
                  <span
                    className="text-primary-foreground grid size-9 shrink-0 place-items-center rounded-xl"
                    style={{ backgroundColor: summary.topCategory.color }}
                  >
                    <Target className="size-5" aria-hidden />
                  </span>
                  <span className="flex min-w-0 flex-col">
                    <span className="text-muted-foreground text-xs font-semibold">
                      {t("focus")}
                    </span>
                    <span className="truncate font-bold">
                      {t("focusText", {
                        name: summary.topCategory.name,
                        share: summary.topCategory.share,
                      })}
                    </span>
                  </span>
                </li>
              )}
              {summary.bestStreak > 1 && (
                <li
                  className="fm-pop-in bg-foreground/5 flex items-center gap-3 rounded-2xl p-3"
                  style={{ animationDelay: "710ms" }}
                >
                  <span className="bg-primary text-primary-foreground grid size-9 shrink-0 place-items-center rounded-xl">
                    <Flame className="size-5" aria-hidden />
                  </span>
                  <span className="flex min-w-0 flex-col">
                    <span className="text-muted-foreground text-xs font-semibold">
                      {t("streak")}
                    </span>
                    <span className="truncate font-bold">
                      {t("streakText", { days: summary.bestStreak })}
                    </span>
                  </span>
                </li>
              )}
            </ul>
          </>
        )}

        <p className="fm-pop-soft text-muted-foreground text-center text-sm text-balance italic">
          {t("signature")}
        </p>

        <Button type="button" size="lg" className="h-12 w-full text-base" onClick={close}>
          {t("start", { year: nextYear })}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
