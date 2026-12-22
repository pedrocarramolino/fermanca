"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { BellRing } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { usePushSubscription } from "@/features/reminders/hooks/use-push-subscription";

/** Sin las notificaciones activadas en este dispositivo no llega ningún
 * aviso: se dice aquí y se activan con un toque. */
export function EventNoticeHint() {
  const t = useTranslations("Probespiel");
  const { status, subscribe } = usePushSubscription();
  const [failed, setFailed] = useState(false);
  const [isPending, startTransition] = useTransition();
  if (status !== "unsubscribed") return null;
  return (
    <Card className="fm-pop-soft flex-row flex-wrap items-center gap-3 rounded-2xl p-3.5">
      <BellRing className="text-primary size-5 shrink-0" aria-hidden />
      <p className="min-w-40 flex-1 text-sm" role={failed ? "alert" : undefined}>
        {failed ? t("notices.blocked") : t("notices.hint")}
      </p>
      {!failed && (
        <Button
          size="sm"
          className="h-9 rounded-full px-4 max-[359px]:w-full"
          disabled={isPending}
          onClick={() =>
            startTransition(async () => {
              try {
                await subscribe();
                if (Notification.permission !== "granted") setFailed(true);
              } catch {
                setFailed(true);
              }
            })
          }
        >
          {t("notices.enable")}
        </Button>
      )}
    </Card>
  );
}
