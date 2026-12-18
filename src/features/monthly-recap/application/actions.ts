"use server";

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
import { previousMonthKey, monthRange } from "@/features/monthly-recap/lib/month";

const MAX_SESSIONS = 1000;

export interface MonthlyRecap {
  /** "YYYY-MM" del mes resumido (UTC, como el resto de estadísticas). */
  month: string;
  username: string;
  totalSeconds: number;
  sessions: number;
  activeDays: number;
  bestStreak: number;
  longestSessionSeconds: number;
  topCategory: { name: string; color: string; share: number } | null;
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

  const now = new Date();
  const month = previousMonthKey(now);
  const [from, to] = monthRange(month);
  const [beforeFrom] = monthRange(previousMonthKey(from));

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
  const count = sessionsCount(inMonth);
  if (count === 0) return null;

  const totalSeconds = totalPracticedSeconds(inMonth);
  const byDay = practiceSecondsByDay(inMonth);
  const top = categoryBreakdown(inMonth)[0];
  const categoriesTotal = categoryBreakdown(inMonth).reduce((sum, c) => sum + c.seconds, 0);
  const previousSeconds = totalPracticedSeconds(before);

  return {
    month,
    username: profile.username,
    totalSeconds,
    sessions: count,
    activeDays: byDay.size,
    bestStreak: bestStreakDays(byDay),
    longestSessionSeconds: Math.max(
      0,
      ...inMonth.filter((s) => s.status !== "in_progress").map((s) => s.actualDurationSeconds),
    ),
    topCategory:
      top && categoriesTotal > 0
        ? {
            name: top.name,
            color: top.color,
            share: Math.round((top.seconds / categoriesTotal) * 100),
          }
        : null,
    previousSeconds: previousSeconds > 0 ? previousSeconds : null,
  };
}
