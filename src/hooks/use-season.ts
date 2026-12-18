"use client";

import { useEffect, useState } from "react";
import { SEASONS, seasonFor, type Season } from "@/lib/season";

/** Para previsualizar otra temporada en este dispositivo:
 * localStorage.setItem("fermanca:season-preview", "halloween"). */
export const SEASON_PREVIEW_KEY = "fermanca:season-preview";

/** La temporada de hoy (fecha local), o la de la vista previa. null en el
 * servidor y en el primer render: la fecha del cliente manda. */
export function useSeason(): Season | null {
  const [season, setSeason] = useState<Season | null>(null);
  useEffect(() => {
    let next = seasonFor(new Date());
    try {
      const preview = localStorage.getItem(SEASON_PREVIEW_KEY);
      if (preview && (SEASONS as readonly string[]).includes(preview)) next = preview as Season;
    } catch {
      // Sin almacenamiento: la de la fecha.
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSeason(next);
  }, []);
  return season;
}
