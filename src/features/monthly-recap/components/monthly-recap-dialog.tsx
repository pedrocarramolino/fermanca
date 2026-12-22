"use client";

import { useEffect, useState } from "react";
import { useTimeZone, useLocale, useTranslations } from "next-intl";
import { calendarDay } from "@/core/domain/calendar-day";
import { DEFAULT_TIME_ZONE } from "@/lib/time-zone";
import { Flame, Hourglass, Target, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { formatDurationShort } from "@/core/domain/duration";
import { useCountUp } from "@/hooks/use-count-up";
import { getMonthlyRecap, type MonthlyRecap } from "@/features/monthly-recap/application/actions";
import { monthRange, previousMonthKey } from "@/features/monthly-recap/lib/month";

/** Un resumen por mes y dispositivo: la clave lleva el mes resumido. */
function seenKey(month: string) {
  return `fermanca:monthly-recap:${month}`;
}

function markSeen(month: string) {
  try {
    localStorage.setItem(seenKey(month), "1");
  } catch {
    // Sin almacenamiento: como mucho se vería otra vez.
  }
}

/** Subida mínima (en %) para presumir de ella frente al mes anterior. */
const MIN_GROWTH_TO_SHOW = 5;

/**
 * Resumen del mes pasado, con la misma idea que la bienvenida del
 * rediseño: la primera vez que se abre Inicio en un mes nuevo, enseña lo
 * que practicó el mes anterior (con los números contando) y le da las
 * gracias por seguir. Solo si ese mes practicó algo.
 */
export function MonthlyRecapDialog({ onResolved }: { onResolved: (shown: boolean) => void }) {
  const t = useTranslations("MonthlyRecap");
  const locale = useLocale();
  const timeZone = useTimeZone() ?? DEFAULT_TIME_ZONE;
  const [recap, setRecap] = useState<MonthlyRecap | null>(null);
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<"month" | "thanks">("month");

  useEffect(() => {
    const month = previousMonthKey(calendarDay(new Date(), timeZone));
    let seen = false;
    try {
      seen = localStorage.getItem(seenKey(month)) === "1";
    } catch {
      seen = true;
    }
    if (seen) {
      onResolved(false);
      return;
    }
    let cancelled = false;
    getMonthlyRecap()
      .then((result) => {
        if (cancelled) return;
        if (!result) {
          markSeen(month);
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

  const minutes = useCountUp(recap ? Math.round(recap.totalSeconds / 60) : 0, open, 300);
  const sessions = useCountUp(recap?.sessions ?? 0, open, 450);
  const activeDays = useCountUp(recap?.activeDays ?? 0, open, 600);

  if (!recap) return null;

  const monthFormat = (month: string) =>
    new Intl.DateTimeFormat(locale, { month: "long", timeZone: "UTC" }).format(
      monthRange(month)[0],
    );
  const monthName = monthFormat(recap.month);
  const previousName = monthFormat(previousMonthKey(monthRange(recap.month)[0]));
  const nextName = monthFormat(monthRange(recap.month)[1].toISOString().slice(0, 7));
  const year = recap.month.slice(0, 4);

  const growth =
    recap.previousSeconds !== null
      ? Math.round((recap.totalSeconds / recap.previousSeconds - 1) * 100)
      : null;

  function close() {
    markSeen(recap!.month);
    setOpen(false);
    onResolved(true);
  }

  const highlights = [
    recap.topCategory && {
      icon: Target,
      title: t("focus"),
      text: t("focusText", { name: recap.topCategory.name, share: recap.topCategory.share }),
      color: recap.topCategory.color,
    },
    recap.bestStreak > 1 && {
      icon: Flame,
      title: t("streak"),
      text: t("streakText", { days: recap.bestStreak }),
    },
    {
      icon: Hourglass,
      title: t("longest"),
      text: formatDurationShort(recap.longestSessionSeconds),
    },
  ].filter(Boolean) as { icon: typeof Target; title: string; text: string; color?: string }[];

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? setOpen(true) : close())}>
      <DialogContent className="gap-5 p-6 sm:max-w-md">
        {step === "month" ? (
          <div key="month" className="flex flex-col gap-5">
            <div className="flex flex-col items-center gap-2 text-center">
              <span className="fm-pop-in bg-primary/10 text-primary rounded-full px-3 py-1 text-xs font-bold tracking-wide uppercase">
                {t("eyebrow", { month: monthName, year })}
              </span>
              <DialogTitle className="text-2xl leading-tight font-extrabold tracking-tight text-balance">
                {t("title", { month: monthName, username: recap.username })}
              </DialogTitle>
              <DialogDescription className="sr-only">
                {t("description", { month: monthName })}
              </DialogDescription>
            </div>

            <div
              className="fm-pop-in flex flex-col items-center gap-1"
              style={{ animationDelay: "200ms" }}
            >
              <span className="text-primary text-5xl font-extrabold tracking-tight tabular-nums">
                {formatDurationShort(minutes * 60)}
              </span>
              <span className="text-muted-foreground text-sm">{t("practiced")}</span>
              {growth !== null && growth >= MIN_GROWTH_TO_SHOW && (
                <span
                  className="fm-pop-in mt-1 inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-700 dark:text-emerald-300"
                  style={{ animationDelay: "1500ms" }}
                >
                  <TrendingUp className="size-3.5" aria-hidden />
                  {t("growth", { percent: growth, month: previousName })}
                </span>
              )}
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
              {highlights.map(({ icon: Icon, title, text, color }, index) => (
                <li
                  key={title}
                  className="fm-pop-in bg-foreground/5 flex items-center gap-3 rounded-2xl p-3"
                  style={{ animationDelay: `${600 + index * 110}ms` }}
                >
                  <span
                    className="bg-primary text-primary-foreground grid size-9 shrink-0 place-items-center rounded-xl"
                    style={color ? { backgroundColor: color } : undefined}
                  >
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <span className="flex min-w-0 flex-col">
                    <span className="text-muted-foreground text-xs font-semibold">{title}</span>
                    <span className="truncate font-bold">{text}</span>
                  </span>
                </li>
              ))}
            </ul>

            <Button
              type="button"
              size="lg"
              className="h-12 w-full text-base"
              onClick={() => setStep("thanks")}
            >
              {t("continue")}
            </Button>
          </div>
        ) : (
          <div key="thanks" className="flex flex-col items-center gap-4 text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/icons/icon-192x192.png"
              alt=""
              className="fm-pop-in shadow-primary/60 size-16 rounded-2xl shadow-[0_14px_30px_-12px]"
            />
            <DialogTitle className="text-2xl leading-tight font-extrabold tracking-tight text-balance">
              {t("thanksTitle", { username: recap.username })}
            </DialogTitle>
            <DialogDescription className="fm-pop-soft text-base text-balance">
              {t("thanksText", { month: monthName })}
            </DialogDescription>
            <Button type="button" size="lg" className="h-12 w-full text-base" onClick={close}>
              {t("start", { month: nextName })}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
