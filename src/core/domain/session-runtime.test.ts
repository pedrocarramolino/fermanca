import { describe, expect, it } from "vitest";
import { formatDurationClock, formatDurationShort } from "@/core/domain/duration";
import { resolveRuntimeState } from "@/core/domain/session-runtime";

const blocks = [
  { id: "a", plannedDurationSeconds: 600 },
  { id: "b", plannedDurationSeconds: 300 },
];
const start = new Date("2026-12-22T10:00:00Z");
const after = (seconds: number) => new Date(start.getTime() + seconds * 1000);

describe("resolveRuntimeState", () => {
  it("mide por la hora real, aunque el móvil haya estado bloqueado", () => {
    expect(resolveRuntimeState(blocks, 0, start, after(590))).toEqual({
      status: "running",
      activeBlockIndex: 0,
      elapsedInActiveBlock: 590,
      remainingInActiveBlock: 10,
    });
  });

  it("al agotarse la fase espera confirmación, sin saltar a la siguiente", () => {
    const waiting = { status: "awaiting-confirmation", activeBlockIndex: 0 };
    expect(resolveRuntimeState(blocks, 0, start, after(600))).toEqual(waiting);
    expect(resolveRuntimeState(blocks, 0, start, after(36_000))).toEqual(waiting);
  });

  it("si el reloj va atrasado no da tiempo negativo", () => {
    expect(resolveRuntimeState(blocks, 0, start, after(-5))).toMatchObject({
      elapsedInActiveBlock: 0,
      remainingInActiveBlock: 600,
    });
  });

  it("termina tras la última fase", () => {
    expect(resolveRuntimeState(blocks, 2, start, after(0))).toEqual({ status: "finished" });
  });
});

describe("duraciones", () => {
  it("se escriben como en la app", () => {
    expect(formatDurationShort(0)).toBe("0 min");
    expect(formatDurationShort(3570)).toBe("1 h"); // 59,5 min no es "60 min"
    expect(formatDurationShort(5400)).toBe("1 h 30 min");
    expect(formatDurationClock(65)).toBe("01:05");
    expect(formatDurationClock(3600)).toBe("60:00");
  });
});
