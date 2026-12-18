"use client";

import { useEffect, useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { BellRing, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { usePushSubscription } from "@/features/reminders/hooks/use-push-subscription";
import { enableDailyReminder } from "@/features/reminders/application/actions";
import {
  SESSION_GLASS_PANEL,
  SESSION_PRIMARY_PILL,
} from "@/features/session-timer/components/session-glass";

const DISMISSED_KEY = "fermanca:push-ask:dismissed-at";
/** Si dice "ahora no", no se le vuelve a preguntar hasta pasadas dos semanas. */
const ASK_AGAIN_AFTER_MS = 14 * 24 * 60 * 60 * 1000;

/** La hora de ahora redondeada a 5 minutos, "HH:MM". */
function roundedNow(): string {
  const now = new Date();
  const total = Math.round((now.getHours() * 60 + now.getMinutes()) / 5) * 5;
  const minutes = total % (24 * 60);
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

function recentlyDismissed(): boolean {
  try {
    const at = Number(localStorage.getItem(DISMISSED_KEY));
    return Number.isFinite(at) && at > 0 && Date.now() - at < ASK_AGAIN_AFTER_MS;
  } catch {
    return true;
  }
}

/**
 * "¿Te aviso mañana a esta hora?", justo al terminar una sesión: el momento
 * en que más sentido tiene decir que sí (solo uno de cada tres usuarios
 * tenía las notificaciones activadas, y sin ellas no le llega ni el
 * recordatorio diario ni el aviso de racha). Activa las notificaciones en
 * este dispositivo y, si no tenía ningún recordatorio, crea uno diario a
 * esta hora. Solo aparece si el navegador las admite, no están ya activas
 * y no las bloqueó.
 */
export function PushAskCard() {
  const t = useTranslations("PushAsk");
  const { status, subscribe } = usePushSubscription();
  const [visible, setVisible] = useState(false);
  const [result, setResult] = useState<"reminder" | "enabled" | null>(null);
  const [time] = useState(roundedNow);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (status !== "unsubscribed") return;
    if (typeof Notification === "undefined" || Notification.permission === "denied") return;
    if (recentlyDismissed()) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setVisible(true);
  }, [status]);

  if (!visible) return null;

  function dismiss() {
    try {
      localStorage.setItem(DISMISSED_KEY, String(Date.now()));
    } catch {
      // Sin almacenamiento: como mucho se vuelve a preguntar.
    }
    setVisible(false);
  }

  function accept() {
    startTransition(async () => {
      try {
        await subscribe();
      } catch {
        dismiss();
        return;
      }
      if (Notification.permission !== "granted") {
        dismiss();
        return;
      }
      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const { created } = await enableDailyReminder(time, timezone).catch(() => ({
        created: false,
      }));
      setResult(created ? "reminder" : "enabled");
    });
  }

  return (
    <div
      className={cn(SESSION_GLASS_PANEL, "fm-pop-soft flex w-full flex-col gap-3 p-5 text-left")}
      role="region"
      aria-label={t("title", { time })}
    >
      {result ? (
        <p className="flex items-center gap-3 text-sm font-semibold" role="status">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-white text-[oklch(0.42_0.09_183)]">
            <Check className="size-5" strokeWidth={3} aria-hidden />
          </span>
          {result === "reminder" ? t("doneReminder", { time }) : t("doneEnabled")}
        </p>
      ) : (
        <>
          <div className="flex items-start gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-white/15 ring-1 ring-white/25">
              <BellRing className="size-4.5" aria-hidden />
            </span>
            <div className="flex flex-col gap-0.5">
              <p className="font-bold">{t("title", { time })}</p>
              <p className="text-sm text-white/75">{t("text")}</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button
              type="button"
              className={cn(SESSION_PRIMARY_PILL, "h-10 flex-1 text-sm")}
              onClick={accept}
              disabled={isPending}
            >
              {isPending ? t("enabling") : t("accept")}
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="h-10 rounded-full text-white/80 hover:bg-white/10 hover:text-white"
              onClick={dismiss}
              disabled={isPending}
            >
              {t("notNow")}
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
