import "server-only";
import { createTranslator } from "next-intl";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/core/infrastructure/supabase/database.types";
import type { Locale } from "@/core/domain/user-settings";
import es from "@/messages/es.json";
import en from "@/messages/en.json";
import de from "@/messages/de.json";

const MESSAGES = { es, en, de } as const;

export function asLocale(value: string | null | undefined): Locale {
  return value === "en" || value === "de" ? value : "es";
}

/**
 * Traductor para textos que salen fuera de una petición del usuario (avisos
 * push, correos): ahí no hay cookie ni sesión de la que next-intl saque el
 * idioma, así que se pasa el de cada destinatario (user_settings.locale).
 */
export function serverTranslator<N extends "Push" | "ComebackEmail">(locale: Locale, namespace: N) {
  return createTranslator({ locale, messages: MESSAGES[locale], namespace });
}

/** El idioma de cada usuario; quien no tiene ajustes guardados, español. */
export async function localesFor(
  supabase: SupabaseClient<Database>,
  ownerIds: string[],
): Promise<Map<string, Locale>> {
  const map = new Map<string, Locale>();
  if (ownerIds.length === 0) return map;
  const { data } = await supabase
    .from("user_settings")
    .select("owner_id, locale")
    .in("owner_id", ownerIds);
  for (const row of data ?? []) map.set(row.owner_id, asLocale(row.locale));
  return map;
}
