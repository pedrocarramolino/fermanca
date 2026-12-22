import { getTimeZone } from "next-intl/server";
import { calendarDay } from "@/core/domain/calendar-day";
import type { SoloId } from "@/core/domain/ids";
import { getAuthenticatedUser } from "@/core/infrastructure/supabase/current-user";
import { SupabaseProbespielRepository } from "@/core/infrastructure/supabase/repositories/probespiel-repository";

/** Lo que necesitan las páginas de Probespiel Room. Con `soloId`, el
 * historial trae solo lo de ese solo. */
export async function loadRoom(soloId?: string) {
  const { supabase, userId } = await getAuthenticatedUser();
  const repo = new SupabaseProbespielRepository(supabase);
  const [solos, events, timeZone] = await Promise.all([
    repo.listSolos(userId),
    repo.listEvents(userId),
    getTimeZone(),
  ]);
  // El id llega de la URL: solo se consulta si es de uno de sus solos.
  const known = !soloId || solos.some((solo) => solo.id === soloId);
  const study = known ? await repo.listStudy(userId, soloId as SoloId | undefined) : [];
  return { solos, events, study, today: calendarDay(new Date(), timeZone) };
}
