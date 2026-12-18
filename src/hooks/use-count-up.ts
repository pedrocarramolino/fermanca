"use client";

import { useEffect, useState } from "react";

/** Cuenta de 0 a `target` con frenada al final; sin animación con
 * "reducir movimiento". */
export function useCountUp(target: number, run: boolean, delayMs = 0): number {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!run) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const duration = reduce ? 0 : 1400;
    let frame = 0;
    const startAt = performance.now() + (reduce ? 0 : delayMs);
    const step = (now: number) => {
      const t = duration === 0 ? 1 : Math.min(1, Math.max(0, (now - startAt) / duration));
      const eased = 1 - (1 - t) ** 4;
      setValue(Math.round(target * eased));
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target, run, delayMs]);
  return value;
}
