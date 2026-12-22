"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { ChevronRight, Music } from "lucide-react";
import { LIST_ROW, LIST_ROW_PRESSABLE } from "@/components/ui/list-row";
import type { CalendarDay } from "@/core/domain/calendar-day";
import { eventProgress, type ProbespielEvent, type Solo } from "@/core/domain/probespiel";
import { useRelativeDay } from "@/features/probespiel/components/use-relative-day";
import { cn } from "@/lib/utils";

/** La entrada a Probespiel Room desde Inicio: con un evento a la vista
 * cuenta cuánto falta y cómo va; sin él, qué es. */
export function ProbespielHomeCard({
  event,
  solos,
  today,
}: {
  event: ProbespielEvent | null;
  solos: Solo[];
  today: CalendarDay;
}) {
  const t = useTranslations("Probespiel");
  const relative = useRelativeDay(today);
  const progress = event && eventProgress(event, solos);
  return (
    <Link
      href={event ? `/probespiel/evento/${event.id}` : "/probespiel"}
      className={cn(LIST_ROW, LIST_ROW_PRESSABLE, "flex items-center gap-3.5")}
    >
      <span className="bg-primary/12 text-primary grid size-11 shrink-0 place-items-center rounded-2xl">
        <Music className="size-5" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-bold">{event ? event.name : "Probespiel Room"}</span>
        <span className="text-muted-foreground line-clamp-2 text-sm">
          {event && progress
            ? [
                event.date && relative.ofDay(event.date),
                progress.total > 0
                  ? t("readyOf", { ready: progress.ready, total: progress.total })
                  : null,
              ]
                .filter(Boolean)
                .join(" · ")
            : t("homeHint")}
        </span>
      </span>
      <ChevronRight className="text-muted-foreground size-5 shrink-0" aria-hidden />
    </Link>
  );
}
