"use server";

import { getTimeZone } from "next-intl/server";
import { calendarDay } from "@/core/domain/calendar-day";
import { revalidatePath } from "next/cache";
import { createClient } from "@/core/infrastructure/supabase/server";
import { SupabaseWeeklyGoalRepository } from "@/core/infrastructure/supabase/repositories/weekly-goal-repository";
import { UnauthorizedError } from "@/core/domain/errors";
import { currentWeekStartKey, isValidWeeklyGoalTarget } from "@/core/domain/weekly-goal";
import type { UserId, WeeklyGoalId } from "@/core/domain/ids";

async function requireUserId() {
  const client = await createClient();
  const { data } = await client.auth.getClaims();
  const sub = data?.claims.sub;
  if (!sub) throw new UnauthorizedError();
  return { userId: sub as UserId, client };
}

export async function saveWeeklyGoal(targetDays: number, targetHours: number) {
  // El formulario ya no deja enviar valores fuera de rango: esto solo
  // salta si alguien llama a la acción a mano.
  if (!isValidWeeklyGoalTarget(targetDays, targetHours)) throw new Error("Invalid weekly goal");
  const { userId, client } = await requireUserId();
  const repo = new SupabaseWeeklyGoalRepository(client);
  const goal = await repo.upsert(userId, {
    weekStart: currentWeekStartKey(calendarDay(new Date(), await getTimeZone())),
    targetDays,
    targetSeconds: Math.round(targetHours * 3600),
  });

  revalidatePath("/");
  return goal;
}

export async function setWeeklyGoalCompleted(id: string, completed: boolean) {
  const { userId, client } = await requireUserId();
  const repo = new SupabaseWeeklyGoalRepository(client);
  const goal = await repo.setCompleted(id as WeeklyGoalId, userId, completed);

  revalidatePath("/");
  return goal;
}
