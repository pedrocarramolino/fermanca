import { describe, expect, it } from "vitest";
import { calendarDay, dayKey, parseDayKey } from "@/core/domain/calendar-day";
import {
  activityHeatmap,
  bestStreakDays,
  currentStreakDays,
  practiceSecondsByDay,
  streakMilestone,
  weeklyCompliance,
} from "@/core/domain/streaks";
import { testSession } from "@/core/domain/test-session";

const MADRID = "Europe/Madrid";
const practiced = (...days: string[]) => new Map(days.map((day) => [day, 1800]));

describe("practiceSecondsByDay", () => {
  it("practicar a las 00:30 en España cuenta para ese día", () => {
    const byDay = practiceSecondsByDay([testSession("2026-12-21T23:30:00Z")], MADRID);
    expect([...byDay.keys()]).toEqual(["2026-12-22"]);
  });

  it("practicar por la tarde en América no cuenta para mañana", () => {
    const byDay = practiceSecondsByDay([testSession("2026-12-22T01:00:00Z")], "America/Bogota");
    expect([...byDay.keys()]).toEqual(["2026-12-21"]);
  });

  it("suma las del mismo día y descarta la que sigue en curso", () => {
    const byDay = practiceSecondsByDay(
      [
        testSession("2026-12-22T09:00:00Z", 20),
        testSession("2026-12-22T18:00:00Z", 40),
        testSession("2026-12-23T09:00:00Z", 10, { status: "in_progress" }),
      ],
      MADRID,
    );
    expect([...byDay]).toEqual([["2026-12-22", 3600]]);
  });
});

describe("currentStreakDays", () => {
  const today = parseDayKey("2026-12-22");

  it("cuenta los días seguidos hasta hoy", () => {
    expect(currentStreakDays(practiced("2026-12-20", "2026-12-21", "2026-12-22"), today)).toBe(3);
  });

  it("sigue viva si hoy aún no se ha practicado", () => {
    expect(currentStreakDays(practiced("2026-12-20", "2026-12-21"), today)).toBe(2);
  });

  it("se rompe tras un día entero sin practicar", () => {
    expect(currentStreakDays(practiced("2026-12-19", "2026-12-20"), today)).toBe(0);
    expect(currentStreakDays(new Map(), today)).toBe(0);
  });

  it("no se pierde por practicar pasada la medianoche", () => {
    const sessions = [
      testSession("2026-12-21T19:00:00Z"), // lunes a las 20:00
      testSession("2026-12-21T23:30:00Z"), // martes a las 00:30
      testSession("2026-12-23T19:00:00Z"), // miércoles a las 20:00
    ];
    const wednesday = parseDayKey("2026-12-23");
    expect(currentStreakDays(practiceSecondsByDay(sessions, MADRID), wednesday)).toBe(3);
    // Contando en UTC, como antes, el martes salía vacío y la racha se rompía.
    expect(currentStreakDays(practiceSecondsByDay(sessions, "UTC"), wednesday)).toBe(1);
  });

  it("aguanta el cambio de hora", () => {
    const sessions = ["2026-03-28", "2026-03-29", "2026-03-30"].map((day) =>
      testSession(`${day}T21:30:00Z`),
    );
    const now = calendarDay(new Date("2026-03-30T21:45:00Z"), MADRID);
    expect(currentStreakDays(practiceSecondsByDay(sessions, MADRID), now)).toBe(3);
  });
});

describe("bestStreakDays", () => {
  it("encuentra el tramo más largo aunque no sea el último", () => {
    expect(
      bestStreakDays(
        practiced("2026-12-30", "2026-12-31", "2027-01-01", "2027-01-05", "2027-01-06"),
      ),
    ).toBe(3);
    expect(bestStreakDays(new Map())).toBe(0);
  });
});

describe("hitos y cumplimiento", () => {
  it("al llegar a un hito, apunta al siguiente", () => {
    expect(streakMilestone(0)).toEqual({ target: 3, percentage: 0 });
    expect(streakMilestone(7)?.target).toBe(14);
    expect(streakMilestone(1000)).toBeNull();
  });

  it("cuenta solo los días de esta semana, de lunes a domingo", () => {
    const byDay = practiced("2026-12-20", "2026-12-21", "2026-12-27", "2026-12-28");
    expect(weeklyCompliance(byDay, parseDayKey("2026-12-23")).practicedDays).toBe(2);
  });

  it("el calendario acaba en la semana de hoy y empieza en lunes", () => {
    const weeks = activityHeatmap(practiced("2026-12-22"), 26, parseDayKey("2026-12-22"));
    expect(weeks).toHaveLength(26);
    expect(dayKey(weeks[25]![0]!.date)).toBe("2026-12-21");
    expect(weeks[25]![1]).toMatchObject({ seconds: 1800, level: 3 });
    expect(weeks[25]![2]!.level).toBe(0);
  });
});
