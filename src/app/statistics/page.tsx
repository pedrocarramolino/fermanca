import { calendarDay } from "@/core/domain/calendar-day";
import type { Metadata } from "next";
import { getTimeZone, getTranslations } from "next-intl/server";
import { AppHeader } from "@/components/app-header";
import { getAuthenticatedUser } from "@/core/infrastructure/supabase/current-user";
import { SupabaseSessionRepository } from "@/core/infrastructure/supabase/repositories/session-repository";
import { StatisticsView } from "@/features/statistics/components/statistics-view";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Statistics");
  return { title: t("title") };
}

// Suficiente para una app de práctica personal sin necesitar paginación:
// más de esto y probablemente conviene agregarlo en SQL en vez de en memoria.
const MAX_SESSIONS_FOR_STATS = 1000;

export default async function StatisticsPage() {
  const { supabase, userId } = await getAuthenticatedUser();
  const repo = new SupabaseSessionRepository(supabase);
  const sessions = await repo.listByOwner(userId, { limit: MAX_SESSIONS_FOR_STATS });

  const timeZone = await getTimeZone();

  return (
    <main className="mx-auto flex min-h-svh max-w-4xl flex-col gap-6 p-8 pb-32 lg:max-w-5xl xl:max-w-6xl 2xl:max-w-7xl">
      <AppHeader />
      <StatisticsView
        sessions={sessions}
        today={calendarDay(new Date(), timeZone)}
        timeZone={timeZone}
      />
    </main>
  );
}
