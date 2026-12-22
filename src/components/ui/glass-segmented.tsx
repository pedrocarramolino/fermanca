"use client";

import { useEffect, useId, useState, type ComponentType } from "react";
import { LayoutGroup, motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

/** Animación del icono al elegir la opción (ver .fm-ico-* en globals.css). */
export type IconAnimation = "spin" | "swing" | "pop";

export type GlassSegmentedOption<T extends string | number> = {
  value: T;
  label: string;
  icon?: ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  iconAnimation?: IconAnimation;
};

const LENS_MS = 380;
const SPRING = { type: "spring" as const, stiffness: 420, damping: 34, mass: 0.8 };

/**
 * Selector de una opción entre pocas, con la misma píldora de la barra de
 * abajo: oscura en la opción elegida y, al cambiar, viaja hasta la nueva
 * como una lente de cristal (transparente, un poco más grande, con el icono
 * aumentado). El icono de la opción elegida hace su propia animación.
 */
export function GlassSegmented<T extends string | number>({
  options,
  value,
  onChange,
  ariaLabel,
  ariaLabelledBy,
  className,
}: {
  options: GlassSegmentedOption<T>[];
  value: T | null;
  onChange: (value: T) => void;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  className?: string;
}) {
  const id = useId();
  const reduceMotion = useReducedMotion();
  const [prevValue, setPrevValue] = useState(value);
  const [lensing, setLensing] = useState(false);
  const [tick, setTick] = useState(0);
  if (prevValue !== value) {
    setPrevValue(value);
    if (!reduceMotion && prevValue !== null && value !== null) {
      setLensing(true);
      setTick((n) => n + 1);
    }
  }
  useEffect(() => {
    if (!lensing) return;
    const timer = setTimeout(() => setLensing(false), LENS_MS);
    return () => clearTimeout(timer);
  }, [lensing, tick]);
  const lens = !reduceMotion && lensing;
  const spring = reduceMotion ? { duration: 0 } : SPRING;

  return (
    <LayoutGroup id={id}>
      <div
        role="group"
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        className={cn(
          "bg-muted/70 ring-border/60 inline-flex max-w-full items-center gap-0.5 rounded-full p-1 ring-1",
          className,
        )}
      >
        {options.map((option) => {
          const selected = option.value === value;
          const Icon = option.icon;
          return (
            <button
              key={String(option.value)}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(option.value)}
              className={cn(
                "focus-visible:ring-ring/50 relative flex h-9 min-w-9 flex-1 items-center justify-center gap-1.5 rounded-full px-3 text-sm font-semibold whitespace-nowrap transition-colors duration-200 focus-visible:ring-3 focus-visible:outline-none",
                selected
                  ? lens
                    ? "text-foreground"
                    : "text-background"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {selected && (
                <motion.span
                  aria-hidden
                  layoutId="glass-segmented-pill"
                  transition={spring}
                  style={{ borderRadius: 9999 }}
                  className="absolute inset-0"
                >
                  <motion.span
                    animate={{ scale: lens ? 1.1 : 1 }}
                    transition={spring}
                    style={{ borderRadius: 9999 }}
                    className="absolute inset-0"
                  >
                    <motion.span
                      animate={{ opacity: lens ? 0 : 1 }}
                      transition={{ duration: reduceMotion ? 0 : 0.16 }}
                      className="bg-foreground absolute inset-0 rounded-full"
                    />
                    <motion.span
                      initial={false}
                      animate={{ opacity: lens ? 1 : 0 }}
                      transition={{ duration: reduceMotion ? 0 : 0.16 }}
                      className="fm-nav-lens absolute inset-0 rounded-full"
                    />
                  </motion.span>
                </motion.span>
              )}
              {Icon && (
                <motion.span
                  key={selected ? `on-${tick}` : "off"}
                  animate={{ scale: selected && lens ? 1.18 : 1 }}
                  transition={spring}
                  className={cn(
                    "relative flex",
                    selected &&
                      tick > 0 &&
                      option.iconAnimation &&
                      `fm-ico-${option.iconAnimation}`,
                  )}
                >
                  <Icon className="size-4" aria-hidden />
                </motion.span>
              )}
              <span className="relative">{option.label}</span>
            </button>
          );
        })}
      </div>
    </LayoutGroup>
  );
}
