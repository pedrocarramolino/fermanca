"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import { CheckCircle2, Flame, Pencil, Target } from "lucide-react";
import { Burst } from "@/components/ui/burst";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDurationShort } from "@/core/domain/duration";
import { parseWeeklyGoalHours, weeklyGoalProgress } from "@/core/domain/weekly-goal";
import {
  GoalTargetFields,
  hoursToText,
} from "@/features/weekly-goals/components/goal-target-fields";
import {
  saveWeeklyGoal,
  setWeeklyGoalCompleted,
} from "@/features/weekly-goals/application/actions";
import { ShareWeeklyGoalButton } from "@/features/weekly-goals/components/share-weekly-goal-button";
import type { WeeklyGoal, WeeklyPractice } from "@/core/domain/weekly-goal";

const DEFAULT_TARGET_DAYS = 5;
const DEFAULT_TARGET_HOURS = 10;

/** Radio y grosor del anillo de horas, en unidades del viewBox (120). */
const RING_RADIUS = 50;
const RING_STROKE = 12;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;

/**
 * Inicio, arriba: el objetivo semanal en "widgets" (rediseño de diciembre
 * de 2026). Un anillo grande con las horas, y al lado la racha y los días
 * practicados. Sin objetivo (cada lunes, o quien nunca puso uno) los widgets
 * salen igual con lo practicado, y debajo se ofrece repetir el último o
 * elegir uno. El formulario solo aparece al pedirlo.
 */
export function WeeklyGoalCard({
  initialGoal,
  previousGoal,
  practice,
  streakDays,
}: {
  initialGoal: WeeklyGoal | null;
  /** El último objetivo puesto, si el de esta semana aún no existe. */
  previousGoal: WeeklyGoal | null;
  practice: WeeklyPractice;
  streakDays: number;
}) {
  const t = useTranslations("WeeklyGoal");
  const router = useRouter();
  const [goal, setGoal] = useState(initialGoal);
  const [editing, setEditing] = useState(false);
  const suggestion = initialGoal ?? previousGoal;
  const [days, setDays] = useState(suggestion?.targetDays ?? DEFAULT_TARGET_DAYS);
  const locale = useLocale();
  const [hoursText, setHoursText] = useState(() =>
    hoursToText(suggestion ? suggestion.targetSeconds / 3600 : DEFAULT_TARGET_HOURS, locale),
  );
  const hours = parseWeeklyGoalHours(hoursText);
  const [isPending, startTransition] = useTransition();
  const [saveError, setSaveError] = useState<string | null>(null);

  function save(targetDays: number, targetHours: number) {
    setSaveError(null);
    startTransition(async () => {
      try {
        const saved = await saveWeeklyGoal(targetDays, targetHours);
        setGoal(saved);
        setEditing(false);
        router.refresh();
      } catch {
        setSaveError(t("form.saveError"));
      }
    });
  }

  // Cancelar descarta lo tocado: al volver a abrir sale lo guardado.
  function handleCancel() {
    const base = goal ?? previousGoal;
    setDays(base?.targetDays ?? DEFAULT_TARGET_DAYS);
    setHoursText(hoursToText(base ? base.targetSeconds / 3600 : DEFAULT_TARGET_HOURS, locale));
    setSaveError(null);
    setEditing(false);
  }

  // Solo al marcarlo, no cada vez que se vuelve a Inicio.
  const [celebrating, setCelebrating] = useState(false);

  function handleMarkCompleted() {
    if (!goal) return;
    startTransition(async () => {
      const updated = await setWeeklyGoalCompleted(goal.id, true);
      setCelebrating(true);
      setGoal(updated);
      router.refresh();
    });
  }

  if (editing) {
    return (
      <Card className="fm-pop-soft rounded-3xl">
        <CardHeader>
          <CardTitle as="h2" className="flex items-center gap-1.5 text-base">
            <Target className="size-4" aria-hidden />
            {t("title")}
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <GoalTargetFields
            idPrefix="goal"
            days={days}
            onDaysChange={setDays}
            hoursText={hoursText}
            onHoursTextChange={setHoursText}
            daysLabel={t("form.days")}
            hoursLabel={t("form.hours")}
          />
          {saveError && <p className="text-destructive text-sm">{saveError}</p>}
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              className="h-11 rounded-full px-3.5 sm:px-5"
              onClick={handleCancel}
              disabled={isPending}
            >
              {t("form.cancel")}
            </Button>
            <Button
              type="button"
              className="h-11 min-w-0 flex-1 rounded-full"
              onClick={() => hours !== null && save(days, hours)}
              disabled={isPending || hours === null}
            >
              {isPending ? t("form.saving") : t("form.save")}
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  const progress = goal ? weeklyGoalProgress(practice, goal) : null;
  const ringFill = ((progress?.secondsPercentage ?? 0) / 100) * RING_LENGTH;
  const dayDots = goal?.targetDays ?? 7;

  return (
    <section aria-labelledby="weekly-goal-title" className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {/* Semana: el anillo de horas. */}
        <Card
          className="fm-stagger relative row-span-2 gap-0 rounded-3xl p-4 sm:row-span-1"
          style={{ "--i": 0 } as React.CSSProperties}
        >
          <div className="flex items-start justify-between">
            <h2
              id="weekly-goal-title"
              className="text-muted-foreground text-xs font-bold tracking-wider uppercase"
            >
              {t("weekLabel")}
            </h2>
            {goal && (
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="-mt-1.5 -mr-1.5"
                aria-label={t("editGoal")}
                onClick={() => setEditing(true)}
              >
                <Pencil className="size-3.5" aria-hidden />
              </Button>
            )}
          </div>
          <div className="relative mx-auto mt-2 aspect-square w-full max-w-36 sm:max-w-32">
            <svg viewBox="0 0 120 120" className="size-full -rotate-90" aria-hidden>
              <circle
                cx="60"
                cy="60"
                r={RING_RADIUS}
                fill="none"
                strokeWidth={RING_STROKE}
                className="stroke-foreground/8"
              />
              {ringFill > 0 && (
                <circle
                  cx="60"
                  cy="60"
                  r={RING_RADIUS}
                  fill="none"
                  strokeWidth={RING_STROKE}
                  strokeLinecap="round"
                  className="fm-ring-fill stroke-primary"
                  strokeDasharray={`${ringFill} ${RING_LENGTH}`}
                  style={{ "--ring-fill": ringFill } as React.CSSProperties}
                />
              )}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              {goal && progress ? (
                <>
                  <span className="fm-pop-in text-2xl leading-none font-extrabold tracking-tight tabular-nums [animation-delay:500ms]">
                    {progress.secondsPercentage}%
                  </span>
                  <span className="mt-1 text-xs leading-tight font-bold tabular-nums">
                    {formatDurationShort(practice.practicedSeconds)}
                  </span>
                  <span className="text-muted-foreground text-[11px] leading-tight font-semibold">
                    {t("hoursOf", { target: formatDurationShort(goal.targetSeconds) })}
                  </span>
                </>
              ) : (
                <span className="fm-pop-in max-w-[4.5rem] text-lg leading-tight font-extrabold tracking-tight tabular-nums [animation-delay:500ms]">
                  {formatDurationShort(practice.practicedSeconds)}
                </span>
              )}
            </div>
          </div>
          <p className="text-muted-foreground mt-auto pt-3 text-center text-xs font-semibold">
            {!goal || !progress
              ? t("practicedThisWeek")
              : goal.completed || progress.reached
                ? t("reachedShort")
                : t("remaining", {
                    time: formatDurationShort(goal.targetSeconds - practice.practicedSeconds),
                  })}
          </p>
        </Card>

        {/* Racha: lleva a su pestaña. */}
        <Card
          className="fm-stagger gap-0 rounded-3xl p-0 transition-transform active:scale-[0.98]"
          style={{ "--i": 1 } as React.CSSProperties}
        >
          <Link
            href="/streaks"
            className="focus-visible:ring-ring/50 flex h-full flex-col rounded-3xl p-4 focus-visible:ring-3 focus-visible:outline-none"
          >
            <span className="text-muted-foreground text-xs font-bold tracking-wider uppercase">
              {t("streakLabel")}
            </span>
            <span className="mt-1.5 flex items-center gap-1.5 text-3xl leading-none font-extrabold tracking-tight tabular-nums sm:my-auto sm:text-5xl">
              <Flame
                className={
                  streakDays > 0
                    ? "fm-flame size-6 fill-orange-300 text-orange-500 sm:size-9"
                    : "text-muted-foreground size-6 sm:size-9"
                }
                aria-hidden
              />
              {streakDays}
            </span>
            <span className="text-muted-foreground mt-1 text-xs font-semibold">
              {t("streakDays", { count: streakDays })}
            </span>
          </Link>
        </Card>

        {/* Días: una ficha por día objetivo (o por día de la semana si no
            hay objetivo) que se rellena al practicar. */}
        <Card
          className="fm-stagger gap-0 rounded-3xl p-4"
          style={{ "--i": 2 } as React.CSSProperties}
        >
          <span className="text-muted-foreground text-xs font-bold tracking-wider uppercase">
            {t("daysLabelShort")}
          </span>
          <span className="mt-1.5 text-3xl leading-none font-extrabold tracking-tight tabular-nums sm:my-auto sm:text-5xl">
            {practice.practicedDays}
            <span className="text-muted-foreground text-base font-bold sm:text-xl">
              {" "}
              / {dayDots}
            </span>
          </span>
          <div className="flex gap-1 pt-3 sm:pt-0">
            {Array.from({ length: dayDots }, (_, index) => (
              <div
                key={index}
                className={`h-2 flex-1 rounded-full ${
                  index < practice.practicedDays ? "fm-pop-in bg-primary" : "bg-foreground/10"
                }`}
                style={
                  index < practice.practicedDays
                    ? { animationDelay: `${450 + index * 90}ms` }
                    : undefined
                }
              />
            ))}
          </div>
        </Card>
      </div>

      {!goal || !progress ? (
        <Card
          className="fm-stagger gap-3 rounded-3xl p-4 sm:flex-row sm:items-center sm:justify-between"
          style={{ "--i": 3 } as React.CSSProperties}
        >
          <div className="flex min-w-0 items-center gap-3">
            <span className="bg-primary/12 text-primary flex size-10 shrink-0 items-center justify-center rounded-2xl">
              <Target className="size-5" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="text-[15px] leading-snug font-extrabold">{t("noGoalTitle")}</p>
              <p className="text-muted-foreground text-xs font-semibold">
                {previousGoal
                  ? t("noGoalPrevious", {
                      days: previousGoal.targetDays,
                      hours: formatDurationShort(previousGoal.targetSeconds),
                    })
                  : t("noGoalHint")}
              </p>
            </div>
          </div>
          {saveError && <p className="text-destructive text-sm">{saveError}</p>}
          <div className="flex shrink-0 gap-2">
            {previousGoal && (
              <Button
                type="button"
                className="h-10 flex-1 rounded-full px-5"
                onClick={() => save(previousGoal.targetDays, previousGoal.targetSeconds / 3600)}
                disabled={isPending}
              >
                {isPending ? t("form.saving") : t("repeatGoal")}
              </Button>
            )}
            <Button
              type="button"
              variant={previousGoal ? "outline" : "default"}
              className="h-10 flex-1 rounded-full px-5"
              onClick={() => {
                setSaveError(null);
                setEditing(true);
              }}
              disabled={isPending}
            >
              {previousGoal ? t("changeGoal") : t("setGoal")}
            </Button>
          </div>
        </Card>
      ) : goal.completed ? (
        <Card className="fm-pop-soft relative flex-row flex-wrap items-center justify-between gap-2 overflow-visible rounded-3xl px-4 py-3">
          <div className="text-primary flex items-center gap-1.5 text-sm font-semibold">
            <CheckCircle2 className="size-4" aria-hidden />
            {t("completed")}
            {celebrating && <Burst colors={["#14b8a6", "#5eead4", "#fbbf24", "#fb923c"]} />}
          </div>
          <ShareWeeklyGoalButton goal={goal} progress={progress} />
        </Card>
      ) : (
        progress.reached && (
          <Button
            type="button"
            className="fm-pop-in"
            onClick={handleMarkCompleted}
            disabled={isPending}
          >
            <CheckCircle2 className="size-4" aria-hidden />
            {t("markCompleted")}
          </Button>
        )
      )}
    </section>
  );
}
