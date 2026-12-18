"use client";

import { useEffect } from "react";
import { recordPushOpen } from "@/features/retention/application/actions";

/**
 * Los avisos de vuelta y de racha abren la app con ?desde=<origen>: aquí se
 * apunta (para saber si sirven, ver /community/retention) y se quita el
 * parámetro de la barra de direcciones, que no pinta nada al compartir o
 * recargar.
 */
export function PushOpenTracker() {
  useEffect(() => {
    const url = new URL(window.location.href);
    const source = url.searchParams.get("desde");
    if (!source) return;
    void recordPushOpen(source).catch(() => {
      // Medir es secundario: si falla, la app sigue igual.
    });
    url.searchParams.delete("desde");
    window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
  }, []);
  return null;
}
