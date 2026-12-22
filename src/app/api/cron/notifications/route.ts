import { NextResponse } from "next/server";
import { createServiceClient } from "@/core/infrastructure/supabase/service-client";
import { SupabasePushSubscriptionRepository } from "@/core/infrastructure/supabase/repositories/push-subscription-repository";
import { sendPush } from "@/core/infrastructure/push/send-push";
import { sendPushToMany } from "@/core/infrastructure/push/send-push-to-many";
import { probespielMessage } from "./probespiel-message";
import { reengagementMessage } from "./reengagement-message";
import { reengagementEmail } from "./reengagement-email";
import { sendUserEmail, userEmailDailyLimit } from "@/core/infrastructure/email/send-user-email";
import {
  asLocale,
  localesFor,
  serverTranslator,
} from "@/core/infrastructure/i18n/server-translator";
import type { UserId } from "@/core/domain/ids";

/**
 * pg_cron llama aquí cada minuto (ver la migración
 * 20261103120000_notifications_dispatcher.sql) para mandar los recordatorios
 * y los avisos de calendario que tocan. Sustituye a un Schedule de QStash por
 * cada uno: el plan gratuito solo admite 10 para toda la app.
 *
 * claim_due_notifications devuelve lo pendiente y lo marca como enviado en
 * la misma sentencia, así que aunque esta ruta se llame dos veces seguidas
 * nadie recibe el mismo aviso dos veces.
 */
/**
 * Supabase a veces responde un 500 suelto ("Internal server error.", visto
 * el 15/11/2026): se reintenta una vez antes de rendirse. Y si se rinde, se
 * lanza un Error de verdad con el paso que falló — el error de Supabase es
 * un objeto plano y el aviso por correo solo decía "[object Object]".
 */
async function withRetry<T>(
  step: string,
  run: () => PromiseLike<{ data: T; error: { message: string } | null }>,
): Promise<NonNullable<T>> {
  let result = await run();
  if (result.error) result = await run();
  if (result.error) throw new Error(`${step}: ${result.error.message}`);
  if (result.data == null) throw new Error(`${step}: respuesta vacía`);
  return result.data;
}

export async function POST(request: Request) {
  const supabase = createServiceClient();

  // La clave vive solo en Vault (la genera la migración): se comprueba allí,
  // así no hay que copiarla a las variables de entorno de Vercel.
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (!token) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const valid = await withRetry("verify_notifications_cron_secret", () =>
    supabase.rpc("verify_notifications_cron_secret", { p_secret: token }),
  );
  if (!valid) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  // Avisos del equipo para todo el mundo (la felicitación de Año Nuevo,
  // por ejemplo). Ya van marcados como enviados al reclamarlos.
  const broadcasts = await withRetry("claim_due_broadcasts", () =>
    supabase.rpc("claim_due_broadcasts", {}),
  );
  let broadcastSent = 0;
  for (const broadcast of broadcasts) {
    // "reminder" con url: lo entiende cualquier versión del service worker,
    // también la de quien no ha abierto la app desde hace semanas.
    const result = await sendPushToMany(
      supabase,
      { everyone: true },
      { kind: "reminder", title: broadcast.title, body: broadcast.body, url: broadcast.url },
    );
    broadcastSent += result.sent;
  }

  // Avisos para volver a practicar (7, 21 y 45 días sin sesión, o nunca
  // empezó): por push, o por correo a quien no tiene push si hay remitente
  // configurado. Solo devuelve a quien está por la tarde en su zona horaria,
  // y una vez por persona y etapa.
  // Nunca puede tumbar lo de abajo: si algo falla aquí, los recordatorios
  // y los eventos del calendario tienen que seguir saliendo.
  let comebackSent = 0;
  let comebackEmailed = 0;
  try {
    const comebacks = await withRetry("claim_reengagement_pushes", () =>
      supabase.rpc("claim_reengagement_pushes", { p_email_limit: userEmailDailyLimit() }),
    );
    for (const item of comebacks) {
      const locale = asLocale(item.locale);
      const message = reengagementMessage(item, locale);
      if (item.channel === "email") {
        if (!item.email || !item.unsubscribe_token) continue;
        try {
          await sendUserEmail({
            to: item.email,
            ...reengagementEmail({
              locale,
              stage: item.stage,
              username: item.username,
              ...message,
              unsubscribeToken: item.unsubscribe_token,
            }),
          });
          comebackEmailed += 1;
        } catch (error) {
          // Uno que falle no puede dejar sin enviar a los demás.
          console.error("No se pudo mandar el correo de vuelta", error);
        }
        continue;
      }
      const result = await sendPushToMany(
        supabase,
        { ownerIds: [item.owner_id as UserId] },
        // A Inicio: allí le espera la pantalla de "¡has vuelto!" con la
        // sesión rápida preparada. ?desde= sirve para medir si funcionan.
        { kind: "reminder", ...message, url: `/?desde=comeback-${item.stage}` },
      );
      comebackSent += result.sent;
    }
  } catch (error) {
    console.error("Fallaron los avisos de vuelta", error);
  }

  // Probespiel Room: a 14, 7 y 1 días de un evento, lo que falta. Igual que
  // arriba: un fallo aquí no puede dejar sin salir los recordatorios.
  let probespielSent = 0;
  try {
    const notices = await withRetry("claim_probespiel_notices", () =>
      supabase.rpc("claim_probespiel_notices", {}),
    );
    for (const item of notices) {
      const result = await sendPushToMany(
        supabase,
        { ownerIds: [item.owner_id as UserId] },
        {
          kind: "reminder",
          ...probespielMessage(item, asLocale(item.locale)),
          url: `/probespiel/evento/${item.event_id}`,
        },
      );
      probespielSent += result.sent;
    }
  } catch (error) {
    console.error("Fallaron los avisos de Probespiel Room", error);
  }

  const due = await withRetry("claim_due_notifications", () =>
    supabase.rpc("claim_due_notifications", {}),
  );
  if (due.length === 0)
    return NextResponse.json({
      sent: 0,
      broadcastSent,
      comebackSent,
      comebackEmailed,
      probespielSent,
    });

  const ownerIds = [...new Set(due.map((item) => item.owner_id))];
  const subscriptions = await withRetry("push_subscriptions", () =>
    supabase.from("push_subscriptions").select("*").in("owner_id", ownerIds),
  );

  const pushRepo = new SupabasePushSubscriptionRepository(supabase);
  const locales = await localesFor(supabase, ownerIds);
  let sent = 0;

  await Promise.all(
    due.flatMap((item) =>
      subscriptions
        .filter((sub) => sub.owner_id === item.owner_id)
        .map(async (sub) => {
          const t = serverTranslator(locales.get(item.owner_id) ?? "es", "Push");
          const result = await sendPush(
            { endpoint: sub.endpoint, p256dh: sub.p256dh, auth: sub.auth },
            item.kind === "calendar_event"
              ? {
                  kind: "reminder",
                  title: item.title ?? "Fermança",
                  body: t("calendarBody"),
                  url: "/reminders",
                }
              : {
                  kind: "reminder",
                  title: t("reminderTitle"),
                  body: t("reminderBody"),
                  url: "/",
                },
          );
          if (result.ok) sent += 1;
          if (result.expired) await pushRepo.deleteByEndpoint(sub.endpoint);
        }),
    ),
  );

  return NextResponse.json({
    due: due.length,
    sent,
    broadcastSent,
    comebackSent,
    comebackEmailed,
    probespielSent,
  });
}
