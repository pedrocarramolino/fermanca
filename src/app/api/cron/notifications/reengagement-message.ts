import { formatDurationShort } from "@/core/domain/duration";
import type { Locale } from "@/core/domain/user-settings";
import { serverTranslator } from "@/core/infrastructure/i18n/server-translator";

export interface ReengagementCandidate {
  stage: number;
  days_away: number;
  total_seconds: number;
  session_count: number;
  top_category: string | null;
}

/**
 * El texto de cada aviso para volver a practicar, en el idioma de quien lo
 * recibe. Cada etapa cambia de argumento (el ritmo, lo que ya lleva hecho,
 * que le echamos de menos) en vez de repetir lo mismo más fuerte, y siempre
 * con algo suyo: sus días, sus horas, lo que practicaba. Sirve igual para
 * el push y para el correo.
 */
export function reengagementMessage(
  item: ReengagementCandidate,
  locale: Locale,
): { title: string; body: string } {
  const t = serverTranslator(locale, "Push");
  switch (item.stage) {
    case 0:
      return { title: t("comeback0Title"), body: t("comeback0Body") };
    case 1:
      return {
        title: t("comeback1Title"),
        body: item.top_category
          ? t("comeback1BodyWith", { days: item.days_away, category: item.top_category })
          : t("comeback1Body", { days: item.days_away }),
      };
    case 2:
      return {
        title: t("comeback2Title", { duration: formatDurationShort(Number(item.total_seconds)) }),
        body: t("comeback2Body"),
      };
    default:
      return {
        title: t("comeback3Title"),
        body: t("comeback3Body", { count: item.session_count }),
      };
  }
}
