"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTimeZone, useTranslations } from "next-intl";
import { CalendarPlus, ListPlus, Music, NotebookPen, Search } from "lucide-react";
import { AnimatedItem, AnimatedList } from "@/components/ui/animated-list";
import { AnimatedNumber } from "@/components/ui/animated-number";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import type { CalendarDay } from "@/core/domain/calendar-day";
import {
  activeEvents,
  filterSolos,
  SOLO_STATUSES,
  STALE_DAYS,
  studyBySolo,
  type ProbespielEvent,
  type Solo,
  type SoloFilter,
  type SoloStatus,
  type StudyEntry,
} from "@/core/domain/probespiel";
import { EventCard } from "@/features/probespiel/components/event-card";
import { EventDialog } from "@/features/probespiel/components/event-dialog";
import { PageHeading } from "@/features/probespiel/components/page-heading";
import { ProbespielRoomTour } from "@/features/probespiel/components/probespiel-tour";
import { Section } from "@/features/probespiel/components/section";
import { SoloDialog } from "@/features/probespiel/components/solo-dialog";
import { SoloRow } from "@/features/probespiel/components/solo-row";
import { StudyDialog } from "@/features/probespiel/components/study-dialog";
import { composersOf } from "@/features/probespiel/lib/composers";
import { DEFAULT_TIME_ZONE } from "@/lib/time-zone";
import { cn } from "@/lib/utils";

const SUMMARY: SoloStatus[] = ["pending", "studying", "ready"];

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "focus-visible:ring-ring/50 h-9 shrink-0 rounded-full px-3.5 text-[13px] font-bold transition-[transform,background-color] focus-visible:ring-3 focus-visible:outline-none active:scale-95",
        active ? "bg-foreground text-background" : "bg-foreground/6 hover:bg-foreground/10",
      )}
    >
      {children}
    </button>
  );
}

export function RoomView({
  solos,
  events,
  study,
  today,
}: {
  solos: Solo[];
  events: ProbespielEvent[];
  study: StudyEntry[];
  today: CalendarDay;
}) {
  const t = useTranslations("Probespiel");
  const router = useRouter();
  const timeZone = useTimeZone() ?? DEFAULT_TIME_ZONE;
  const [dialog, setDialog] = useState<"event" | "solo" | "study" | null>(null);
  const [filter, setFilter] = useState<SoloFilter>({});
  const bySolo = studyBySolo(study);
  const active = activeEvents(events, today);
  const finishedCount = events.length - active.length;
  const visible = filterSolos(solos, events, bySolo, filter, today, timeZone);
  const filtering = Boolean(
    filter.query || filter.status || filter.eventId || filter.neverStudied || filter.stale,
  );
  const change = (changes: SoloFilter) => setFilter((current) => ({ ...current, ...changes }));

  return (
    <>
      <PageHeading title="Probespiel Room" subtitle={t("subtitle")} />

      <div className="grid grid-cols-3 gap-2">
        {[
          { key: "event" as const, icon: CalendarPlus, label: t("newEvent") },
          { key: "solo" as const, icon: ListPlus, label: t("newSolo") },
          { key: "study" as const, icon: NotebookPen, label: t("logStudy") },
        ].map(({ key, icon: Icon, label }) => (
          <Button
            key={key}
            type="button"
            data-tour={`probespiel-${key}`}
            variant="outline"
            disabled={key === "study" && solos.length === 0}
            onClick={() => setDialog(key)}
            className="bg-card/75 dark:bg-card/60 h-auto min-h-20 flex-col gap-2 rounded-2xl px-1.5 py-3 text-xs leading-tight font-bold whitespace-normal"
          >
            <Icon className="text-primary size-5" aria-hidden />
            {label}
          </Button>
        ))}
      </div>

      {solos.length > 0 && (
        <Card className="grid grid-cols-3 gap-0 rounded-3xl p-2">
          {SUMMARY.map((status) => (
            <button
              key={status}
              type="button"
              aria-pressed={filter.status === status}
              onClick={() => change({ status: filter.status === status ? null : status })}
              className={cn(
                "focus-visible:ring-ring/50 rounded-2xl px-1 py-3 text-center transition-colors focus-visible:ring-3 focus-visible:outline-none",
                filter.status === status ? "bg-primary/12" : "hover:bg-foreground/5",
              )}
            >
              <span className="block text-2xl leading-none font-extrabold">
                <AnimatedNumber
                  text={String(solos.filter((solo) => solo.status === status).length)}
                />
              </span>
              <span className="text-muted-foreground mt-1.5 block text-xs font-semibold">
                {t(`statusPlural.${status}`)}
              </span>
            </button>
          ))}
        </Card>
      )}

      <Section
        tourId="probespiel-mock"
        title={t("myEvents")}
        action={
          finishedCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              render={<Link href="/probespiel/eventos" />}
              nativeButton={false}
            >
              {t("archive", { count: finishedCount })}
            </Button>
          )
        }
      >
        {active.length > 0 ? (
          <AnimatedList>
            {active.map((event, index) => (
              <AnimatedItem key={event.id} index={index}>
                <EventCard event={event} solos={solos} today={today} />
              </AnimatedItem>
            ))}
          </AnimatedList>
        ) : (
          <EmptyState
            icon={CalendarPlus}
            text={t("noEvents")}
            action={
              <Button className="rounded-full px-5" onClick={() => setDialog("event")}>
                {t("newEvent")}
              </Button>
            }
          />
        )}
      </Section>

      <Section
        title={t("mySolos")}
        action={
          filtering ? (
            <Button variant="ghost" size="sm" onClick={() => setFilter({})}>
              {t("clearFilters")}
            </Button>
          ) : null
        }
      >
        {solos.length === 0 ? (
          <EmptyState
            icon={Music}
            text={t("noSolos")}
            action={
              <Button className="rounded-full px-5" onClick={() => setDialog("solo")}>
                {t("newSolo")}
              </Button>
            }
          />
        ) : (
          <>
            <div className="relative">
              <Search
                className="text-muted-foreground pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2"
                aria-hidden
              />
              <Input
                type="search"
                aria-label={t("search")}
                placeholder={t("search")}
                value={filter.query ?? ""}
                onChange={(event) => change({ query: event.target.value })}
                className="bg-card/75 h-11 rounded-full pl-10"
              />
            </div>
            <div className="-mx-8 flex [scrollbar-width:none] gap-2 overflow-x-auto px-8 py-1">
              {SOLO_STATUSES.map((status) => (
                <Chip
                  key={status}
                  active={filter.status === status}
                  onClick={() => change({ status: filter.status === status ? null : status })}
                >
                  {t(`status.${status}`)}
                </Chip>
              ))}
              <Chip
                active={Boolean(filter.neverStudied)}
                onClick={() => change({ neverStudied: !filter.neverStudied, stale: false })}
              >
                {t("neverStudied")}
              </Chip>
              <Chip
                active={Boolean(filter.stale)}
                onClick={() => change({ stale: !filter.stale, neverStudied: false })}
              >
                {t("stale", { count: STALE_DAYS })}
              </Chip>
              {active.map((event) => (
                <Chip
                  key={event.id}
                  active={filter.eventId === event.id}
                  onClick={() => change({ eventId: filter.eventId === event.id ? null : event.id })}
                >
                  <span className="block max-w-44 truncate">{event.name}</span>
                </Chip>
              ))}
            </div>
            {visible.length > 0 ? (
              <AnimatedList>
                {visible.map((solo, index) => (
                  <AnimatedItem key={solo.id} index={index}>
                    <SoloRow solo={solo} study={bySolo.get(solo.id)} today={today} />
                  </AnimatedItem>
                ))}
              </AnimatedList>
            ) : (
              <p className="text-muted-foreground py-6 text-center text-sm">{t("noMatches")}</p>
            )}
          </>
        )}
      </Section>

      <ProbespielRoomTour hasEvents={events.length > 0} onCreateEvent={() => setDialog("event")} />
      <EventDialog
        open={dialog === "event"}
        onClose={() => setDialog(null)}
        onCreated={(id) => router.push(`/probespiel/evento/${id}`)}
      />
      <SoloDialog
        open={dialog === "solo"}
        onClose={() => setDialog(null)}
        composers={composersOf(solos)}
      />
      <StudyDialog open={dialog === "study"} onClose={() => setDialog(null)} solos={solos} />
    </>
  );
}
