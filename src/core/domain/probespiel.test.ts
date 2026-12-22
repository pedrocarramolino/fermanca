import { describe, expect, it } from "vitest";
import { parseDayKey } from "@/core/domain/calendar-day";
import type { ProbespielEventId, SoloId, StudySessionId } from "@/core/domain/ids";
import {
  activeEvents,
  eventProgress,
  filterSolos,
  moveItem,
  nextEvent,
  shuffle,
  soloBlockName,
  soloForToday,
  studyBySolo,
  type ProbespielEvent,
  type Solo,
  type SoloFilter,
  type StudyEntry,
} from "@/core/domain/probespiel";

const solo = (id: string, overrides: Partial<Solo> = {}): Solo => ({
  id: id as SoloId,
  title: id,
  composer: null,
  section: null,
  notes: null,
  status: "pending",
  updatedAt: new Date("2026-12-01T10:00:00Z"),
  ...overrides,
});
const event = (id: string, overrides: Partial<ProbespielEvent> = {}): ProbespielEvent => ({
  id: id as ProbespielEventId,
  name: id,
  type: null,
  date: null,
  time: null,
  place: null,
  notes: null,
  finished: false,
  notify: true,
  soloIds: [],
  updatedAt: new Date("2026-12-01T10:00:00Z"),
  ...overrides,
});
const study = (soloId: string, at: string, minutes: number | null = null): StudyEntry => ({
  source: "manual",
  id: `${soloId}-${at}` as StudySessionId,
  soloId: soloId as SoloId,
  at: new Date(at),
  minutes,
  notes: null,
  mockOk: null,
});
const today = parseDayKey("2026-12-22");
const ids = (items: { id: string }[]) => items.map((item) => item.id);

describe("studyBySolo", () => {
  it("cuenta las veces, suma los minutos conocidos y se queda con la última fecha", () => {
    const result = studyBySolo([
      study("a", "2026-12-10T10:00:00Z", 20),
      study("a", "2026-12-20T10:00:00Z"),
      study("a", "2026-12-15T10:00:00Z", 25),
    ]).get("a" as SoloId);
    expect(result).toEqual({ count: 3, minutes: 45, last: new Date("2026-12-20T10:00:00Z") });
  });
});

describe("eventProgress", () => {
  it("solo cuenta los preparados y pasa por alto solos borrados", () => {
    const solos = [
      solo("a", { status: "ready" }),
      solo("b", { status: "review" }),
      solo("c"),
      solo("fuera", { status: "ready" }),
    ];
    const soloIds = ["a", "b", "c", "borrado"] as SoloId[];
    expect(eventProgress({ soloIds }, solos)).toEqual({ total: 3, ready: 1, percent: 33 });
  });
  it("un evento vacío va por el 0 %", () => {
    expect(eventProgress({ soloIds: [] }, [])).toEqual({ total: 0, ready: 0, percent: 0 });
  });
});

describe("activeEvents", () => {
  it("ordena: los próximos, los que no tienen fecha y los pasados; sin los terminados", () => {
    const events = [
      event("pasado", { date: "2026-12-21" }),
      event("sin-fecha"),
      event("enero", { date: "2027-01-11" }),
      event("hoy", { date: "2026-12-22" }),
      event("terminado", { date: "2026-12-30", finished: true }),
    ];
    expect(ids(activeEvents(events, today))).toEqual(["hoy", "enero", "sin-fecha", "pasado"]);
  });
});

describe("filterSolos", () => {
  const solos = [
    solo("nunca", { title: "Adagietto", composer: "Mahler" }),
    solo("reciente", { title: "Don Juan", composer: "Strauss", status: "ready" }),
    solo("olvidado", { title: "Sinfonía n.º 39", composer: "Mozart" }),
  ];
  const events = [event("one", { name: "Prueba ONE", soloIds: ["olvidado" as SoloId] })];
  const byId = studyBySolo([
    study("reciente", "2026-12-21T10:00:00Z"),
    study("olvidado", "2026-12-08T10:00:00Z"),
  ]);
  const run = (filter: SoloFilter, zone = "Europe/Madrid") =>
    ids(filterSolos(solos, events, byId, filter, today, zone));

  it("sin filtros, lo último estudiado va delante", () => {
    expect(run({})).toEqual(["reciente", "olvidado", "nunca"]);
  });
  it("busca sin tildes, por varias palabras y también por el evento", () => {
    expect(run({ query: "SINFONIA mozart" })).toEqual(["olvidado"]);
    expect(run({ query: "one" })).toEqual(["olvidado"]);
    expect(run({ query: "mahler juan" })).toEqual([]);
  });
  it("separa los nunca estudiados de los que llevan 14 días sin tocarse", () => {
    expect(run({ neverStudied: true })).toEqual(["nunca"]);
    expect(run({ stale: true })).toEqual(["olvidado"]);
  });
  it("los 14 días se cuentan en la zona horaria de la persona", () => {
    const late = studyBySolo([study("olvidado", "2026-12-08T23:30:00Z")]);
    const stale = (zone: string) =>
      ids(filterSolos(solos, events, late, { stale: true }, today, zone));
    expect(stale("America/Bogota")).toEqual(["olvidado"]);
    expect(stale("Europe/Madrid")).toEqual([]);
  });
  it("filtra por estado y por evento", () => {
    expect(run({ status: "ready" })).toEqual(["reciente"]);
    expect(run({ eventId: "one" })).toEqual(["olvidado"]);
  });
});

describe("soloForToday", () => {
  const byId = studyBySolo([
    study("a", "2026-12-20T10:00:00Z"),
    study("b", "2026-12-10T10:00:00Z"),
    study("c", "2026-12-01T10:00:00Z"),
  ]);
  it("el no preparado que lleva más sin tocarse, y antes los nunca estudiados", () => {
    const solos = [solo("a"), solo("b"), solo("c", { status: "ready" })];
    expect(soloForToday(solos, byId)?.id).toBe("b");
    expect(soloForToday([...solos, solo("nuevo")], byId)?.id).toBe("nuevo");
  });
  it("con todo preparado, el que más lleva parado; sin solos, ninguno", () => {
    const ready = ["a", "c", "b"].map((id) => solo(id, { status: "ready" }));
    expect(soloForToday(ready, byId)?.id).toBe("c");
    expect(soloForToday([], byId)).toBeUndefined();
  });
});

describe("nextEvent", () => {
  const today = parseDayKey("2026-12-22");
  it("el de hoy cuenta; el de ayer y los terminados, no", () => {
    const past = event("ayer", { date: "2026-12-21" });
    const hoy = event("hoy", { date: "2026-12-22" });
    const undated = event("sin fecha", { date: null });
    expect(nextEvent([past, undated, hoy], today)?.id).toBe("hoy");
    expect(nextEvent([past, undated], today)?.id).toBe("sin fecha");
    expect(nextEvent([past, { ...hoy, finished: true }], today)).toBeUndefined();
  });
});

describe("soloBlockName", () => {
  it("nunca pasa de los 80 caracteres que admite una fase", () => {
    expect(soloBlockName({ title: "Don Juan", composer: "Strauss" })).toBe("Don Juan · Strauss");
    expect(soloBlockName({ title: "Don Juan", composer: null })).toBe("Don Juan");
    expect(soloBlockName({ title: "x".repeat(200), composer: "Strauss" })).toHaveLength(80);
  });
});

describe("shuffle", () => {
  it("devuelve los mismos solos, una vez cada uno, sin tocar la lista", () => {
    const items = ["a", "b", "c", "d"];
    const result = shuffle(items);
    expect([...result].sort()).toEqual(items);
    expect(items).toEqual(["a", "b", "c", "d"]);
  });
  it("cualquier solo puede salir primero", () => {
    const first = new Set(Array.from({ length: 300 }, () => shuffle(["a", "b", "c"])[0]));
    expect(first.size).toBe(3);
  });
});

describe("moveItem", () => {
  it("mueve y no se sale de la lista", () => {
    expect(moveItem(["a", "b", "c"], 0, 1)).toEqual(["b", "a", "c"]);
    expect(moveItem(["a", "b"], 0, -1)).toEqual(["a", "b"]);
    expect(moveItem(["a", "b"], 1, 2)).toEqual(["a", "b"]);
  });
});
