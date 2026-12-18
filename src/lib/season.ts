/**
 * Temporadas con decoración propia en la app (ver SeasonalDecor). Se
 * calculan con la fecha local del dispositivo: la Nochevieja de quien está
 * en Madrid no espera a la de UTC.
 */
export type Season =
  "new-year" | "christmas" | "valentine" | "spring" | "summer" | "autumn" | "halloween";

export const SEASONS: readonly Season[] = [
  "new-year",
  "christmas",
  "valentine",
  "spring",
  "summer",
  "autumn",
  "halloween",
];

/** Día del año en formato MMDD (p. ej. 1231) para comparar rangos. */
function monthDay(date: Date): number {
  return (date.getMonth() + 1) * 100 + date.getDate();
}

/** Ventanas inclusivas [desde, hasta] en MMDD; la primera que encaje gana,
 * por eso Nochevieja va antes que Navidad. */
const WINDOWS: [Season, number, number][] = [
  ["new-year", 1231, 1231],
  ["new-year", 101, 101],
  ["christmas", 1201, 1230],
  ["christmas", 102, 106],
  ["valentine", 210, 214],
  ["spring", 320, 415],
  ["summer", 621, 831],
  ["autumn", 922, 1023],
  ["halloween", 1024, 1031],
];

export function seasonFor(date: Date): Season | null {
  const md = monthDay(date);
  return WINDOWS.find(([, from, to]) => md >= from && md <= to)?.[0] ?? null;
}
