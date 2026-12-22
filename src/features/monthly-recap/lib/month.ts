import { firstOfMonth, parseDayKey, type CalendarDay } from "@/core/domain/calendar-day";

/** "YYYY-MM" del mes anterior al de `day`. */
export function previousMonthKey(day: CalendarDay): string {
  return firstOfMonth(day, -1).toISOString().slice(0, 7);
}

/** [día 1, día 1 del mes siguiente) del mes "YYYY-MM". */
export function monthRange(month: string): [CalendarDay, CalendarDay] {
  const first = parseDayKey(`${month}-01`);
  return [first, firstOfMonth(first, 1)];
}
