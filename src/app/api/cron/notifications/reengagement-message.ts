import { formatDurationShort } from "@/core/domain/duration";

export interface ReengagementCandidate {
  stage: number;
  days_away: number;
  total_seconds: number;
  session_count: number;
  top_category: string | null;
}

/**
 * El texto de cada aviso para volver a practicar. Cada etapa cambia de
 * argumento (el ritmo, lo que ya lleva hecho, que le echamos de menos) en
 * vez de repetir lo mismo más fuerte, y siempre con algo suyo: sus días,
 * sus horas, lo que practicaba. En español: el idioma de la app vive en una
 * cookie del navegador y aquí no se conoce (como los recordatorios).
 */
export function reengagementMessage(item: ReengagementCandidate): {
  title: string;
  body: string;
} {
  const what = item.top_category ? ` de ${item.top_category}` : "";
  switch (item.stage) {
    case 0:
      return {
        title: "Tu primera sesión te espera 🎵",
        body: "Con 10 minutos basta para empezar. Elige qué practicar, dale al play y Fermança lleva el tiempo por ti.",
      };
    case 1:
      return {
        title: "¿Seguimos donde lo dejaste?",
        body: `Hace ${item.days_away} días de tu última sesión${what}. Diez minutos hoy y no pierdes el ritmo.`,
      };
    case 2:
      return {
        title: `Ya llevas ${formatDurationShort(Number(item.total_seconds))} practicadas`,
        body: "No dejes que se enfríe: una sesión corta hoy cuenta más de lo que parece. Te la dejamos preparada.",
      };
    default:
      return {
        title: "Te echamos de menos 💚",
        body: `Tus ${item.session_count} sesiones siguen en Fermança. Vuelve cuando quieras: te hemos preparado una sesión rápida para retomarlo.`,
      };
  }
}
