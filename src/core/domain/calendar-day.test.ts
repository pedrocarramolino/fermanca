import { describe, expect, it } from "vitest";
import {
  addDays,
  calendarDay,
  dayKey,
  firstOfMonth,
  mondayOf,
  parseDayKey,
  startOfDay,
} from "@/core/domain/calendar-day";

const dayIn = (instant: string, timeZone: string) =>
  dayKey(calendarDay(new Date(instant), timeZone));

describe("calendarDay", () => {
  it("usa el día de cada zona, no el de UTC", () => {
    expect(dayIn("2026-12-21T23:30:00Z", "Europe/Madrid")).toBe("2026-12-22"); // 00:30
    expect(dayIn("2026-12-22T01:00:00Z", "America/Bogota")).toBe("2026-12-21"); // 20:00
    expect(dayIn("2026-12-21T12:00:00Z", "Pacific/Auckland")).toBe("2026-12-22"); // 01:00
  });

  it("tiene en cuenta el horario de verano", () => {
    expect(dayIn("2026-07-01T22:30:00Z", "Europe/Madrid")).toBe("2026-07-02");
    expect(dayIn("2026-01-01T22:30:00Z", "Europe/Madrid")).toBe("2026-01-01");
  });

  it("la medianoche exacta ya es el día nuevo", () => {
    expect(dayIn("2026-12-21T23:00:00Z", "Europe/Madrid")).toBe("2026-12-22");
    expect(dayIn("2026-12-21T22:59:59.999Z", "Europe/Madrid")).toBe("2026-12-21");
  });
});

describe("sumar días y buscar el lunes o el mes", () => {
  it("cruza meses, años y cambios de hora", () => {
    expect(dayKey(addDays(parseDayKey("2026-12-31"), 1))).toBe("2027-01-01");
    expect(dayKey(addDays(parseDayKey("2026-03-30"), -1))).toBe("2026-03-29");
  });

  it("la semana empieza en lunes, también vista desde un domingo", () => {
    expect(dayKey(mondayOf(parseDayKey("2026-12-21")))).toBe("2026-12-21");
    expect(dayKey(mondayOf(parseDayKey("2026-12-27")))).toBe("2026-12-21");
    expect(dayKey(mondayOf(parseDayKey("2027-01-01")))).toBe("2026-12-28");
  });

  it("los meses cruzan de año", () => {
    expect(dayKey(firstOfMonth(parseDayKey("2027-01-31"), -1))).toBe("2026-12-01");
    expect(dayKey(firstOfMonth(parseDayKey("2026-12-31"), 1))).toBe("2027-01-01");
  });
});

describe("startOfDay", () => {
  const start = (day: string, timeZone: string) =>
    startOfDay(parseDayKey(day), timeZone).toISOString();

  it("da el instante de la medianoche local", () => {
    expect(start("2026-12-21", "Europe/Madrid")).toBe("2026-12-20T23:00:00.000Z");
    expect(start("2026-07-01", "Europe/Madrid")).toBe("2026-06-30T22:00:00.000Z");
    expect(start("2026-12-21", "America/Bogota")).toBe("2026-12-21T05:00:00.000Z");
  });

  it("acierta los días en que cambia la hora", () => {
    expect(start("2026-03-29", "Europe/Madrid")).toBe("2026-03-28T23:00:00.000Z");
    expect(start("2026-10-25", "Europe/Madrid")).toBe("2026-10-24T22:00:00.000Z");
  });

  it("si la medianoche no existe, el día empieza a la 01:00", () => {
    // Chile adelanta el reloj a las 24:00 del sábado.
    const instant = startOfDay(parseDayKey("2025-09-07"), "America/Santiago");
    expect(instant.toISOString()).toBe("2025-09-07T04:00:00.000Z");
    expect(dayKey(calendarDay(instant, "America/Santiago"))).toBe("2025-09-07");
  });

  it("en cualquier zona, es el primer instante de ese día", () => {
    for (const timeZone of ["Europe/Madrid", "America/New_York", "Asia/Kolkata", "Asia/Tokyo"]) {
      for (let i = 0; i < 366; i++) {
        const day = addDays(parseDayKey("2026-01-01"), i);
        const instant = startOfDay(day, timeZone);
        expect(dayKey(calendarDay(instant, timeZone))).toBe(dayKey(day));
        expect(dayKey(calendarDay(new Date(instant.getTime() - 1), timeZone))).toBe(
          dayKey(addDays(day, -1)),
        );
      }
    }
  });
});
