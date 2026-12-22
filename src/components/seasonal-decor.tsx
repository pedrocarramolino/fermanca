"use client";

import { isImmersiveRoute } from "@/lib/immersive-route";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import type { Season } from "@/lib/season";
import { useSeason } from "@/hooks/use-season";

const PARTICLES = 12;
/** La nieve, más discreta que el resto: pocos copos y pequeños. */
const SNOWFLAKES = 8;

interface Particle {
  left: number;
  delay: number;
  duration: number;
  size: number;
  opacity: number;
  sway: number;
}

/** Cómo se mueve cada temporada: cae, sube o cruza la pantalla. */
const MOTION: Record<Season, "fall" | "rise" | "drift" | null> = {
  christmas: "fall",
  "new-year": "rise",
  valentine: "rise",
  spring: "fall",
  summer: "rise",
  autumn: "fall",
  halloween: "drift",
};

function Shape({ season }: { season: Season }) {
  switch (season) {
    case "christmas":
      return (
        <span className="block size-full rounded-full bg-white shadow-[0_0_6px_1px_rgba(140,180,220,0.7)] dark:shadow-[0_0_6px_1px_rgba(255,255,255,0.35)]" />
      );
    case "new-year":
      return (
        <svg
          viewBox="0 0 24 24"
          className="size-full fill-amber-400 drop-shadow-[0_0_3px_rgba(251,191,36,0.7)]"
        >
          <path d="M12 0c.6 6.5 5.5 11.4 12 12-6.5.6-11.4 5.5-12 12-.6-6.5-5.5-11.4-12-12C6.5 11.4 11.4 6.5 12 0Z" />
        </svg>
      );
    case "valentine":
      return (
        <svg viewBox="0 0 24 24" className="size-full fill-rose-400/90">
          <path d="M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11Z" />
        </svg>
      );
    case "spring":
      return (
        <span className="block size-full rounded-[60%_0_60%_0] bg-pink-200 shadow-[0_0_2px_rgba(236,72,153,0.35)] dark:bg-pink-300/80" />
      );
    case "summer":
      return (
        <span className="block size-full rounded-full bg-amber-300/80 shadow-[0_0_10px_3px_rgba(252,211,77,0.55)]" />
      );
    case "autumn":
      return (
        <svg viewBox="0 0 24 24" className="size-full fill-orange-400/90">
          <path d="M12 2c3 3 7 4 9 3-1 4-1 8-4 11-2 2-5 2-5 2l-.5 4h-1L10 18s-3 0-5-2C2 13 2 9 1 5c2 1 6 0 9-3l1 6 1-6Z" />
        </svg>
      );
    case "halloween":
      return (
        <svg viewBox="0 0 32 16" className="size-full fill-violet-950/70 dark:fill-violet-300/60">
          <path d="M16 4c1-2 2-3 2-3l.5 3C21 3 24 1 27 0c0 3 2 5 5 6-3 0-5 2-6 4-1-1-3-2-5-1-2 1-3 4-5 7-2-3-3-6-5-7-2-1-4 0-5 1-1-2-3-4-6-4 3-1 5-3 5-6 3 1 6 3 8.5 4L14 1s1 1 2 3Z" />
        </svg>
      );
  }
}

/**
 * Decoración de temporada, automática según la fecha: un tinte suave en la
 * luz ambiental (html[data-season], ver globals.css) y unas pocas
 * partículas que no se pueden tocar y van por detrás de las tarjetas — copos en Navidad, destellos dorados
 * en Nochevieja, corazones en San Valentín, pétalos en primavera, motas de
 * luz en verano, hojas en otoño y murciélagos en Halloween. Nada durante
 * una sesión (allí manda la concentración) ni con "reducir movimiento"
 * (solo el tinte).
 */
export function SeasonalDecor() {
  const pathname = usePathname();
  const season = useSeason();
  const [state, setState] = useState<{ particles: Particle[]; reduceMotion: boolean }>({
    particles: [],
    reduceMotion: false,
  });
  const { particles, reduceMotion } = state;

  useEffect(() => {
    // El azar y la preferencia solo existen en el cliente: en el servidor
    // no se pinta nada (y así no hay desajuste de hidratación).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState({
      reduceMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      particles: Array.from({ length: PARTICLES }, () => ({
        left: Math.random() * 100,
        delay: -Math.random() * 20,
        duration: 16 + Math.random() * 12,
        size: 0.8 + Math.random() * 0.6,
        opacity: 0.4 + Math.random() * 0.35,
        sway: (Math.random() - 0.5) * 60,
      })),
    });
  }, []);

  const inSession = isImmersiveRoute(pathname);

  useEffect(() => {
    const root = document.documentElement;
    if (season && !inSession) root.dataset.season = season;
    else delete root.dataset.season;
    return () => {
      delete root.dataset.season;
    };
  }, [season, inSession]);

  if (!season || inSession || reduceMotion) return null;
  const motion = MOTION[season];
  if (!motion) return null;

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 overflow-hidden"
      // Mismo nivel que la luz ambiental (body::before, -1) y después en el
      // árbol: encima del fondo, debajo de cualquier contenido.
      style={{ zIndex: -1 }}
    >
      {particles
        .slice(0, season === "halloween" ? 5 : season === "christmas" ? SNOWFLAKES : PARTICLES)
        .map((p, index) => {
          const base = season === "christmas" ? 5 : season === "halloween" ? 16 : 11;
          const size = base * p.size;
          return (
            <span
              key={index}
              className={`fm-season-${motion} absolute`}
              style={
                {
                  left: motion === "drift" ? undefined : `${p.left}%`,
                  top: motion === "drift" ? `${8 + p.left * 0.6}%` : undefined,
                  width: size,
                  height: season === "halloween" ? size / 2 : size,
                  opacity:
                    season === "halloween" || season === "christmas" ? p.opacity * 0.7 : p.opacity,
                  animationDelay: `${motion === "drift" ? p.delay * 2 : p.delay}s`,
                  animationDuration: `${motion === "drift" ? p.duration * 1.6 : p.duration}s`,
                  "--fm-sway": `${p.sway}px`,
                  "--fm-o": p.opacity,
                } as React.CSSProperties
              }
            >
              <Shape season={season} />
            </span>
          );
        })}
    </div>
  );
}
