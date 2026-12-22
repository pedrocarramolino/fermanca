"use client";

import { useOptimistic, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import {
  Archive,
  ArchiveRestore,
  ChevronDown,
  ChevronUp,
  Music,
  Pencil,
  Play,
  Plus,
  Shuffle,
  Trash2,
  X,
} from "lucide-react";
import { AnimatedItem, AnimatedList } from "@/components/ui/animated-list";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { dayKey, type CalendarDay } from "@/core/domain/calendar-day";
import {
  eventProgress,
  moveItem,
  studyBySolo,
  type ProbespielEvent,
  type Solo,
  type StudyEntry,
} from "@/core/domain/probespiel";
import type { Locale } from "@/core/domain/user-settings";
import {
  addSolosToEvent,
  deleteEvent,
  removeSoloFromEvent,
  reorderEventSolos,
  setEventFinished,
} from "@/features/probespiel/application/actions";
import { eventDetails } from "@/features/probespiel/components/event-card";
import { EventDialog } from "@/features/probespiel/components/event-dialog";
import { EventNoticeHint } from "@/features/probespiel/components/event-notice-hint";
import { EventProgressBar } from "@/features/probespiel/components/event-progress-bar";
import { ConfirmDialog } from "@/features/probespiel/components/form-dialog";
import { PageHeading } from "@/features/probespiel/components/page-heading";
import { Section } from "@/features/probespiel/components/section";
import { SoloDialog } from "@/features/probespiel/components/solo-dialog";
import { SoloPickerDialog } from "@/features/probespiel/components/solo-picker-dialog";
import { SoloRow } from "@/features/probespiel/components/solo-row";
import { useRelativeDay } from "@/features/probespiel/components/use-relative-day";
import { composersOf, practiceHref } from "@/features/probespiel/lib/composers";
import { reloadIfStaleVersion } from "@/lib/app-version";

/** Con más solos la sesión saldría larguísima: se quedan los primeros. */
const MAX_PRACTICE_SOLOS = 6;

export function EventView({
  event,
  solos,
  study,
  today,
}: {
  event: ProbespielEvent;
  solos: Solo[];
  study: StudyEntry[];
  today: CalendarDay;
}) {
  const t = useTranslations("Probespiel");
  const locale = useLocale() as Locale;
  const router = useRouter();
  const relative = useRelativeDay(today);
  const [dialog, setDialog] = useState<"edit" | "add" | "new" | "delete" | null>(null);
  const [ordering, setOrdering] = useState(false);
  const [failed, setFailed] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [soloIds, setSoloIds] = useOptimistic(event.soloIds);
  const bySolo = studyBySolo(study);
  const inEvent = soloIds.flatMap((id) => solos.find((solo) => solo.id === id) ?? []);
  const others = solos.filter((solo) => !soloIds.includes(solo.id));
  const progress = eventProgress({ soloIds }, solos);
  const toPractice = inEvent.filter((solo) => solo.status !== "ready").slice(0, MAX_PRACTICE_SOLOS);
  const close = () => setDialog(null);

  function run(action: () => Promise<void>, nextIds?: typeof soloIds) {
    setFailed(false);
    startTransition(async () => {
      if (nextIds) setSoloIds(nextIds);
      try {
        await action();
      } catch (error) {
        if (!reloadIfStaleVersion(error)) setFailed(true);
      }
    });
  }

  function move(index: number, offset: number) {
    // Solo los que existen: así la posición es la que se ve en pantalla.
    const next = moveItem(
      inEvent.map((solo) => solo.id),
      index,
      index + offset,
    );
    run(() => reorderEventSolos(event.id, next), next);
  }

  return (
    <>
      <PageHeading
        title={event.name}
        eyebrow={
          event.finished ? t("finished") : event.date ? relative.ofDay(event.date) : undefined
        }
        subtitle={eventDetails(event, locale) || undefined}
        back={{ href: "/probespiel", label: "Probespiel Room" }}
      />

      {inEvent.length > 0 && (
        <Card className="gap-5 rounded-3xl p-5">
          <EventProgressBar progress={progress} />
          {!event.finished &&
            (toPractice.length > 0 ? (
              <Button
                className="h-12 rounded-full text-base font-bold"
                render={<Link href={practiceHref(toPractice)} />}
                nativeButton={false}
              >
                <Play className="size-4" aria-hidden />
                {t("practicePending", { count: toPractice.length })}
              </Button>
            ) : (
              <p className="text-primary text-center text-sm font-bold">{t("allReady")}</p>
            ))}
          {!event.finished && (
            <Button
              variant="outline"
              className="-mt-2 h-12 rounded-full text-base font-bold"
              render={<Link href={`/probespiel/evento/${event.id}/simulacro`} />}
              nativeButton={false}
            >
              <Shuffle className="size-4" aria-hidden />
              {t("mock.cta")}
            </Button>
          )}
        </Card>
      )}

      {event.notify && !event.finished && event.date && event.date > dayKey(today) && (
        <EventNoticeHint />
      )}

      {event.notes && (
        <p className="text-sm leading-relaxed break-words whitespace-pre-line">{event.notes}</p>
      )}
      {failed && (
        <p role="alert" className="text-destructive text-sm">
          {t("saveError")}
        </p>
      )}

      <Section
        title={t("program")}
        action={
          inEvent.length > 1 && (
            <Button variant="ghost" size="sm" onClick={() => setOrdering((value) => !value)}>
              {ordering ? t("done") : t("reorder")}
            </Button>
          )
        }
      >
        {inEvent.length > 0 ? (
          <AnimatedList>
            {inEvent.map((solo, index) => (
              <AnimatedItem key={solo.id} index={index}>
                <SoloRow
                  solo={solo}
                  study={bySolo.get(solo.id)}
                  today={today}
                  leading={
                    <span className="text-muted-foreground w-5 shrink-0 text-center text-sm font-extrabold tabular-nums">
                      {index + 1}
                    </span>
                  }
                  trailing={
                    ordering ? (
                      <span className="-my-1 flex flex-col">
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          disabled={index === 0}
                          aria-label={t("moveUp", { name: solo.title })}
                          onClick={() => move(index, -1)}
                        >
                          <ChevronUp className="size-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          disabled={index === inEvent.length - 1}
                          aria-label={t("moveDown", { name: solo.title })}
                          onClick={() => move(index, 1)}
                        >
                          <ChevronDown className="size-4" />
                        </Button>
                      </span>
                    ) : (
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="text-muted-foreground -mr-2"
                        aria-label={t("removeFromEvent", { name: solo.title })}
                        onClick={() =>
                          run(
                            () => removeSoloFromEvent(event.id, solo.id),
                            soloIds.filter((id) => id !== solo.id),
                          )
                        }
                      >
                        <X className="size-4" />
                      </Button>
                    )
                  }
                />
              </AnimatedItem>
            ))}
          </AnimatedList>
        ) : (
          <EmptyState icon={Music} text={t("emptyEvent")} />
        )}
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            className="h-11 flex-1 rounded-full"
            onClick={() => setDialog("new")}
          >
            <Plus className="size-4" aria-hidden />
            {t("newSolo")}
          </Button>
          {others.length > 0 && (
            <Button
              variant="outline"
              className="h-11 flex-1 rounded-full"
              onClick={() => setDialog("add")}
            >
              {t("addExisting")}
            </Button>
          )}
        </div>
      </Section>

      <div className="border-foreground/10 flex flex-wrap gap-2 border-t pt-4">
        <Button variant="ghost" size="sm" onClick={() => setDialog("edit")}>
          <Pencil className="size-4" aria-hidden />
          {t("edit")}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          disabled={isPending}
          onClick={() => run(() => setEventFinished(event.id, !event.finished))}
        >
          {event.finished ? (
            <ArchiveRestore className="size-4" aria-hidden />
          ) : (
            <Archive className="size-4" aria-hidden />
          )}
          {event.finished ? t("reactivate") : t("finish")}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="text-destructive hover:text-destructive"
          onClick={() => setDialog("delete")}
        >
          <Trash2 className="size-4" aria-hidden />
          {t("delete")}
        </Button>
      </div>

      <EventDialog open={dialog === "edit"} onClose={close} editing={event} />
      <SoloDialog
        open={dialog === "new"}
        onClose={close}
        eventId={event.id}
        composers={composersOf(solos)}
      />
      <SoloPickerDialog
        open={dialog === "add"}
        onClose={close}
        title={t("addExisting")}
        solos={others}
        onPick={(picked) =>
          addSolosToEvent(
            event.id,
            picked.map((solo) => solo.id),
          )
        }
      />
      <ConfirmDialog
        open={dialog === "delete"}
        onClose={close}
        title={t("deleteEventTitle", { name: event.name })}
        description={t("deleteEventDescription")}
        onConfirm={async () => {
          await deleteEvent(event.id);
          router.replace("/probespiel");
        }}
      />
    </>
  );
}
