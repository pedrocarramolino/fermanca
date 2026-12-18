"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

const DEFAULT_HOLD_MS = 600;

/**
 * Botón que solo actúa si se mantiene pulsado un momento: para acciones
 * que no se deshacen y que están justo al lado de otra que se toca mucho
 * (aquí, "terminar fase" junto a pausar). Mientras se mantiene, una capa
 * rellena el botón de izquierda a derecha; si se suelta antes, se vacía y
 * aparece una pista de que hay que mantenerlo. Funciona igual con el dedo,
 * el ratón y el teclado (Intro o Espacio mantenidos).
 */
export function HoldToConfirmButton({
  onConfirm,
  hint,
  className,
  fillClassName,
  holdMs = DEFAULT_HOLD_MS,
  children,
}: {
  onConfirm: () => void;
  /** Se lee siempre a lectores de pantalla y se enseña al tocar sin mantener. */
  hint: string;
  className?: string;
  fillClassName?: string;
  holdMs?: number;
  children: ReactNode;
}) {
  const hintId = useId();
  const [holding, setHolding] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const timerRef = useRef<number | null>(null);
  const hintTimerRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
    },
    [],
  );

  function start() {
    if (timerRef.current) return;
    setHolding(true);
    setShowHint(false);
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      setHolding(false);
      navigator.vibrate?.(30);
      onConfirm();
    }, holdMs);
  }

  function cancel() {
    if (!timerRef.current) return;
    window.clearTimeout(timerRef.current);
    timerRef.current = null;
    setHolding(false);
    // Se soltó antes de tiempo: se explica qué hay que hacer.
    setShowHint(true);
    if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
    hintTimerRef.current = window.setTimeout(() => setShowHint(false), 2200);
  }

  return (
    <div className="relative flex min-w-0 flex-1 flex-col">
      <button
        type="button"
        aria-describedby={hintId}
        className={cn(
          "relative isolate inline-flex touch-none items-center justify-center overflow-hidden outline-none select-none [-webkit-touch-callout:none] focus-visible:ring-[3px] focus-visible:ring-white/50",
          holding && "scale-[0.98]",
          "transition-transform duration-150",
          className,
        )}
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          start();
        }}
        onPointerUp={cancel}
        onPointerCancel={cancel}
        onContextMenu={(event) => event.preventDefault()}
        onKeyDown={(event) => {
          if ((event.key === "Enter" || event.key === " ") && !event.repeat) {
            event.preventDefault();
            start();
          }
        }}
        onKeyUp={(event) => {
          if (event.key === "Enter" || event.key === " ") cancel();
        }}
        onBlur={cancel}
      >
        <span
          aria-hidden
          className={cn(
            "absolute inset-0 -z-10 origin-left bg-[oklch(0.42_0.09_183)]/25",
            fillClassName,
          )}
          style={{
            transform: `scaleX(${holding ? 1 : 0})`,
            transition: holding
              ? `transform ${holdMs}ms linear`
              : "transform 220ms cubic-bezier(0.3, 0.7, 0.3, 1)",
          }}
        />
        {children}
      </button>
      <span
        id={hintId}
        role="status"
        className={cn(
          "pointer-events-none absolute inset-x-0 bottom-full mb-2 text-center text-xs text-white/80 transition-opacity duration-200",
          showHint ? "opacity-100" : "sr-only opacity-0",
        )}
      >
        {hint}
      </span>
    </div>
  );
}
