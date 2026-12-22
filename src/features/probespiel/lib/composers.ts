import type { Solo } from "@/core/domain/probespiel";

export function composersOf(solos: Solo[]): string[] {
  return [...new Set(solos.flatMap((solo) => solo.composer ?? []))].sort((a, b) =>
    a.localeCompare(b),
  );
}

/** Inicio con estos solos ya puestos en la sesión de hoy. */
export function practiceHref(solos: Pick<Solo, "id">[]): string {
  return `/?solos=${solos.map((solo) => solo.id).join(",")}#sesion`;
}
