"use client";

import { Fragment } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { CalendarPlus, ChevronRight, ListPlus, Play, Shuffle } from "lucide-react";
import { AnimatedNumber } from "@/components/ui/animated-number";
import { Button } from "@/components/ui/button";
import type { CalendarDay } from "@/core/domain/calendar-day";
import { daysUntil } from "@/core/domain/calendar-event";
import type { ProbespielEvent, Solo } from "@/core/domain/probespiel";
import type { Locale } from "@/core/domain/user-settings";
import { eventDetails } from "@/features/probespiel/components/event-card";
import { MAX_PRACTICE_SOLOS, practiceHref } from "@/features/probespiel/lib/composers";
import { cn } from "@/lib/utils";

const PILL =
  "h-13 min-w-0 flex-1 rounded-full px-4 text-base font-bold max-[359px]:px-2 max-[359px]:[&_svg]:hidden";
const PRIMARY = "bg-white text-[oklch(0.38_0.09_183)] hover:bg-white/90";
const GLASS = "bg-white/12 text-white ring-1 ring-white/25 hover:bg-white/20 hover:text-white";

/**
 * El próximo evento como un escenario: el telón se abre al entrar y debajo
 * del foco está cuánto falta. Sin ninguno a la vista, invita a crearlo.
 */
export function EventStage({
  event,
  solos,
  today,
  onCreateEvent,
}: {
  event: ProbespielEvent | undefined;
  /** Los del evento, en el orden del programa. */
  solos: Solo[];
  today: CalendarDay;
  onCreateEvent: () => void;
}) {
  const t = useTranslations("Probespiel");
  const locale = useLocale() as Locale;
  const days = event?.date ? daysUntil(event.date, today) : null;
  const ready = solos.filter((solo) => solo.status === "ready").length;
  const toPractice = solos.filter((solo) => solo.status !== "ready").slice(0, MAX_PRACTICE_SOLOS);

  return (
    <section
      aria-labelledby="stage-title"
      className="relative -mx-4 flex flex-col justify-center overflow-hidden rounded-[2rem] bg-[radial-gradient(75%_60%_at_50%_0%,oklch(0.7_0.12_180)_0%,oklch(0.5_0.1_183)_38%,oklch(0.33_0.06_184)_72%,oklch(0.25_0.045_185)_100%)] px-7 pt-9 pb-6 text-white shadow-[0_30px_50px_-28px_rgba(0,50,45,0.9)] sm:mx-0 sm:px-12"
    >
      <span
        aria-hidden
        className="fm-spotlight absolute top-0 left-1/2 h-72 w-80 -translate-x-1/2 bg-linear-to-b from-white/22 to-transparent [clip-path:polygon(43%_0,57%_0,100%_100%,0_100%)]"
      />
      <span aria-hidden className="fm-curtain absolute inset-y-0 left-0 w-1/2 origin-left" />
      <span aria-hidden className="fm-curtain absolute inset-y-0 right-0 w-1/2 origin-right" />

      <div className="relative mx-auto flex w-full max-w-md flex-col items-center text-center">
        {event ? (
          <>
            {days !== null && (
              <p className="flex flex-col items-center">
                <span className="text-xs font-bold tracking-[0.16em] text-balance text-white/80 uppercase">
                  {days === 0 ? t("stage.curtainToday") : t("stage.curtain")}
                </span>
                {days === 0 ? (
                  <span className="mt-3 text-6xl leading-none font-extrabold tracking-tight">
                    {t("stage.today")}
                  </span>
                ) : (
                  <>
                    <span className="mt-2 text-[5.75rem] leading-[0.9] font-extrabold tracking-tighter">
                      <AnimatedNumber text={String(days)} />
                    </span>
                    <span className="text-lg font-bold">{t("stage.days", { count: days })}</span>
                  </>
                )}
              </p>
            )}
            <h2
              id="stage-title"
              className={cn(
                "max-w-full leading-tight font-extrabold text-balance break-words",
                days === null ? "text-3xl" : "mt-4 text-xl",
              )}
            >
              <Link
                href={`/probespiel/evento/${event.id}`}
                className="rounded-lg focus-visible:ring-3 focus-visible:ring-white/60 focus-visible:outline-none"
              >
                {event.name}
                <ChevronRight
                  className="ml-0.5 inline size-5 align-[-0.2em] text-white/70"
                  aria-hidden
                />
              </Link>
            </h2>
            <p className="mt-1 text-sm text-balance break-words text-white/80">
              {/* Cada dato entero en su línea: "11 ene 2027" no se parte. */}
              {(eventDetails(event, locale) || t("stage.noDate"))
                .split("\u00a0· ")
                .map((part, index, parts) => (
                  <Fragment key={index}>
                    {index > 0 && " "}
                    <span className="inline-block max-w-full">
                      {index < parts.length - 1 ? `${part} ·` : part}
                    </span>
                  </Fragment>
                ))}
            </p>

            {solos.length > 0 && (
              <>
                <div className="mt-5 flex w-full gap-1.5" aria-hidden>
                  {solos.map((solo, index) => (
                    <span
                      key={solo.id}
                      className={cn(
                        "h-2 flex-1 rounded-full transition-colors duration-500",
                        solo.status === "ready" ? "fm-pop-in bg-white" : "bg-white/22",
                      )}
                      style={{ animationDelay: `${700 + index * 70}ms` }}
                    />
                  ))}
                </div>
                <p className="mt-2 text-sm font-semibold text-white/90">
                  {ready === solos.length
                    ? t("allReady")
                    : t("readyOf", { ready, total: solos.length })}
                </p>
              </>
            )}

            <div data-tour="probespiel-stage" className="mt-5 flex w-full max-w-sm gap-2.5">
              {solos.length === 0 ? (
                <Button
                  className={cn(PILL, PRIMARY)}
                  render={<Link href={`/probespiel/evento/${event.id}`} />}
                  nativeButton={false}
                >
                  <ListPlus className="size-4" aria-hidden />
                  {t("stage.addSolos")}
                </Button>
              ) : (
                <>
                  {toPractice.length > 0 && (
                    <Button
                      className={cn(PILL, PRIMARY)}
                      render={<Link href={practiceHref(toPractice)} />}
                      nativeButton={false}
                    >
                      <Play className="size-4" aria-hidden />
                      {t("practice")}
                    </Button>
                  )}
                  <Button
                    className={cn(PILL, toPractice.length > 0 ? GLASS : PRIMARY)}
                    render={<Link href={`/probespiel/evento/${event.id}/simulacro`} />}
                    nativeButton={false}
                  >
                    <Shuffle className="size-4" aria-hidden />
                    {t("stage.mock")}
                  </Button>
                </>
              )}
            </div>
          </>
        ) : (
          <>
            <h2 id="stage-title" className="text-2xl leading-tight font-extrabold text-balance">
              {t("stage.emptyTitle")}
            </h2>
            <p className="mt-2 max-w-xs text-sm text-balance text-white/85">
              {t("stage.emptyText")}
            </p>
            <div data-tour="probespiel-stage" className="mt-6 flex w-full max-w-xs">
              <Button type="button" className={cn(PILL, PRIMARY)} onClick={onCreateEvent}>
                <CalendarPlus className="size-4" aria-hidden />
                {t("newEvent")}
              </Button>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
