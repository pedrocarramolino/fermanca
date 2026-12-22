import { describe, expect, it } from "vitest";
import { calendarDay, parseDayKey } from "@/core/domain/calendar-day";
import { daysUntil } from "@/core/domain/calendar-event";
import {
  currentWeekStartKey,
  isValidWeeklyGoalTarget,
  parseWeeklyGoalHours,
  weeklyGoalProgress,
  weeklyPractice,
} from "@/core/domain/weekly-goal";
import { testSession } from "@/core/domain/test-session";

describe("semana del objetivo", () => {
  it("cambia a medianoche del lunes en la hora de cada uno", () => {
    const instant = new Date("2026-12-20T23:30:00Z");
    expect(currentWeekStartKey(calendarDay(instant, "Europe/Madrid"))).toBe("2026-12-21");
    expect(currentWeekStartKey(calendarDay(instant, "America/Bogota"))).toBe("2026-12-14");
  });
});

describe("progreso", () => {
  const goal = { targetDays: 5, targetSeconds: 3600 };

  it("dos sesiones el mismo día son un solo día", () => {
    const sessions = [
      testSession("2026-12-22T09:00:00Z", 20),
      testSession("2026-12-22T18:00:00Z", 10),
    ];
    expect(weeklyPractice(sessions, "Europe/Madrid")).toEqual({
      practicedDays: 1,
      practicedSeconds: 1800,
    });
  });

  it("se cumple al llegar justo a las horas y no pasa del 100 %", () => {
    expect(weeklyGoalProgress({ practicedDays: 1, practicedSeconds: 3599 }, goal).reached).toBe(
      false,
    );
    expect(weeklyGoalProgress({ practicedDays: 1, practicedSeconds: 3600 }, goal).reached).toBe(
      true,
    );
    expect(weeklyGoalProgress({ practicedDays: 7, practicedSeconds: 9999 }, goal)).toMatchObject({
      daysPercentage: 100,
      secondsPercentage: 100,
    });
  });
});

describe("horas escritas a mano", () => {
  it.each([
    ["3", 3],
    ["1,5", 1.5],
    [" 0.75 ", 0.75],
    ["", null],
    ["0", null],
    ["-2", null],
    ["169", null],
    ["tres", null],
  ])("%j → %j", (text, expected) => {
    expect(parseWeeklyGoalHours(text)).toBe(expected);
  });

  it("el servidor rechaza valores imposibles", () => {
    expect(isValidWeeklyGoalTarget(5, 10)).toBe(true);
    expect(isValidWeeklyGoalTarget(8, 10)).toBe(false);
    expect(isValidWeeklyGoalTarget(2.5, 10)).toBe(false);
    expect(isValidWeeklyGoalTarget(5, Number.NaN)).toBe(false);
  });
});

describe("daysUntil", () => {
  it("cuenta días del calendario, también con cambio de hora por medio", () => {
    const today = parseDayKey("2026-03-28");
    expect(daysUntil("2026-03-28", today)).toBe(0);
    expect(daysUntil("2026-03-30", today)).toBe(2);
    expect(daysUntil("2026-03-27", today)).toBe(-1);
  });
});
