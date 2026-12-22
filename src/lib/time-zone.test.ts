import { describe, expect, it } from "vitest";
import { resolveTimeZone, storedTimeZone } from "@/lib/time-zone";

describe("zona horaria", () => {
  it("de la cookie, o España si falta o no vale", () => {
    expect(resolveTimeZone("America%2FBogota")).toBe("America/Bogota");
    expect(resolveTimeZone(undefined)).toBe("Europe/Madrid");
    expect(resolveTimeZone("Marte/Olimpo")).toBe("Europe/Madrid");
    expect(resolveTimeZone("%E0%A4%A")).toBe("Europe/Madrid");
  });

  it("de los ajustes: UTC es el valor por defecto, o sea, no se sabe", () => {
    expect(storedTimeZone("UTC")).toBe("Europe/Madrid");
    expect(storedTimeZone(null)).toBe("Europe/Madrid");
    expect(storedTimeZone("Asia/Tokyo")).toBe("Asia/Tokyo");
  });
});
