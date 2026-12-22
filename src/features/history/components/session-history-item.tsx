"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useLocale, useTimeZone, useTranslations } from "next-intl";
import { AnimatePresence } from "motion/react";
import { AnimatedItem } from "@/components/ui/animated-list";
import { LIST_ROW } from "@/components/ui/list-row";
import { SegmentBar } from "@/components/ui/segment-bar";
import { cn } from "@/lib/utils";
import { Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatDurationShort } from "@/core/domain/duration";
import { formatSessionDate } from "@/lib/format-date";
import { deleteSession } from "@/features/history/application/actions";
import type { Locale } from "@/core/domain/user-settings";
import { hasPracticedTime, type Session } from "@/core/domain/session";

export function SessionHistoryItem({
  session,
  index = 0,
  onDeleted,
}: {
  session: Session;
  /** Posición en la lista, para la entrada escalonada. */
  index?: number;
  onDeleted?: (id: string) => void;
}) {
  const t = useTranslations("SessionHistory");
  const locale = useLocale();
  const timeZone = useTimeZone();
  const [confirmingRemove, setConfirmingRemove] = useState(false);
  const [isDeleted, setIsDeleted] = useState(false);
  const [isPending, startTransition] = useTransition();

  const STATUS_LABEL = {
    abandoned: t("statusAbandoned"),
    in_progress: t("statusInProgress"),
  };

  const duration =
    session.status === "in_progress"
      ? session.plannedDurationSeconds
      : session.actualDurationSeconds;

  // Una sesión en curso todavía tiene fases pendientes con 0s reales — eso
  // es normal y deben seguir viéndose. Solo en una sesión ya terminada un
  // bloque a 0s es una fase que se cerró al instante y no debe contar.
  const displayedBlocks =
    session.status === "in_progress" ? session.blocks : session.blocks.filter(hasPracticedTime);

  function handleConfirmDelete() {
    startTransition(async () => {
      await deleteSession(session.id);
      setIsDeleted(true);
      onDeleted?.(session.id);
      setConfirmingRemove(false);
    });
  }

  return (
    <>
      <AnimatePresence initial={false}>
        {!isDeleted && (
          <AnimatedItem as="div" index={index}>
            <div className={cn(LIST_ROW, "relative flex flex-col gap-2.5")}>
              {/* Enlace "estirado": cubre toda la tarjeta para que sea
                  clicable en cualquier punto, pero el botón de eliminar
                  (position: relative, más adelante en el DOM) pinta por
                  encima y sigue siendo su propio objetivo de clic — mismo
                  patrón que las tarjetas con acción de Bootstrap. */}
              <Link
                href={`/session/${session.id}`}
                aria-label={t("viewSession", {
                  date: formatSessionDate(session.startedAt, locale as Locale, timeZone),
                })}
                className="focus-visible:ring-ring/50 absolute inset-0 rounded-2xl focus-visible:ring-3 focus-visible:outline-none"
              />

              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xl leading-tight font-extrabold tracking-tight tabular-nums">
                    {formatDurationShort(duration)}
                  </p>
                  <p className="text-muted-foreground text-xs font-semibold">
                    {formatSessionDate(session.startedAt, locale as Locale, timeZone)}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  {/* Lo normal es que esté completada: solo se avisa si no. */}
                  {session.status !== "completed" && (
                    <Badge variant="outline">{STATUS_LABEL[session.status]}</Badge>
                  )}
                  {session.status !== "in_progress" && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={t("remove")}
                      className="text-muted-foreground relative z-10"
                      onClick={() => setConfirmingRemove(true)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  )}
                </div>
              </div>

              <SegmentBar
                segments={displayedBlocks.map((block) => ({
                  id: block.id,
                  color: block.color,
                  seconds:
                    session.status === "in_progress"
                      ? block.plannedDurationSeconds
                      : block.actualDurationSeconds,
                }))}
              />
              <p className="text-muted-foreground line-clamp-2 text-xs font-semibold">
                {displayedBlocks.map((block) => block.name).join(" · ")}
              </p>

              {session.finalNote && (
                <p className="text-muted-foreground text-sm italic">
                  &ldquo;{session.finalNote}&rdquo;
                </p>
              )}
            </div>
          </AnimatedItem>
        )}
      </AnimatePresence>

      <Dialog open={confirmingRemove} onOpenChange={setConfirmingRemove}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("removeConfirmTitle")}</DialogTitle>
            <DialogDescription>{t("removeConfirmDescription")}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="destructive"
              disabled={isPending}
              onClick={handleConfirmDelete}
            >
              {isPending ? t("removing") : t("removeConfirmCta")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
