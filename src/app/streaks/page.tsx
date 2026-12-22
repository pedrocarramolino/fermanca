import { calendarDay } from "@/core/domain/calendar-day";
import type { Metadata } from "next";
import { getTimeZone, getTranslations } from "next-intl/server";
import { AppHeader } from "@/components/app-header";
import { getAuthenticatedUser } from "@/core/infrastructure/supabase/current-user";
import { SupabaseSessionRepository } from "@/core/infrastructure/supabase/repositories/session-repository";
import { practiceSecondsByDay } from "@/core/domain/streaks";
import { StreaksView } from "@/features/streaks/components/streaks-view";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Streaks");
  return { title: t("title") };
}

const MAX_SESSIONS_FOR_STREAKS = 1000;

export default async function StreaksPage() {
  const { supabase, userId } = await getAuthenticatedUser();

  const repo = new SupabaseSessionRepository(supabase);
  const sessions = await repo.listByOwner(userId, { limit: MAX_SESSIONS_FOR_STREAKS });

  const timeZone = await getTimeZone();

  return (
    <main className="mx-auto flex min-h-svh max-w-2xl flex-col gap-6 p-8 pb-32 md:max-w-3xl lg:max-w-4xl">
      <AppHeader />
      <StreaksView
        byDay={practiceSecondsByDay(sessions, timeZone)}
        today={calendarDay(new Date(), timeZone)}
      />
    </main>
  );
}
