import type { Locale } from "@/core/domain/user-settings";
import { serverTranslator } from "@/core/infrastructure/i18n/server-translator";

/** El aviso de un evento de Probespiel Room: cuánto queda y qué falta. */
export function probespielMessage(
  item: { name: string; days_before: number; total: number; ready: number },
  locale: Locale,
): { title: string; body: string } {
  const t = serverTranslator(locale, "Push");
  const missing = item.total - item.ready;
  return {
    title: t("probespielTitle", { days: item.days_before, name: item.name }),
    body:
      item.total === 0
        ? t("probespielBodyEmpty")
        : missing === 0
          ? t("probespielBodyReady")
          : t("probespielBody", { count: missing }),
  };
}
