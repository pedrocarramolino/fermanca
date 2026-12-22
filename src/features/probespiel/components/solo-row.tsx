"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import type { CalendarDay } from "@/core/domain/calendar-day";
import { formatDurationShort } from "@/core/domain/duration";
import type { Solo, SoloStudy } from "@/core/domain/probespiel";
import { LIST_ROW } from "@/components/ui/list-row";
import { SoloStatusSelect } from "@/features/probespiel/components/solo-status-select";
import { useRelativeDay } from "@/features/probespiel/components/use-relative-day";
import { cn } from "@/lib/utils";

export function SoloRow({
  solo,
  study,
  today,
  leading,
  trailing,
}: {
  solo: Solo;
  study: SoloStudy | undefined;
  today: CalendarDay;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
}) {
  const t = useTranslations("Probespiel");
  const relative = useRelativeDay(today);
  const detail = [solo.composer, solo.section].filter(Boolean).join(" · ");
  return (
    <div className={cn(LIST_ROW, "relative flex items-center gap-2.5")}>
      {leading}
      <div className="min-w-0 flex-1">
        {/* El enlace cubre la fila entera; el estado y las acciones van por
            encima (relative) y siguen siendo suyos. */}
        <Link
          href={`/probespiel/solo/${solo.id}`}
          className="focus-visible:after:ring-ring/50 line-clamp-2 leading-snug font-bold break-words after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:ring-3"
        >
          {solo.title}
        </Link>
        {detail && <p className="text-muted-foreground truncate text-sm">{detail}</p>}
        <p className="text-muted-foreground mt-0.5 text-xs font-semibold">
          {study
            ? [
                study.minutes > 0
                  ? formatDurationShort(study.minutes * 60)
                  : t("times", { count: study.count }),
                relative.ofInstant(study.last),
              ].join(" · ")
            : t("neverStudied")}
        </p>
        {/* Con número y botones a los lados, en el móvil el estado va debajo:
            al lado no dejaba sitio ni para el título. */}
        {leading && (
          <div className="relative mt-2 w-fit sm:hidden">
            <SoloStatusSelect solo={solo} />
          </div>
        )}
      </div>
      <div className="relative flex shrink-0 items-center gap-0.5">
        <span className={leading ? "hidden sm:flex" : "flex"}>
          <SoloStatusSelect solo={solo} />
        </span>
        {trailing}
      </div>
    </div>
  );
}
