"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTimeZone, useTranslations } from "next-intl";
import { ChevronRight, NotebookPen, Pencil, Play, Trash2 } from "lucide-react";
import { AnimatedItem, AnimatedList } from "@/components/ui/animated-list";
import { AnimatedNumber } from "@/components/ui/animated-number";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { LIST_ROW, LIST_ROW_PRESSABLE } from "@/components/ui/list-row";
import type { CalendarDay } from "@/core/domain/calendar-day";
import { formatDurationShort } from "@/core/domain/duration";
import {
  studyBySolo,
  type ProbespielEvent,
  type Solo,
  type StudyEntry,
} from "@/core/domain/probespiel";
import type { Locale } from "@/core/domain/user-settings";
import { deleteSolo } from "@/features/probespiel/application/actions";
import { ConfirmDialog } from "@/features/probespiel/components/form-dialog";
import { PageHeading } from "@/features/probespiel/components/page-heading";
import { Section } from "@/features/probespiel/components/section";
import { SoloDialog } from "@/features/probespiel/components/solo-dialog";
import { SoloStatusSelect } from "@/features/probespiel/components/solo-status-select";
import { StudyDialog } from "@/features/probespiel/components/study-dialog";
import { useRelativeDay } from "@/features/probespiel/components/use-relative-day";
import { composersOf, practiceHref } from "@/features/probespiel/lib/composers";
import { formatSessionDate } from "@/lib/format-date";
import { cn } from "@/lib/utils";

type ManualEntry = Extract<StudyEntry, { source: "manual" }>;

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function SoloView({
  solo,
  solos,
  events,
  study,
  today,
}: {
  solo: Solo;
  solos: Solo[];
  /** Solo los que lo tienen en su programa. */
  events: ProbespielEvent[];
  /** Solo lo estudiado de este solo. */
  study: StudyEntry[];
  today: CalendarDay;
}) {
  const t = useTranslations("Probespiel");
  const locale = useLocale() as Locale;
  const timeZone = useTimeZone();
  const router = useRouter();
  const relative = useRelativeDay(today);
  const [dialog, setDialog] = useState<"edit" | "study" | "delete" | null>(null);
  const [editingStudy, setEditingStudy] = useState<ManualEntry | undefined>();
  const totals = studyBySolo(study).get(solo.id);
  const close = () => setDialog(null);

  function openStudy(entry?: ManualEntry) {
    setEditingStudy(entry);
    setDialog("study");
  }

  function entryBody(entry: StudyEntry) {
    return (
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-baseline justify-between gap-x-3">
          <span className="text-sm font-bold">{formatSessionDate(entry.at, locale, timeZone)}</span>
          <span className="text-muted-foreground text-xs font-semibold">
            {[
              entry.minutes ? formatDurationShort(entry.minutes * 60) : null,
              entry.source === "session"
                ? null
                : entry.mockOk === null
                  ? t("byHand")
                  : `${t("mock.title")}: ${entry.mockOk ? t("mock.good") : t("mock.toReview")}`,
            ]
              .filter(Boolean)
              .join(" · ")}
          </span>
        </span>
        {entry.notes && (
          <span className="text-muted-foreground mt-1 block text-sm break-words whitespace-pre-line">
            {entry.notes}
          </span>
        )}
      </span>
    );
  }

  return (
    <>
      <PageHeading
        title={solo.title}
        eyebrow={solo.composer ?? undefined}
        subtitle={solo.section ?? undefined}
        back={{ href: "/probespiel", label: "Probespiel Room" }}
      />

      <div className="flex flex-wrap items-center gap-3">
        <SoloStatusSelect solo={solo} />
        <Button
          className="h-12 flex-1 rounded-full text-base font-bold"
          render={<Link href={practiceHref([solo])} />}
          nativeButton={false}
        >
          <Play className="size-4" aria-hidden />
          {t("practice")}
        </Button>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {[
          { label: t("stats.time"), value: formatDurationShort((totals?.minutes ?? 0) * 60) },
          { label: t("stats.times"), value: String(totals?.count ?? 0) },
          {
            label: t("stats.last"),
            value: totals ? capitalize(relative.ofInstant(totals.last)) : "–",
          },
        ].map(({ label, value }) => (
          <Card key={label} className="gap-1 rounded-2xl p-3.5">
            <p className="text-muted-foreground text-xs font-semibold">{label}</p>
            <p className="text-[15px] leading-tight font-extrabold tracking-tight sm:text-lg">
              <AnimatedNumber text={value} />
            </p>
          </Card>
        ))}
      </div>

      {solo.notes && (
        <Section title={t("notes")}>
          <p className="text-sm leading-relaxed break-words whitespace-pre-line">{solo.notes}</p>
        </Section>
      )}

      {events.length > 0 && (
        <Section title={t("inEvents")}>
          <ul className="flex flex-col gap-2">
            {events.map((event) => (
              <li key={event.id}>
                <Link
                  href={`/probespiel/evento/${event.id}`}
                  className={cn(LIST_ROW, LIST_ROW_PRESSABLE, "flex items-center gap-3")}
                >
                  <span className="min-w-0 flex-1 truncate font-bold">{event.name}</span>
                  <span className="text-muted-foreground shrink-0 text-xs font-semibold">
                    {event.finished ? t("finished") : event.date && relative.ofDay(event.date)}
                  </span>
                  <ChevronRight className="text-muted-foreground size-4 shrink-0" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section
        title={t("history")}
        action={
          <Button variant="ghost" size="sm" onClick={() => openStudy()}>
            <NotebookPen className="size-4" aria-hidden />
            {t("logStudy")}
          </Button>
        }
      >
        {study.length > 0 ? (
          <AnimatedList>
            {study.map((entry, index) => (
              <AnimatedItem key={entry.id} index={index}>
                {entry.source === "session" ? (
                  <Link
                    href={`/session/${entry.sessionId}`}
                    className={cn(LIST_ROW, LIST_ROW_PRESSABLE, "flex items-center gap-3")}
                  >
                    {entryBody(entry)}
                    <ChevronRight className="text-muted-foreground size-4 shrink-0" aria-hidden />
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => openStudy(entry)}
                    className={cn(
                      LIST_ROW,
                      LIST_ROW_PRESSABLE,
                      "flex w-full items-center gap-3 text-left",
                    )}
                  >
                    {entryBody(entry)}
                    <Pencil className="text-muted-foreground size-4 shrink-0" aria-hidden />
                  </button>
                )}
              </AnimatedItem>
            ))}
          </AnimatedList>
        ) : (
          <p className="text-muted-foreground text-sm">{t("noHistory")}</p>
        )}
      </Section>

      <div className="border-foreground/10 flex flex-wrap gap-x-1 border-t pt-3 *:mr-2.5 *:-ml-2.5 *:h-10">
        <Button variant="ghost" size="sm" onClick={() => setDialog("edit")}>
          <Pencil className="size-4" aria-hidden />
          {t("edit")}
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

      <SoloDialog
        open={dialog === "edit"}
        onClose={close}
        editing={solo}
        composers={composersOf(solos)}
      />
      <StudyDialog
        open={dialog === "study"}
        onClose={close}
        solos={[solo]}
        editing={editingStudy}
      />
      <ConfirmDialog
        open={dialog === "delete"}
        onClose={close}
        title={t("deleteSoloTitle", { name: solo.title })}
        description={t("deleteSoloDescription")}
        onConfirm={async () => {
          await deleteSolo(solo.id);
          router.replace("/probespiel");
        }}
      />
    </>
  );
}
