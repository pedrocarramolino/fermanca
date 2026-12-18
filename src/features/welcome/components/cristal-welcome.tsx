"use client";

import { useEffect, useState } from "react";
import { useCountUp } from "@/hooks/use-count-up";
import { useLocale, useTranslations } from "next-intl";
import { ChevronRight, Layers, Timer, Waves } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { getVeteranSummary, type VeteranSummary } from "@/features/welcome/application/actions";

/** Se guarda en este dispositivo al verla (o al saber que no toca): la
 * bienvenida sale una sola vez. Cambiar la versión la volvería a enseñar. */
const SEEN_KEY = "fermanca:cristal-welcome:v1";

function markSeen() {
  try {
    localStorage.setItem(SEEN_KEY, "1");
  } catch {
    // Sin almacenamiento (modo privado): como mucho se vería otra vez.
  }
}

/**
 * Bienvenida al rediseño "Cristal" para quien ya usaba Fermança antes: una
 * vez por dispositivo, celebra su recorrido (desde cuándo, horas, sesiones
 * y mejor racha, con los números contando) y enseña lo nuevo. Quien llegó
 * después del rediseño no la ve (ver getVeteranSummary).
 */
export function CristalWelcome({
  onResolved,
}: {
  /** Se llama una vez: `true` si se enseñó (y ya se cerró), `false` si no tocaba. */
  onResolved: (shown: boolean) => void;
}) {
  const t = useTranslations("Welcome");
  const locale = useLocale();
  const [summary, setSummary] = useState<VeteranSummary | null>(null);
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<"journey" | "new">("journey");

  useEffect(() => {
    let seen = false;
    try {
      seen = localStorage.getItem(SEEN_KEY) === "1";
    } catch {
      seen = true;
    }
    if (seen) {
      onResolved(false);
      return;
    }
    let cancelled = false;
    getVeteranSummary()
      .then((result) => {
        if (cancelled) return;
        if (!result) {
          markSeen();
          onResolved(false);
          return;
        }
        setSummary(result);
        setOpen(true);
      })
      .catch(() => {
        // Sin conexión o con la sesión caducada: ya saldrá la próxima vez.
        if (!cancelled) onResolved(false);
      });
    return () => {
      cancelled = true;
    };
    // Solo al montar: onResolved puede cambiar de identidad sin que importe.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const hours = useCountUp(summary ? Math.floor(summary.totalSeconds / 3600) : 0, open, 350);
  const sessions = useCountUp(summary?.sessions ?? 0, open, 500);
  const streak = useCountUp(summary?.bestStreak ?? 0, open, 650);

  if (!summary) return null;

  const since = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" }).format(
    new Date(summary.memberSince),
  );

  function close() {
    markSeen();
    setOpen(false);
    onResolved(true);
  }

  const stats = [
    { value: hours, label: t("hours") },
    { value: sessions, label: t("sessions") },
    { value: streak, label: t("bestStreak") },
  ];
  const news = [
    { icon: Layers, title: t("newGlassTitle"), text: t("newGlassText") },
    { icon: ChevronRight, title: t("newSlideTitle"), text: t("newSlideText") },
    { icon: Waves, title: t("newDockTitle"), text: t("newDockText") },
    { icon: Timer, title: t("newSessionTitle"), text: t("newSessionText") },
  ];

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? setOpen(true) : close())}>
      <DialogContent className="gap-5 p-6 sm:max-w-md">
        {step === "journey" ? (
          <div key="journey" className="flex flex-col gap-5">
            <div className="flex flex-col items-center gap-3 text-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/icons/icon-192x192.png"
                alt=""
                className="fm-pop-in shadow-primary/60 size-16 rounded-2xl shadow-[0_14px_30px_-12px]"
              />
              <DialogTitle className="text-2xl leading-tight font-extrabold tracking-tight text-balance">
                {t("journeyTitle", { username: summary.username })}
              </DialogTitle>
              <DialogDescription className="text-base">
                {t("since", { date: since })}
              </DialogDescription>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {stats.map((stat, index) => (
                <div
                  key={stat.label}
                  className="fm-pop-in bg-primary/10 flex flex-col items-center rounded-2xl px-2 py-3 text-center"
                  style={{ animationDelay: `${300 + index * 120}ms` }}
                >
                  <span className="text-primary text-3xl font-extrabold tabular-nums">
                    {stat.value}
                  </span>
                  <span className="text-muted-foreground text-xs leading-tight">{stat.label}</span>
                </div>
              ))}
            </div>

            <p className="text-muted-foreground text-center text-sm text-balance">{t("thanks")}</p>

            <Button
              type="button"
              size="lg"
              className="h-12 w-full text-base"
              onClick={() => setStep("new")}
            >
              {t("seeNew")}
            </Button>
          </div>
        ) : (
          <div key="new" className="flex flex-col gap-5">
            <div className="flex flex-col gap-1 text-center">
              <DialogTitle className="text-2xl leading-tight font-extrabold tracking-tight">
                {t("newTitle")}
              </DialogTitle>
              <DialogDescription className="text-base">{t("newDescription")}</DialogDescription>
            </div>
            <ul className="flex flex-col gap-2">
              {news.map(({ icon: Icon, title, text }, index) => (
                <li
                  key={title}
                  className="fm-pop-in bg-foreground/5 flex items-start gap-3 rounded-2xl p-3"
                  style={{ animationDelay: `${index * 90}ms` }}
                >
                  <span className="bg-primary text-primary-foreground grid size-9 shrink-0 place-items-center rounded-xl">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <span className="flex flex-col">
                    <span className="font-bold">{title}</span>
                    <span className="text-muted-foreground text-sm">{text}</span>
                  </span>
                </li>
              ))}
            </ul>
            <Button type="button" size="lg" className="h-12 w-full text-base" onClick={close}>
              {t("start")}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
