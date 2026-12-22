"use server";

import { getTimeZone } from "next-intl/server";
import { calendarDay, firstOfMonth, parseDayKey, startOfDay } from "@/core/domain/calendar-day";
import { createClient } from "@/core/infrastructure/supabase/server";
import { SupabaseProfileRepository } from "@/core/infrastructure/supabase/repositories/profile-repository";
import { SupabaseSessionRepository } from "@/core/infrastructure/supabase/repositories/session-repository";
import {
  categoryBreakdown,
  sessionsCount,
  totalPracticedSeconds,
} from "@/core/domain/session-statistics";
import { bestStreakDays, practiceSecondsByDay } from "@/core/domain/streaks";
import type { UserId } from "@/core/domain/ids";
import type { Session } from "@/core/domain/session";
import { previousMonthKey, monthRange } from "@/features/monthly-recap/lib/month";

/** Tope de filas de Supabase por consulta; un año de práctica diaria cabe. */
const MAX_SESSIONS = 1000;

export interface MonthlyRecap extends PracticeSummary {
  /** "YYYY-MM" del mes resumido (hora local, como el resto de estadísticas). */
  month: string;
  username: string;
  /** Segundos del mes anterior al resumido, para comparar; null si ese mes
   * no practicó (no tiene sentido un "+∞ %"). */
  previousSeconds: number | null;
}

/** Resumen del mes pasado para quien practicó en él; null si no hay sesión
 * iniciada o ese mes no terminó ninguna sesión (entonces no se enseña). */
export async function getMonthlyRecap(): Promise<MonthlyRecap | null> {
  const client = await createClient();
  const { data } = await client.auth.getClaims();
  const sub = data?.claims.sub;
  if (!sub) return null;
  const userId = sub as UserId;

  const timeZone = await getTimeZone();
  const month = previousMonthKey(calendarDay(new Date(), timeZone));
  const [firstDay, nextMonth] = monthRange(month);
  const from = startOfDay(firstDay, timeZone);
  const to = startOfDay(nextMonth, timeZone);
  const beforeFrom = startOfDay(firstOfMonth(firstDay, -1), timeZone);

  const [profile, sessions] = await Promise.all([
    new SupabaseProfileRepository(client).getByOwnerId(userId),
    new SupabaseSessionRepository(client).listByOwner(userId, {
      from: beforeFrom,
      to: new Date(to.getTime() - 1),
      limit: MAX_SESSIONS,
    }),
  ]);
  if (!profile) return null;

  const inMonth = sessions.filter((s) => s.startedAt >= from);
  const before = sessions.filter((s) => s.startedAt < from);
  const summary = summarize(inMonth, timeZone);
  if (!summary) return null;
  const previousSeconds = totalPracticedSeconds(before);

  return {
    month,
    username: profile.username,
    ...summary,
    previousSeconds: previousSeconds > 0 ? previousSeconds : null,
  };
}

export interface PracticeSummary {
  totalSeconds: number;
  sessions: number;
  activeDays: number;
  bestStreak: number;
  longestSessionSeconds: number;
  topCategory: { name: string; color: string; share: number } | null;
}

/** null si no hay ninguna sesión terminada. */
function summarize(sessions: Session[], timeZone: string): PracticeSummary | null {
  const count = sessionsCount(sessions);
  if (count === 0) return null;
  const byDay = practiceSecondsByDay(sessions, timeZone);
  const breakdown = categoryBreakdown(sessions);
  const top = breakdown[0];
  const categoriesTotal = breakdown.reduce((sum, c) => sum + c.seconds, 0);
  return {
    totalSeconds: totalPracticedSeconds(sessions),
    sessions: count,
    activeDays: byDay.size,
    bestStreak: bestStreakDays(byDay),
    longestSessionSeconds: Math.max(
      0,
      ...sessions.filter((s) => s.status !== "in_progress").map((s) => s.actualDurationSeconds),
    ),
    topCategory:
      top && categoriesTotal > 0
        ? {
            name: top.name,
            color: top.color,
            share: Math.round((top.seconds / categoriesTotal) * 100),
          }
        : null,
  };
}

export interface YearRecap {
  year: number;
  username: string;
  /** null si ese año no terminó ninguna sesión: entonces solo se felicita. */
  summary: PracticeSummary | null;
}

/** El año `year` (en su hora local) de quien tiene la sesión iniciada, para la
 * felicitación de Año Nuevo. Solo el año en curso o el anterior. */
export async function getYearRecap(year: number): Promise<YearRecap | null> {
  const timeZone = await getTimeZone();
  const current = calendarDay(new Date(), timeZone).getUTCFullYear();
  if (!Number.isInteger(year) || year < current - 1 || year > current) return null;

  const client = await createClient();
  const { data } = await client.auth.getClaims();
  const sub = data?.claims.sub;
  if (!sub) return null;
  const userId = sub as UserId;

  const [profile, sessions] = await Promise.all([
    new SupabaseProfileRepository(client).getByOwnerId(userId),
    new SupabaseSessionRepository(client).listByOwner(userId, {
      from: startOfDay(parseDayKey(`${year}-01-01`), timeZone),
      to: new Date(startOfDay(parseDayKey(`${year + 1}-01-01`), timeZone).getTime() - 1),
      limit: MAX_SESSIONS,
    }),
  ]);
  if (!profile) return null;
  return { year, username: profile.username, summary: summarize(sessions, timeZone) };
}
