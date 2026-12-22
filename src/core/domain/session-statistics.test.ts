import { describe, expect, it } from "vitest";
import { dayKey, parseDayKey } from "@/core/domain/calendar-day";
import {
  averageSessionSeconds,
  categoryBreakdown,
  monthlySeries,
  sessionsCount,
  totalPracticedSeconds,
  weeklySeries,
} from "@/core/domain/session-statistics";
import { testBlock, testSession } from "@/core/domain/test-session";

const MADRID = "Europe/Madrid";
const today = parseDayKey("2026-12-22");

describe("weeklySeries", () => {
  it("el lunes a las 00:30 ya es la semana nueva", () => {
    const series = weeklySeries([testSession("2026-12-20T23:30:00Z", 30)], 2, today, MADRID);
    expect(series.map((b) => [dayKey(b.bucketStart), b.seconds])).toEqual([
      ["2026-12-14", 0],
      ["2026-12-21", 1800],
    ]);
  });

  it("deja fuera lo anterior al periodo y lo que está en curso", () => {
    const sessions = [
      testSession("2026-11-01T10:00:00Z"),
      testSession("2026-12-22T10:00:00Z", 30, { status: "in_progress" }),
    ];
    expect(weeklySeries(sessions, 2, today, MADRID).every((b) => b.seconds === 0)).toBe(true);
  });
});

describe("monthlySeries", () => {
  it("reparte por mes local y cruza de año", () => {
    const series = monthlySeries(
      [testSession("2026-12-31T23:30:00Z", 10), testSession("2026-12-31T22:30:00Z", 20)],
      2,
      parseDayKey("2027-01-31"),
      MADRID,
    );
    expect(series.map((b) => [dayKey(b.bucketStart), b.seconds])).toEqual([
      ["2026-12-01", 1200],
      ["2027-01-01", 600],
    ]);
  });
});

describe("totales", () => {
  it("no cuentan la sesión en curso", () => {
    const sessions = [
      testSession("2026-12-22T10:00:00Z", 20),
      testSession("2026-12-21T10:00:00Z", 40, { status: "abandoned" }),
      testSession("2026-12-22T12:00:00Z", 99, { status: "in_progress" }),
    ];
    expect(totalPracticedSeconds(sessions)).toBe(3600);
    expect(sessionsCount(sessions)).toBe(2);
    expect(averageSessionSeconds(sessions)).toBe(1800);
    expect(averageSessionSeconds([])).toBe(0);
  });

  it("suma por categoría, de más a menos, sin las fases de 0 segundos", () => {
    const sessions = [
      testSession("2026-12-22T10:00:00Z", 30, {
        blocks: [testBlock("escalas", 10), testBlock("obras", 15), testBlock("descanso", 0)],
      }),
      testSession("2026-12-21T10:00:00Z", 10, { blocks: [testBlock("escalas", 10)] }),
    ];
    expect(categoryBreakdown(sessions).map((c) => [c.categoryId, c.seconds])).toEqual([
      ["escalas", 1200],
      ["obras", 900],
    ]);
  });
});
