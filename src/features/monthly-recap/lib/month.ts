/** Meses en UTC, la misma convención de "día" que las estadísticas. */

/** "YYYY-MM" del mes anterior al de `date`. */
export function previousMonthKey(date: Date): string {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() - 1, 1));
  return d.toISOString().slice(0, 7);
}

/** [inicio, inicio del mes siguiente) del mes "YYYY-MM". */
export function monthRange(month: string): [Date, Date] {
  const [year, m] = month.split("-").map(Number) as [number, number];
  return [new Date(Date.UTC(year, m - 1, 1)), new Date(Date.UTC(year, m, 1))];
}
