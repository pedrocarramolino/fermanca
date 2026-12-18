"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/core/infrastructure/supabase/server";
import { SupabaseReminderRepository } from "@/core/infrastructure/supabase/repositories/reminder-repository";
import { SupabasePushSubscriptionRepository } from "@/core/infrastructure/supabase/repositories/push-subscription-repository";
import { SupabaseUserSettingsRepository } from "@/core/infrastructure/supabase/repositories/user-settings-repository";
import { UnauthorizedError } from "@/core/domain/errors";
import type { DayOfWeek } from "@/core/domain/reminder";
import type { ReminderId, UserId } from "@/core/domain/ids";
import { deleteQstashSchedule } from "@/core/infrastructure/qstash/client";

async function requireUserId() {
  const client = await createClient();
  const { data } = await client.auth.getClaims();
  const sub = data?.claims.sub;
  if (!sub) throw new UnauthorizedError();
  return { userId: sub as UserId, client };
}

export async function createReminder(timeOfDay: string, daysOfWeek: DayOfWeek[]) {
  const { userId, client } = await requireUserId();
  const repo = new SupabaseReminderRepository(client);
  // Lo envía /api/cron/notifications cuando llega la hora (pg_cron, cada
  // minuto) — ya no se crea un Schedule de QStash por recordatorio: el plan
  // gratuito solo admite 10 para toda la app.
  const reminder = await repo.create(userId, { timeOfDay, daysOfWeek, enabled: true });

  revalidatePath("/reminders");
  return reminder;
}

export async function setReminderEnabled(id: string, enabled: boolean) {
  const { userId, client } = await requireUserId();
  const repo = new SupabaseReminderRepository(client);
  const previousScheduleId = await repo.getQstashScheduleId(id as ReminderId, userId);
  await repo.update(id as ReminderId, userId, { enabled });

  // Activar o desactivar basta con el campo `enabled` (ver
  // claim_due_notifications); solo queda limpiar el Schedule de QStash que
  // pudiera tener de antes del cambio de sistema.
  if (previousScheduleId) {
    await deleteQstashSchedule(previousScheduleId);
    await repo.setQstashScheduleId(id as ReminderId, userId, null);
  }

  revalidatePath("/reminders");
}

export async function deleteReminder(id: string) {
  const { userId, client } = await requireUserId();
  const repo = new SupabaseReminderRepository(client);
  const scheduleId = await repo.getQstashScheduleId(id as ReminderId, userId);
  await repo.delete(id as ReminderId, userId);
  if (scheduleId) await deleteQstashSchedule(scheduleId);
  revalidatePath("/reminders");
}

export async function savePushSubscription(subscription: {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}) {
  const { userId, client } = await requireUserId();
  const repo = new SupabasePushSubscriptionRepository(client);
  await repo.save({
    ownerId: userId,
    endpoint: subscription.endpoint,
    p256dh: subscription.keys.p256dh,
    auth: subscription.keys.auth,
  });
}

export async function removePushSubscription(endpoint: string) {
  const { client } = await requireUserId();
  const repo = new SupabasePushSubscriptionRepository(client);
  await repo.deleteByEndpoint(endpoint);
}

/** Se llama sola al cargar la página de recordatorios (ver use-timezone-sync). */
export async function syncTimezone(timezone: string) {
  const { userId, client } = await requireUserId();
  const repo = new SupabaseUserSettingsRepository(client);
  const current = await repo.get(userId);
  if (current.timezone !== timezone) {
    await repo.upsert(userId, { timezone });
  }
}

/**
 * Lo que pide la tarjeta de "¿te aviso mañana a esta hora?" al terminar una
 * sesión: guarda la zona horaria del navegador (los recordatorios se
 * disparan en hora local) y crea un recordatorio diario a esa hora, salvo
 * que ya tenga alguno — entonces solo faltaba activar las notificaciones en
 * este dispositivo y no se toca lo que ya configuró.
 */
export async function enableDailyReminder(timeOfDay: string, timezone: string) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(timeOfDay)) throw new Error("Hora no válida.");
  const { userId, client } = await requireUserId();
  const settingsRepo = new SupabaseUserSettingsRepository(client);
  const current = await settingsRepo.get(userId);
  if (timezone && current.timezone !== timezone) {
    await settingsRepo.upsert(userId, { timezone });
  }
  const repo = new SupabaseReminderRepository(client);
  const existing = await repo.listByOwner(userId);
  if (existing.length > 0) return { created: false };
  await repo.create(userId, { timeOfDay, daysOfWeek: [0, 1, 2, 3, 4, 5, 6], enabled: true });
  revalidatePath("/reminders");
  return { created: true };
}
