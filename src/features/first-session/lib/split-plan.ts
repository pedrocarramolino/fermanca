export interface PlanCategory {
  id: string;
  name: string;
  color: string;
}

export interface PlannedBlock extends PlanCategory {
  minutes: number;
}

/**
 * Reparte `totalMinutes` entre las categorías elegidas, en el orden en que
 * vienen: a partes iguales en minutos enteros, y lo que sobra de redondear
 * se lo lleva la primera (el calentamiento, si se eligió, que va delante).
 * Nunca deja una fase con menos de 1 minuto.
 */
export function splitPlan(categories: PlanCategory[], totalMinutes: number): PlannedBlock[] {
  if (categories.length === 0) return [];
  const usable = categories.slice(0, Math.max(1, totalMinutes));
  const base = Math.floor(totalMinutes / usable.length);
  const remainder = totalMinutes - base * usable.length;
  return usable.map((category, index) => ({
    ...category,
    minutes: base + (index === 0 ? remainder : 0),
  }));
}
