"use client";

import { useEffect, useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { formatDurationShort } from "@/core/domain/duration";
import { useCountUp } from "@/hooks/use-count-up";
import { getComeback, type Comeback } from "@/features/comeback/application/actions";
import { startSession } from "@/features/session-builder/application/actions";

/** Duración de la sesión rápida que se ofrece para retomar. */
const QUICK_SESSION_SECONDS = 10 * 60;

function seenKey(absenceKey: string) {
  return `fermanca:comeback:${absenceKey}`;
}

function markSeen(absenceKey: string) {
  try {
    localStorage.setItem(seenKey(absenceKey), "1");
  } catch {
    // Sin almacenamiento: como mucho se vería otra vez.
  }
}

/**
 * "¡Has vuelto!": quien abre Inicio tras dos semanas o más sin practicar ve
 * todo lo que ya lleva hecho (con los números contando, como el resumen del
 * mes) y una sesión rápida de 10 minutos de lo que más practicaba, a un
 * toque — lo difícil de volver es empezar, así que se le quita esa parte.
 * Una vez por ausencia y dispositivo.
 */
export function ComebackDialog({ onResolved }: { onResolved: (shown: boolean) => void }) {
  const t = useTranslations("Comeback");
  const [comeback, setComeback] = useState<Comeback | null>(null);
  const [open, setOpen] = useState(false);
  const [isStarting, startStarting] = useTransition();

  useEffect(() => {
    let cancelled = false;
    getComeback()
      .then((result) => {
        if (cancelled) return;
        let seen = true;
        try {
          seen = result ? localStorage.getItem(seenKey(result.absenceKey)) === "1" : true;
        } catch {
          seen = true;
        }
        if (!result || seen) {
          onResolved(false);
          return;
        }
        setComeback(result);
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

  const minutes = useCountUp(comeback ? Math.round(comeback.totalSeconds / 60) : 0, open, 300);
  const sessions = useCountUp(comeback?.sessions ?? 0, open, 450);
  const streak = useCountUp(comeback?.bestStreak ?? 0, open, 600);

  if (!comeback) return null;

  function close() {
    markSeen(comeback!.absenceKey);
    setOpen(false);
    onResolved(true);
  }

  function startQuickSession() {
    const category = comeback!.topCategory;
    if (!category) return;
    markSeen(comeback!.absenceKey);
    startStarting(async () => {
      await startSession(null, [
        {
          categoryId: category.id,
          name: category.name,
          color: category.color,
          durationSeconds: QUICK_SESSION_SECONDS,
          position: 0,
        },
      ]);
    });
  }

  const stats = [
    { value: sessions, label: t("sessions") },
    ...(comeback.bestStreak > 1 ? [{ value: streak, label: t("bestStreak") }] : []),
  ];

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? setOpen(true) : close())}>
      <DialogContent className="gap-5 p-6 sm:max-w-md">
        <div className="flex flex-col items-center gap-2 text-center">
          <span className="fm-pop-in bg-primary/10 text-primary rounded-full px-3 py-1 text-xs font-bold tracking-wide uppercase">
            {t("eyebrow", { days: comeback.daysAway })}
          </span>
          <DialogTitle className="text-2xl leading-tight font-extrabold tracking-tight text-balance">
            {t("title", { username: comeback.username })}
          </DialogTitle>
          <DialogDescription className="text-balance">{t("intro")}</DialogDescription>
        </div>

        <div
          className="fm-pop-in flex flex-col items-center gap-1"
          style={{ animationDelay: "200ms" }}
        >
          <span className="text-primary text-5xl font-extrabold tracking-tight tabular-nums">
            {formatDurationShort(minutes * 60)}
          </span>
          <span className="text-muted-foreground text-sm">{t("practiced")}</span>
        </div>

        <div className={stats.length > 1 ? "grid grid-cols-2 gap-2" : "grid gap-2"}>
          {stats.map((stat, index) => (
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

        <p
          className="fm-pop-soft text-center text-sm text-balance"
          style={{ animationDelay: "700ms" }}
        >
          {t("nudge")}
        </p>

        <div className="flex flex-col gap-2">
          {comeback.topCategory ? (
            <Button
              type="button"
              size="lg"
              className="h-12 w-full gap-2 text-base"
              onClick={startQuickSession}
              disabled={isStarting}
            >
              {isStarting ? (
                t("starting")
              ) : (
                <>
                  <Play className="size-4 fill-current" aria-hidden />
                  {t("quickSession", { name: comeback.topCategory.name })}
                </>
              )}
            </Button>
          ) : (
            <Button type="button" size="lg" className="h-12 w-full text-base" onClick={close}>
              {t("letsGo")}
            </Button>
          )}
          {comeback.topCategory && (
            <Button
              type="button"
              variant="ghost"
              className="w-full"
              onClick={close}
              disabled={isStarting}
            >
              {t("notNow")}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
