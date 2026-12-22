import {
  addDays,
  calendarDay,
  dayKey,
  parseDayKey,
  type CalendarDay,
} from "@/core/domain/calendar-day";
import type {
  ProbespielEventId,
  SessionBlockId,
  SessionId,
  SoloId,
  StudySessionId,
} from "@/core/domain/ids";

/** Probespiel Room: los solos y pasajes que se preparan para pruebas de
 * orquesta, audiciones, clases… Mismas reglas que en Opus, de donde viene. */

export const SOLO_STATUSES = ["pending", "studying", "progressing", "ready", "review"] as const;
export type SoloStatus = (typeof SOLO_STATUSES)[number];

export function isSoloStatus(value: string): value is SoloStatus {
  return (SOLO_STATUSES as readonly string[]).includes(value);
}

export interface Solo {
  id: SoloId;
  title: string;
  composer: string | null;
  /** Movimiento o compases: "III. compases 1–24". */
  section: string | null;
  notes: string | null;
  status: SoloStatus;
  updatedAt: Date;
}

export interface ProbespielEvent {
  id: ProbespielEventId;
  name: string;
  type: string | null;
  /** "YYYY-MM-DD" y "HH:MM", sin zona: es la hora del sitio donde se toca. */
  date: string | null;
  time: string | null;
  place: string | null;
  notes: string | null;
  finished: boolean;
  /** Avisar a 14, 7 y 1 días de la fecha. */
  notify: boolean;
  /** En el orden del programa. */
  soloIds: SoloId[];
  updatedAt: Date;
}

/** Una vez que se estudió un solo: una fase de una sesión de Fermança, o
 * algo apuntado a mano. */
export type StudyEntry = {
  soloId: SoloId;
  at: Date;
  minutes: number | null;
  notes: string | null;
} & (
  | { source: "session"; id: SessionBlockId; sessionId: SessionId }
  | {
      source: "manual";
      id: StudySessionId;
      /** Tocado en un simulacro: si salió bien. Null si no fue en uno. */
      mockOk: boolean | null;
    }
);

export interface SoloStudy {
  count: number;
  last: Date;
  minutes: number;
}

export function studyBySolo(entries: StudyEntry[]): Map<SoloId, SoloStudy> {
  const bySolo = new Map<SoloId, SoloStudy>();
  for (const { soloId, at, minutes } of entries) {
    const current = bySolo.get(soloId);
    bySolo.set(soloId, {
      count: (current?.count ?? 0) + 1,
      last: current && current.last > at ? current.last : at,
      minutes: (current?.minutes ?? 0) + (minutes ?? 0),
    });
  }
  return bySolo;
}

export interface EventProgress {
  total: number;
  ready: number;
  percent: number;
}

/** Cuenta solo los marcados como preparados: "repasar" vuelve a pedir trabajo. */
export function eventProgress(
  event: Pick<ProbespielEvent, "soloIds">,
  solos: Pick<Solo, "id" | "status">[],
): EventProgress {
  const inEvent = solos.filter((solo) => event.soloIds.includes(solo.id));
  const total = inEvent.length;
  const ready = inEvent.filter((solo) => solo.status === "ready").length;
  return { total, ready, percent: total ? Math.round((ready / total) * 100) : 0 };
}

/** Los no terminados: primero los que vienen, por fecha; luego los que no
 * tienen fecha, y al final los que ya pasaron y siguen sin archivar. */
export function activeEvents(events: ProbespielEvent[], today: CalendarDay): ProbespielEvent[] {
  const isPast = (event: ProbespielEvent) =>
    event.date !== null && parseDayKey(event.date).getTime() < today.getTime();
  return events
    .filter((event) => !event.finished)
    .sort((a, b) => {
      if (isPast(a) !== isPast(b)) return isPast(a) ? 1 : -1;
      return (
        (a.date ?? "9999").localeCompare(b.date ?? "9999") ||
        b.updatedAt.getTime() - a.updatedAt.getTime()
      );
    });
}

/** El que toca hoy: de los que aún no están preparados, el que lleva más sin
 * tocarse (los nunca estudiados, primero). Con todo preparado, el que más
 * tiempo lleva parado, para que no se enfríe. */
export function soloForToday(solos: Solo[], study: Map<SoloId, SoloStudy>): Solo | undefined {
  const unprepared = solos.filter((solo) => solo.status !== "ready");
  const lastTime = (solo: Solo) => study.get(solo.id)?.last.getTime() ?? 0;
  return (unprepared.length > 0 ? unprepared : [...solos]).sort(
    (a, b) => lastTime(a) - lastTime(b),
  )[0];
}

/** El que protagoniza Probespiel Room: el próximo, aunque no tenga fecha.
 * Uno que ya pasó no cuenta. */
export function nextEvent(
  events: ProbespielEvent[],
  today: CalendarDay,
): ProbespielEvent | undefined {
  return activeEvents(events, today).find(
    (event) => event.date === null || event.date >= dayKey(today),
  );
}

export const STALE_DAYS = 14;

export interface SoloFilter {
  query?: string;
  status?: SoloStatus | null;
  eventId?: string | null;
  neverStudied?: boolean;
  /** Estudiados alguna vez, pero no en los últimos STALE_DAYS días. */
  stale?: boolean;
}

export function normalizeText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

/** Aplica los filtros y deja delante lo estudiado hace menos. */
export function filterSolos(
  solos: Solo[],
  events: ProbespielEvent[],
  study: Map<SoloId, SoloStudy>,
  filter: SoloFilter,
  today: CalendarDay,
  timeZone: string,
): Solo[] {
  const words = normalizeText(filter.query ?? "")
    .split(/\s+/)
    .filter(Boolean);
  const staleBefore = addDays(today, -STALE_DAYS);
  return solos
    .filter((solo) => {
      if (filter.status && solo.status !== filter.status) return false;
      const inEvents = events.filter((event) => event.soloIds.includes(solo.id));
      if (filter.eventId && !inEvents.some((event) => event.id === filter.eventId)) return false;
      const last = study.get(solo.id)?.last;
      if (filter.neverStudied && last) return false;
      if (filter.stale && (!last || calendarDay(last, timeZone) > staleBefore)) return false;
      const text = normalizeText(
        [solo.title, solo.composer, solo.section, solo.notes, ...inEvents.map((e) => e.name)]
          .filter(Boolean)
          .join(" "),
      );
      return words.every((word) => text.includes(word));
    })
    .sort(
      (a, b) =>
        (study.get(b.id)?.last.getTime() ?? 0) - (study.get(a.id)?.last.getTime() ?? 0) ||
        b.updatedAt.getTime() - a.updatedAt.getTime(),
    );
}

/** El nombre de una fase admite 80 caracteres en la base de datos. */
const MAX_BLOCK_NAME = 80;

/** Cómo se llama la fase de una sesión en la que se practica este solo. */
export function soloBlockName(solo: Pick<Solo, "title" | "composer">): string {
  const name = solo.composer ? `${solo.title} · ${solo.composer}` : solo.title;
  return name.length > MAX_BLOCK_NAME ? `${name.slice(0, MAX_BLOCK_NAME - 1).trimEnd()}…` : name;
}

/** Fisher-Yates, sin tocar la lista original. */
export function shuffle<T>(items: T[], random: () => number = Math.random): T[] {
  const next = [...items];
  for (let i = next.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [next[i], next[j]] = [next[j]!, next[i]!];
  }
  return next;
}

export function moveItem<T>(items: T[], from: number, to: number): T[] {
  if (to < 0 || to >= items.length || from === to) return items;
  const next = [...items];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}
