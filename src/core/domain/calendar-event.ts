import { parseDayKey, type CalendarDay } from "@/core/domain/calendar-day";
import type { CalendarEventId, UserId } from "@/core/domain/ids";

export interface CalendarEvent {
  id: CalendarEventId;
  ownerId: UserId;
  title: string;
  /** "YYYY-MM-DD", sin hora — es una fecha, no un instante. */
  date: string;
  /** Día y hora exactos en los que llega el aviso por push, si se pidió
   * uno — independiente de `date`, para poder avisar unos días antes. */
  notifyAt: Date | null;
  createdAt: Date;
}

/** Días de diferencia entre `today` y `eventDate`: positivo si el evento está
 * por venir, 0 si es hoy, negativo si ya pasó. Compara días del calendario,
 * no horas — un evento "hoy" sigue siendo "hoy" pase la hora que pase. */
export function daysUntil(eventDate: string, today: CalendarDay): number {
  return Math.round((parseDayKey(eventDate).getTime() - today.getTime()) / 86_400_000);
}
