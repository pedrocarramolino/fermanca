import type { CalendarDay } from "@/core/domain/calendar-day";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { CalendarCheck, ChartNoAxesColumn, ChevronRight, Clock, Hourglass } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { formatDurationShort } from "@/core/domain/duration";
import type { Session } from "@/core/domain/session";
import {
  averageSessionSeconds,
  categoryBreakdown,
  foldIntoOthers,
  monthlySeries,
  sessionsCount,
  totalPracticedSeconds,
  weeklySeries,
} from "@/core/domain/session-statistics";
import { SessionHistoryItem } from "@/features/history/components/session-history-item";
import { CategoryBreakdownChart } from "@/features/statistics/components/category-breakdown-chart";
import { MonthlyTrendChart } from "@/features/statistics/components/monthly-trend-chart";
import { StatTile } from "@/features/statistics/components/stat-tile";
import { WeeklyChart } from "@/features/statistics/components/weekly-chart";

const RECENT_SESSIONS_PREVIEW = 3;

export function StatisticsView({
  sessions,
  today,
  timeZone,
}: {
  sessions: Session[];
  today: CalendarDay;
  timeZone: string;
}) {
  const t = useTranslations("Statistics");
  const tEmpty = useTranslations("EmptyState");

  return (
    <>
      {sessionsCount(sessions) > 0 ? (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
            <StatTile
              label={t("totalTime")}
              value={formatDurationShort(totalPracticedSeconds(sessions))}
              icon={Clock}
              className="col-span-2 sm:col-span-1"
            />
            <StatTile
              label={t("sessionsCount")}
              value={String(sessionsCount(sessions))}
              icon={CalendarCheck}
              index={1}
            />
            <StatTile
              label={t("avgDuration")}
              value={formatDurationShort(averageSessionSeconds(sessions))}
              icon={Hourglass}
              index={2}
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <WeeklyChart buckets={weeklySeries(sessions, 12, today, timeZone)} />
            <MonthlyTrendChart buckets={monthlySeries(sessions, 12, today, timeZone)} />
          </div>

          <CategoryBreakdownChart
            stats={foldIntoOthers(categoryBreakdown(sessions), 7, t("categoryOthers"))}
          />
        </>
      ) : (
        <EmptyState
          icon={ChartNoAxesColumn}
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
      )}

      {sessions.length > 0 && (
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold tracking-tight">{t("recentSessions")}</h2>
            <Link
              href="/history"
              className="text-primary focus-visible:ring-ring/50 flex items-center gap-0.5 rounded-full py-1 pl-2 text-sm font-bold focus-visible:ring-3 focus-visible:outline-none"
            >
              {t("viewAll")}
              <ChevronRight className="size-4" aria-hidden />
            </Link>
          </div>
          <div className="-mb-2 flex flex-col">
            {sessions.slice(0, RECENT_SESSIONS_PREVIEW).map((session, index) => (
              <SessionHistoryItem key={session.id} session={session} index={index} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
