"use server";

import { createClient } from "@/core/infrastructure/supabase/server";
import { createServiceClient } from "@/core/infrastructure/supabase/service-client";
import { getMyProfile } from "@/features/community/application/actions";

const SOURCE_PATTERN = /^(comeback-[0-3]|email-[0-3]|streak)$/;

/** Apunta que se abrió la app desde un aviso (?desde=...). La base de datos
 * vuelve a validar el origen y descarta repeticiones de una recarga. */
export async function recordPushOpen(source: string): Promise<void> {
  if (!SOURCE_PATTERN.test(source)) return;
  const client = await createClient();
  await client.rpc("record_push_open", { p_source: source });
}

export interface RetentionRow {
  stage: number;
  channel: string;
  sent: number;
  opened: number;
  returned: number;
}

/** Solo para administradores: cómo funcionan los avisos de vuelta. */
export async function getRetentionStats(days = 90): Promise<{
  rows: RetentionRow[];
  streakOpens: number;
} | null> {
  const profile = await getMyProfile();
  if (!profile.isAdmin) return null;
  const service = createServiceClient();
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
  const [stats, streak] = await Promise.all([
    service.rpc("reengagement_stats", { p_days: days }),
    service
      .from("push_opens")
      .select("id", { count: "exact", head: true })
      .eq("source", "streak")
      .gte("opened_at", since),
  ]);
  if (stats.error) throw new Error(stats.error.message);
  return { rows: stats.data ?? [], streakOpens: streak.count ?? 0 };
}
