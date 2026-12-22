"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

/**
 * Lista cuyos elementos se abren al añadirse y se cierran al borrarse, en
 * vez de aparecer y desaparecer de golpe. La primera entrada no la hace
 * Motion (dejaría la lista invisible hasta hidratar) sino la clase CSS
 * .fm-stagger, escalonada según `index`.
 *
 * El hueco entre elementos va dentro de cada uno (`pb-2`), no como `gap` del
 * contenedor: así también se cierra con él y no queda un salto al final.
 */
export function AnimatedList({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <ul className={cn("-mb-2 flex flex-col", className)}>
      <AnimatePresence initial={false}>{children}</AnimatePresence>
    </ul>
  );
}

export function AnimatedItem({
  children,
  index = 0,
  as = "li",
}: {
  children: React.ReactNode;
  index?: number;
  as?: "li" | "div";
}) {
  const reduceMotion = useReducedMotion();
  const Comp = as === "li" ? motion.li : motion.div;
  return (
    <Comp
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      exit={{ opacity: 0, height: 0, overflow: "hidden" }}
      transition={{ duration: reduceMotion ? 0 : 0.3, ease: [0.2, 0.8, 0.2, 1] }}
    >
      <div className="fm-stagger pb-2" style={{ "--i": Math.min(index, 8) } as React.CSSProperties}>
        {children}
      </div>
    </Comp>
  );
}
