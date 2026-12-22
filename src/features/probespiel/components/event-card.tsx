"use client";

import Link from "next/link";
import { useLocale } from "next-intl";
import { ChevronRight } from "lucide-react";
import { LIST_ROW, LIST_ROW_PRESSABLE } from "@/components/ui/list-row";
import type { CalendarDay } from "@/core/domain/calendar-day";
import { eventProgress, type ProbespielEvent, type Solo } from "@/core/domain/probespiel";
import type { Locale } from "@/core/domain/user-settings";
import { EventProgressBar } from "@/features/probespiel/components/event-progress-bar";
import { useRelativeDay } from "@/features/probespiel/components/use-relative-day";
import { formatCalendarDate } from "@/lib/format-date";
import { cn } from "@/lib/utils";

/** "Prueba de orquesta · 11 ene 2027, 10:30 · Auditorio". El espacio duro
 * evita que una línea empiece por "·". */
export function eventDetails(event: ProbespielEvent, locale: Locale): string {
  const when = event.date
    ? [formatCalendarDate(event.date, locale), event.time].filter(Boolean).join(", ")
    : null;
  return [event.type, when, event.place].filter(Boolean).join("\u00a0· ");
}

export function EventCard({
  event,
  solos,
  today,
}: {
  event: ProbespielEvent;
  solos: Solo[];
  today: CalendarDay;
}) {
  const locale = useLocale() as Locale;
  const relative = useRelativeDay(today);
  const details = eventDetails(event, locale);
  return (
    <Link
      href={`/probespiel/evento/${event.id}`}
      className={cn(LIST_ROW, LIST_ROW_PRESSABLE, "block")}
    >
      <span className="flex items-start gap-3">
        <span className="line-clamp-2 min-w-0 flex-1 leading-snug font-bold break-words">
          {event.name}
        </span>
        {event.date && !event.finished && (
          <span className="bg-primary/12 text-primary shrink-0 rounded-full px-2.5 py-1 text-xs font-bold">
            {relative.ofDay(event.date)}
          </span>
        )}
        <ChevronRight className="text-muted-foreground mt-0.5 size-5 shrink-0" aria-hidden />
      </span>
      {details && (
        <span className="text-muted-foreground mt-0.5 line-clamp-2 text-sm">{details}</span>
      )}
      <span className="block h-3" aria-hidden />
      <EventProgressBar progress={eventProgress(event, solos)} />
    </Link>
  );
}
