import { calendarDay } from "@/core/domain/calendar-day";
import { storedTimeZone } from "@/lib/time-zone";
import { NextResponse } from "next/server";
import { createServiceClient } from "@/core/infrastructure/supabase/service-client";
import { SupabasePushSubscriptionRepository } from "@/core/infrastructure/supabase/repositories/push-subscription-repository";
import { sendPush } from "@/core/infrastructure/push/send-push";
import { verifyQstashSignature } from "@/core/infrastructure/qstash/verify";
import { currentStreakDays, practiceSecondsByDay } from "@/core/domain/streaks";
import type { UserId } from "@/core/domain/ids";
import { SupabaseSessionRepository } from "@/core/infrastructure/supabase/repositories/session-repository";
import { localesFor, serverTranslator } from "@/core/infrastructure/i18n/server-translator";

/** Sesiones que se miran para contar la racha: de sobra para cualquier
 * racha real, sin traer todo el historial. */
const STREAK_LOOKBACK_SESSIONS = 400;

/**
 * QStash llama aquí 20h después de que una sesión se cierre (terminada o
 * abandonada, ver scheduleStreakAlert en SupabaseSessionRepository.finish()).
 * No hay flag de "ya avisado" ni cancelación al empezar sesión nueva: en su
 * lugar, se comprueba si `sessionId` sigue siendo la sesión más reciente del
 * usuario (por started_at) — si ya ha practicado otra vez desde entonces
 * (terminada, abandonada o incluso en curso), la racha no corre peligro y no
 * se manda nada. Solo una sesión puede seguir siendo "la más reciente" en
 * cualquier momento dado, así que como mucho un mensaje de los programados
 * por sesión llega a enviar el aviso de verdad.
 */
export async function POST(request: Request) {
  const rawBody = await request.text();
  if (!(await verifyQstashSignature(request, rawBody))) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const { ownerId, sessionId } = JSON.parse(rawBody) as { ownerId: string; sessionId: string };
  const supabase = createServiceClient();

  const { data: mostRecent, error: mostRecentError } = await supabase
    .from("sessions")
    .select("id")
    .eq("owner_id", ownerId)
    .order("started_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (mostRecentError) throw mostRecentError;

  if (!mostRecent || mostRecent.id !== sessionId) {
    return NextResponse.json({ sent: 0, skipped: true });
  }

  const { data: subscriptions, error: subscriptionsError } = await supabase
    .from("push_subscriptions")
    .select("*")
    .eq("owner_id", ownerId);
  if (subscriptionsError) throw subscriptionsError;

  if (subscriptions.length === 0) return NextResponse.json({ sent: 0 });

  // En su idioma y con su racha: "tu racha de 6 días está en juego" pesa
  // más que un aviso genérico. Con racha de 1 día (o ninguna) se queda el
  // mensaje de siempre, el del fuego.
  const [locales, settings, sessions] = await Promise.all([
    localesFor(supabase, [ownerId]),
    supabase.from("user_settings").select("timezone").eq("owner_id", ownerId).maybeSingle(),
    new SupabaseSessionRepository(supabase).listByOwner(ownerId as UserId, {
      limit: STREAK_LOOKBACK_SESSIONS,
    }),
  ]);
  const t = serverTranslator(locales.get(ownerId) ?? "es", "Push");
  const timeZone = storedTimeZone(settings.data?.timezone);
  const streak = currentStreakDays(
    practiceSecondsByDay(sessions, timeZone),
    calendarDay(new Date(), timeZone),
  );
  const message =
    streak >= 2
      ? { title: t("streakTitle", { days: streak }), body: t("streakBody") }
      : { title: t("streakTitleShort"), body: t("streakBodyShort") };

  const pushRepo = new SupabasePushSubscriptionRepository(supabase);
  let sent = 0;

  for (const sub of subscriptions) {
    const result = await sendPush(
      { endpoint: sub.endpoint, p256dh: sub.p256dh, auth: sub.auth },
      // "reminder" con url (lo entiende cualquier versión del service
      // worker) para poder medir cuántos abren la app desde este aviso.
      { kind: "reminder", ...message, url: "/?desde=streak" },
    );
    if (result.ok) sent += 1;
    if (result.expired) await pushRepo.deleteByEndpoint(sub.endpoint);
  }

  return NextResponse.json({ sent });
}
