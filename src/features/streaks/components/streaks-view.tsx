import { dayKey, type CalendarDay } from "@/core/domain/calendar-day";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Award, Check, Flame, Percent } from "lucide-react";
import { AnimatedNumber } from "@/components/ui/animated-number";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import {
  activityHeatmap,
  bestStreakDays,
  currentStreakDays,
  streakMilestone,
  weeklyCompliance,
} from "@/core/domain/streaks";
import { StatTile } from "@/features/statistics/components/stat-tile";
import { ActivityHeatmap } from "@/features/streaks/components/activity-heatmap";

const HEATMAP_WEEKS = 26;

export function StreaksView({ byDay, today }: { byDay: Map<string, number>; today: CalendarDay }) {
  const t = useTranslations("Streaks");
  const tEmpty = useTranslations("EmptyState");

  if (byDay.size === 0) {
    return (
      <EmptyState
        icon={Flame}
        text={t("empty")}
        action={
          <Button
            render={<Link href="/" />}
            nativeButton={false}
            className="h-10 rounded-full px-5"
          >
            {tEmpty("practice")}
          </Button>
        }
      />
    );
  }

  const current = currentStreakDays(byDay, today);
  const milestone = streakMilestone(current);
  const practicedToday = byDay.has(dayKey(today));

  return (
    <>
      <Card className="gap-5 rounded-3xl p-5 sm:p-6">
        <div className="flex items-center gap-4">
          <span
            data-lit={current > 0 || undefined}
            className="bg-foreground/6 text-muted-foreground grid size-16 shrink-0 place-items-center rounded-3xl data-[lit]:bg-orange-400/18 data-[lit]:text-orange-500 sm:size-20"
          >
            <Flame
              className={
                current > 0 ? "fm-flame size-9 fill-orange-400/60 sm:size-11" : "size-9 sm:size-11"
              }
              strokeWidth={1.8}
              aria-hidden
            />
          </span>
          <div className="min-w-0">
            <p className="text-muted-foreground text-xs font-bold">{t("current")}</p>
            <p className="text-3xl leading-tight font-extrabold tracking-tight sm:text-4xl">
              <AnimatedNumber text={t("days", { count: current })} />
            </p>
            <p className="text-muted-foreground flex items-start gap-1 text-sm font-semibold">
              {practicedToday && (
                <Check className="text-primary fm-pop-in mt-0.5 size-4 shrink-0" aria-hidden />
              )}
              {practicedToday
                ? t("practicedToday")
                : current > 0
                  ? t("practiceToKeep")
                  : t("practiceToStart")}
            </p>
          </div>
        </div>

        {milestone && (
          <div className="flex flex-col gap-2">
            <div className="bg-foreground/7 h-2.5 overflow-hidden rounded-full">
              <div
                className="fm-grow-x h-full rounded-full bg-linear-to-r from-orange-400 to-orange-500"
                style={{ width: `${milestone.percentage}%` }}
              />
            </div>
            <p className="text-muted-foreground text-xs font-semibold">
              {t("nextMilestone", { count: milestone.target - current, target: milestone.target })}
            </p>
          </div>
        )}
      </Card>

      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        <StatTile
          label={t("best")}
          value={t("days", { count: bestStreakDays(byDay) })}
          icon={Award}
          index={1}
        />
        <StatTile
          label={t("weeklyCompliance")}
          value={`${weeklyCompliance(byDay, today).percentage}%`}
          icon={Percent}
          index={2}
        />
      </div>

      <Card className="rounded-3xl">
        <CardHeader>
          <CardTitle as="h2" className="text-base">
            {t("activityCalendar")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ActivityHeatmap
            weeks={activityHeatmap(byDay, HEATMAP_WEEKS, today)}
            todayKey={dayKey(today)}
          />
        </CardContent>
      </Card>
    </>
  );
}
