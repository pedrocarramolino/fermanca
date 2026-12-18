"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

/** Última frase enseñada en esta pestaña, para no repetirla al volver. */
const LAST_PHRASE_KEY = "fermanca:last-home-phrase";

type TimeOfDay = "morning" | "afternoon" | "evening";

const GREETING_KEY: Record<TimeOfDay, "greetingMorning" | "greetingAfternoon" | "greetingEvening"> =
  {
    morning: "greetingMorning",
    afternoon: "greetingAfternoon",
    evening: "greetingEvening",
  };

function timeOfDayForHour(hour: number): TimeOfDay {
  if (hour < 6) return "evening";
  if (hour < 12) return "morning";
  if (hour < 20) return "afternoon";
  return "evening";
}

/**
 * El saludo depende de la hora LOCAL de quien mira la pantalla, no la del
 * servidor (que en Vercel es UTC) — por eso se calcula en un efecto, no
 * durante el render inicial: el servidor y el primer pintado del cliente
 * tienen que coincidir para no romper la hidratación, así que ambos
 * arrancan en null (greetingNeutral) y el efecto actualiza justo después,
 * ya con la hora real del dispositivo.
 */
export function HomeGreeting({ username }: { username: string | null }) {
  const t = useTranslations("Home");
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay | null>(null);
  const phrases = t.raw("phrases") as string[];
  const [phraseIndex, setPhraseIndex] = useState<number | null>(null);

  useEffect(() => {
    // La hora del dispositivo no se conoce durante el renderizado inicial
    // (tiene que coincidir con el del servidor para no romper la
    // hidratación) — solo se puede leer aquí, ya en el cliente. Lo mismo
    // con la frase de debajo: una distinta cada vez que se abre Inicio,
    // nunca la misma dos veces seguidas en esta pestaña.
    let last = -1;
    try {
      last = Number(sessionStorage.getItem(LAST_PHRASE_KEY) ?? -1);
    } catch {
      // Sin almacenamiento: puede repetirse, sin más.
    }
    let next = Math.floor(Math.random() * phrases.length);
    if (phrases.length > 1 && next === last) next = (next + 1) % phrases.length;
    try {
      sessionStorage.setItem(LAST_PHRASE_KEY, String(next));
    } catch {
      // Igual que arriba.
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTimeOfDay(timeOfDayForHour(new Date().getHours()));
    setPhraseIndex(next);
  }, [phrases.length]);

  const key = timeOfDay ? GREETING_KEY[timeOfDay] : "greetingNeutral";

  return (
    <div className="flex flex-col gap-1">
      <h1 className="text-3xl leading-tight font-extrabold tracking-tight text-balance">
        {username ? t(key, { username }) : t("greetingFallback")}
      </h1>
      {/* Hasta elegir la frase se reserva su hueco (sin texto) para que nada
          salte; luego entra con un fundido. */}
      <p
        key={phraseIndex ?? "pending"}
        className={cn(
          "text-muted-foreground min-h-[1.5em] text-balance",
          phraseIndex !== null && "fm-pop-soft",
        )}
      >
        {phraseIndex !== null ? phrases[phraseIndex] : "\u00a0"}
      </p>
    </div>
  );
}
