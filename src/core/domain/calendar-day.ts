/**
 * Un día del calendario (22 de diciembre), no un instante. Se guarda como la
 * medianoche UTC de esa fecha para poder sumar días y meses sin tropezar con
 * los cambios de hora, pero NO es un momento real: para consultar "desde el
 * principio de ese día" hay que pasarlo por `startOfDay`.
 *
 * El tipo va marcado para que el compilador no deje usar un `new Date()`
 * donde se espera un día: así se contaban antes las rachas en UTC, y quien
 * practicaba a las 00:30 en España sumaba al día anterior.
 */
export type CalendarDay = Date & { readonly __brand: "CalendarDay" };

const formatters = new Map<string, Intl.DateTimeFormat>();

function formatterFor(timeZone: string): Intl.DateTimeFormat {
  let formatter = formatters.get(timeZone);
  if (!formatter) {
    // Crear uno es caro y esto se llama por cada sesión del historial.
    formatter = new Intl.DateTimeFormat("en-US", {
      timeZone,
      calendar: "gregory",
      numberingSystem: "latn",
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
    });
    formatters.set(timeZone, formatter);
  }
  return formatter;
}

/** Lo que marca el reloj de pared en `timeZone`, escrito como si fuera UTC. */
function wallClock(instant: Date, timeZone: string): number {
  const parts: Record<string, number> = {};
  for (const { type, value } of formatterFor(timeZone).formatToParts(instant)) {
    parts[type] = Number(value);
  }
  return Date.UTC(
    parts.year!,
    parts.month! - 1,
    parts.day!,
    parts.hour!,
    parts.minute!,
    parts.second!,
  );
}

/** Qué día es en `timeZone` en ese instante. */
export function calendarDay(instant: Date, timeZone: string): CalendarDay {
  const day = new Date(wallClock(instant, timeZone));
  day.setUTCHours(0, 0, 0, 0);
  return day as CalendarDay;
}

/** "YYYY-MM-DD". */
export function dayKey(day: CalendarDay): string {
  return day.toISOString().slice(0, 10);
}

/** "YYYY-MM-DD" → día. */
export function parseDayKey(key: string): CalendarDay {
  return new Date(`${key}T00:00:00.000Z`) as CalendarDay;
}

export function addDays(day: CalendarDay, days: number): CalendarDay {
  const d = new Date(day);
  d.setUTCDate(d.getUTCDate() + days);
  return d as CalendarDay;
}

/** Lunes de la semana natural de `day`. */
export function mondayOf(day: CalendarDay): CalendarDay {
  const weekday = day.getUTCDay();
  return addDays(day, weekday === 0 ? -6 : 1 - weekday);
}

/** Día 1 del mes de `day`, o del que esté a `offset` meses. */
export function firstOfMonth(day: CalendarDay, offset = 0): CalendarDay {
  return new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth() + offset, 1)) as CalendarDay;
}

/**
 * El instante en que empieza `day` en `timeZone`, para filtrar sesiones en la
 * base de datos. Casi siempre las 00:00, pero en algunos países el cambio de
 * hora cae justo a medianoche y ese día empieza a la 01:00.
 */
export function startOfDay(day: CalendarDay, timeZone: string): Date {
  // La diferencia con UTC puede cambiar ese mismo día: se prueba con la de
  // antes y la de después, y vale el primer instante que ya cae en `day`.
  const candidates = [-1, 1]
    .map((side) => {
      const nearby = new Date(day.getTime() + side * 86_400_000);
      return day.getTime() - (wallClock(nearby, timeZone) - nearby.getTime());
    })
    .sort((a, b) => a - b);
  const start = candidates.find(
    (time) => calendarDay(new Date(time), timeZone).getTime() === day.getTime(),
  );
  return new Date(start ?? candidates[1]!);
}
