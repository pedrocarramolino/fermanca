"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { ChevronRight, Music } from "lucide-react";
import { LIST_ROW, LIST_ROW_PRESSABLE } from "@/components/ui/list-row";
import type { CalendarDay } from "@/core/domain/calendar-day";
import { eventProgress, type ProbespielEvent, type Solo } from "@/core/domain/probespiel";
import { useRelativeDay } from "@/features/probespiel/components/use-relative-day";
import { cn } from "@/lib/utils";

/** El próximo evento de Probespiel Room, en Inicio: cuánto falta y cómo va. */
export function ProbespielHomeCard({
  event,
  solos,
  today,
}: {
  event: ProbespielEvent;
  solos: Solo[];
  today: CalendarDay;
}) {
  const t = useTranslations("Probespiel");
  const relative = useRelativeDay(today);
  const progress = eventProgress(event, solos);
  return (
    <Link
      href={`/probespiel/evento/${event.id}`}
      className={cn(LIST_ROW, LIST_ROW_PRESSABLE, "flex items-center gap-3.5")}
    >
      <span className="bg-primary/12 text-primary grid size-11 shrink-0 place-items-center rounded-2xl">
        <Music className="size-5" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-bold">{event.name}</span>
        <span className="text-muted-foreground line-clamp-2 text-sm">
          {[
            event.date && relative.ofDay(event.date),
            progress.total > 0 && t("readyOf", { ready: progress.ready, total: progress.total }),
          ]
            .filter(Boolean)
            .join(" · ")}
        </span>
      </span>
      <ChevronRight className="text-muted-foreground size-5 shrink-0" aria-hidden />
    </Link>
  );
}
