"use server";

import { getTimeZone } from "next-intl/server";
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

/** A partir de cuántos días sin practicar se le da la bienvenida de vuelta. */
const COMEBACK_AFTER_DAYS = 14;
/** Tope de filas de Supabase por consulta. */
const MAX_SESSIONS = 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export interface Comeback {
  /** Identifica esta ausencia (la última sesión antes de irse): la pantalla
   * se enseña una vez por ausencia, no una vez para siempre. */
  absenceKey: string;
  daysAway: number;
  username: string;
  totalSeconds: number;
  sessions: number;
  bestStreak: number;
  /** Lo que más practicaba, para ofrecer una sesión rápida de eso mismo;
   * null si ya no existe la categoría. */
  topCategory: { id: string; name: string; color: string } | null;
}

/** Para quien vuelve tras dos semanas o más sin practicar: lo que ya lleva
 * hecho en Fermança. null si no toca (practica a menudo, o nunca practicó). */
export async function getComeback(): Promise<Comeback | null> {
  const client = await createClient();
  const { data } = await client.auth.getClaims();
  const sub = data?.claims.sub;
  if (!sub) return null;
  const userId = sub as UserId;

  const [profile, sessions] = await Promise.all([
    new SupabaseProfileRepository(client).getByOwnerId(userId),
    new SupabaseSessionRepository(client).listByOwner(userId, { limit: MAX_SESSIONS }),
  ]);
  if (!profile) return null;

  // Vienen de la más reciente a la más antigua. Una sesión a medias cuenta
  // como "ha vuelto": ya está practicando, no hace falta recibirlo.
  const latest = sessions[0];
  if (!latest || latest.status === "in_progress") return null;
  const daysAway = Math.floor((Date.now() - latest.startedAt.getTime()) / DAY_MS);
  if (daysAway < COMEBACK_AFTER_DAYS) return null;
  if (sessionsCount(sessions) === 0) return null;

  const top = categoryBreakdown(sessions)[0];
  let topCategory: Comeback["topCategory"] = null;
  if (top) {
    const { data: category } = await client
      .from("categories")
      .select("id, is_ghost")
      .eq("id", top.categoryId)
      .maybeSingle();
    if (category && !category.is_ghost) {
      topCategory = { id: top.categoryId, name: top.name, color: top.color };
    }
  }

  return {
    absenceKey: latest.id,
    daysAway,
    username: profile.username,
    totalSeconds: totalPracticedSeconds(sessions),
    sessions: sessionsCount(sessions),
    bestStreak: bestStreakDays(practiceSecondsByDay(sessions, await getTimeZone())),
    topCategory,
  };
}
