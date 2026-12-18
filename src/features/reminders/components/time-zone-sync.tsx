"use client";

import { useEffect } from "react";
import { syncTimezone } from "@/features/reminders/application/actions";

const SYNCED_KEY = "fermanca:tz-synced";

/**
 * Guarda la zona horaria del navegador al abrir Inicio, como mucho una vez
 * al día por dispositivo. Antes solo se guardaba al entrar en Avisos, así
 * que casi todo el mundo seguía con 'UTC' — y los avisos para volver a
 * practicar, que salen por la tarde en la hora de cada uno, la necesitan.
 */
export function TimeZoneSync() {
  useEffect(() => {
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const stamp = `${timezone}|${new Date().toDateString()}`;
    try {
      if (localStorage.getItem(SYNCED_KEY) === stamp) return;
      localStorage.setItem(SYNCED_KEY, stamp);
    } catch {
      return;
    }
    void syncTimezone(timezone).catch(() => {
      // Se reintentará otro día; no afecta a nada de la pantalla.
    });
  }, []);
  return null;
}
