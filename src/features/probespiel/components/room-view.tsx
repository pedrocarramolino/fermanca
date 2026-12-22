"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTimeZone, useTranslations } from "next-intl";
import { CalendarPlus, ListPlus, NotebookPen, Plus, Search } from "lucide-react";
import { AnimatedItem, AnimatedList } from "@/components/ui/animated-list";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import type { CalendarDay } from "@/core/domain/calendar-day";
import {
  activeEvents,
  filterSolos,
  nextEvent,
  SOLO_STATUSES,
  STALE_DAYS,
  studyBySolo,
  type ProbespielEvent,
  type Solo,
  type SoloFilter,
  type StudyEntry,
} from "@/core/domain/probespiel";
import { EventCard } from "@/features/probespiel/components/event-card";
import { EventDialog } from "@/features/probespiel/components/event-dialog";
import { EventStage } from "@/features/probespiel/components/event-stage";
import { PageHeading } from "@/features/probespiel/components/page-heading";
import { ProbespielRoomTour } from "@/features/probespiel/components/probespiel-tour";
import { Section } from "@/features/probespiel/components/section";
import { SoloDialog } from "@/features/probespiel/components/solo-dialog";
import { SoloRow } from "@/features/probespiel/components/solo-row";
import { SoloStaff } from "@/features/probespiel/components/solo-staff";
import { StudyDialog } from "@/features/probespiel/components/study-dialog";
import { composersOf } from "@/features/probespiel/lib/composers";
import { DEFAULT_TIME_ZONE } from "@/lib/time-zone";
import { cn } from "@/lib/utils";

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
  const next = nextEvent(events, today);
  const others = active.filter((event) => event !== next);
  const program = (next?.soloIds ?? []).flatMap((id) => solos.find((solo) => solo.id === id) ?? []);
  const finishedCount = events.length - active.length;
  const visible = filterSolos(solos, events, bySolo, filter, today, timeZone);
  const filtering = Boolean(
    filter.query || filter.status || filter.eventId || filter.neverStudied || filter.stale,
  );
  const change = (changes: SoloFilter) => setFilter((current) => ({ ...current, ...changes }));

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <PageHeading title="Probespiel Room" />
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                type="button"
                size="icon"
                aria-label={t("add")}
                data-tour="probespiel-add"
                className="size-11 rounded-full"
              />
            }
          >
            <Plus className="size-5" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-auto min-w-52">
            <DropdownMenuItem className="min-h-11" onClick={() => setDialog("event")}>
              <CalendarPlus />
              {t("newEvent")}
            </DropdownMenuItem>
            <DropdownMenuItem className="min-h-11" onClick={() => setDialog("solo")}>
              <ListPlus />
              {t("newSolo")}
            </DropdownMenuItem>
            <DropdownMenuItem
              className="min-h-11"
              disabled={solos.length === 0}
              onClick={() => setDialog("study")}
            >
              <NotebookPen />
              {t("logStudy")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <EventStage
          event={next}
          solos={program}
          today={today}
          onCreateEvent={() => setDialog("event")}
        />
        <SoloStaff
          solos={program.length > 0 ? program : solos}
          bySolo={bySolo}
          today={today}
          onAddSolo={() => setDialog("solo")}
        />
      </div>

      {(others.length > 0 || finishedCount > 0) && (
        <Section
          title={t("otherEvents")}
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
          {others.length > 0 && (
            <AnimatedList>
              {others.map((event, index) => (
                <AnimatedItem key={event.id} index={index}>
                  <EventCard event={event} solos={solos} today={today} />
                </AnimatedItem>
              ))}
            </AnimatedList>
          )}
        </Section>
      )}

      {solos.length > 0 && (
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
                <span className="ml-1.5 tabular-nums opacity-65">
                  {solos.filter((solo) => solo.status === status).length}
                </span>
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
        </Section>
      )}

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
