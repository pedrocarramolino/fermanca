"use client";

import { useState, useTransition } from "react";
import { useLocale, useTimeZone, useTranslations } from "next-intl";
import { AnimatedItem, AnimatedList } from "@/components/ui/animated-list";
import { EmptyState } from "@/components/ui/empty-state";
import { LIST_ROW } from "@/components/ui/list-row";
import { cn } from "@/lib/utils";
import { CalendarDays, Bell, Trash2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { calendarDay } from "@/core/domain/calendar-day";
import { DEFAULT_TIME_ZONE } from "@/lib/time-zone";
import { daysUntil } from "@/core/domain/calendar-event";
import { formatCalendarDate } from "@/lib/format-date";
import { deleteCalendarEvent } from "@/features/reminders/application/calendar-event-actions";
import type { Locale } from "@/core/domain/user-settings";
import type { CalendarEvent } from "@/core/domain/calendar-event";

function CountdownBadge({ days }: { days: number }) {
  const t = useTranslations("CalendarEvents");

  if (days === 0) {
    return (
      <span className="bg-primary/12 text-primary rounded-full px-2.5 py-1 text-xs font-bold whitespace-nowrap">
        {t("list.today")}
      </span>
    );
  }
  if (days < 0) {
    return (
      <span className="text-muted-foreground text-sm">
        {t("list.daysAgo", { count: Math.abs(days) })}
      </span>
    );
  }
  return (
    <span className="bg-primary/12 text-primary rounded-full px-2.5 py-1 text-xs font-bold whitespace-nowrap">
      {t("list.daysLeft", { count: days })}
    </span>
  );
}

export function CalendarEventList({
  events,
  onSelect,
  onDeleted,
}: {
  events: CalendarEvent[];
  onSelect: (event: CalendarEvent) => void;
  onDeleted: (id: string) => void;
}) {
  const t = useTranslations("CalendarEvents");
  const locale = useLocale() as Locale;
  const [isPending, startTransition] = useTransition();
  const [deletingEvent, setDeletingEvent] = useState<CalendarEvent | null>(null);
  const today = calendarDay(new Date(), useTimeZone() ?? DEFAULT_TIME_ZONE);

  function handleConfirmDelete() {
    if (!deletingEvent) return;
    const id = deletingEvent.id;
    startTransition(async () => {
      await deleteCalendarEvent(id);
      onDeleted(id);
      setDeletingEvent(null);
    });
  }

  if (events.length === 0) {
    return <EmptyState icon={CalendarDays} text={t("list.empty")} />;
  }

  return (
    <>
      <AnimatedList>
        {events.map((event, index) => {
          const days = daysUntil(event.date, today);
          return (
            <AnimatedItem key={event.id} index={index}>
              <div
                // Un evento que ya pasó se distingue de un lejano nada más que
                // por el texto pequeño del contador ("Hace 3 días" vs "Quedan
                // 3 días") si no se atenúa también la fila entera.
                className={cn(
                  LIST_ROW,
                  "flex items-center justify-between gap-3 data-[past]:opacity-60",
                )}
                data-past={days < 0 || undefined}
              >
                <button
                  type="button"
                  className="focus-visible:ring-ring/50 flex min-w-0 flex-1 flex-col items-start gap-0.5 rounded-lg text-left focus-visible:ring-3 focus-visible:outline-none"
                  onClick={() => onSelect(event)}
                >
                  <span className="max-w-full leading-snug font-bold break-words">
                    {event.title}
                    {event.notifyAt && (
                      <Bell
                        className="text-muted-foreground ml-1.5 inline size-3.5 align-[-2px]"
                        aria-label={t("list.notifyBadge")}
                      />
                    )}
                  </span>
                  <span className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <CountdownBadge days={days} />
                    <span className="text-muted-foreground text-xs font-semibold">
                      {formatCalendarDate(event.date, locale)}
                    </span>
                  </span>
                </button>

                <div className="shrink-0">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={t("list.delete")}
                    disabled={isPending}
                    onClick={() => setDeletingEvent(event)}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </div>
            </AnimatedItem>
          );
        })}
      </AnimatedList>

      <Dialog
        open={deletingEvent !== null}
        onOpenChange={(open) => {
          if (!open) setDeletingEvent(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {t("list.deleteConfirmTitle", { name: deletingEvent?.title ?? "" })}
            </DialogTitle>
            <DialogDescription>{t("list.deleteConfirmDescription")}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="destructive"
              disabled={isPending}
              onClick={handleConfirmDelete}
            >
              {isPending ? t("dialog.deleting") : t("list.deleteConfirmCta")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
