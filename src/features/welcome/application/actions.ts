"use server";

import { getTimeZone } from "next-intl/server";
import { createClient } from "@/core/infrastructure/supabase/server";
import { SupabaseProfileRepository } from "@/core/infrastructure/supabase/repositories/profile-repository";
import { SupabaseSessionRepository } from "@/core/infrastructure/supabase/repositories/session-repository";
import { sessionsCount, totalPracticedSeconds } from "@/core/domain/session-statistics";
import { bestStreakDays, practiceSecondsByDay } from "@/core/domain/streaks";
import type { UserId } from "@/core/domain/ids";

/** Día en que se publicó el rediseño "Cristal": quien tenía cuenta antes
 * ve una vez la bienvenida con su recorrido (ver CristalWelcome). */
const CRISTAL_LAUNCH = new Date("2026-12-18T00:00:00Z");
/** Mismo tope que Estadísticas: de sobra para una app de práctica personal. */
const MAX_SESSIONS = 1000;

export interface VeteranSummary {
  username: string;
  /** ISO. */
  memberSince: string;
  totalSeconds: number;
  sessions: number;
  bestStreak: number;
}

/** null para quien no tiene sesión, se registró después del rediseño o
 * todavía no ha terminado ninguna sesión: a esa gente no se le enseña. */
export async function getVeteranSummary(): Promise<VeteranSummary | null> {
  const client = await createClient();
  const { data } = await client.auth.getClaims();
  const sub = data?.claims.sub;
  if (!sub) return null;
  const userId = sub as UserId;

  const profile = await new SupabaseProfileRepository(client).getByOwnerId(userId);
  if (!profile || profile.createdAt >= CRISTAL_LAUNCH) return null;

  const sessions = await new SupabaseSessionRepository(client).listByOwner(userId, {
    limit: MAX_SESSIONS,
  });
  const count = sessionsCount(sessions);
  if (count === 0) return null;

  return {
    username: profile.username,
    memberSince: profile.createdAt.toISOString(),
    totalSeconds: totalPracticedSeconds(sessions),
    sessions: count,
    bestStreak: bestStreakDays(practiceSecondsByDay(sessions, await getTimeZone())),
  };
}
