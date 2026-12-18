"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

const KNOB = 48;
const PAD = 4;
/** Fracción del recorrido a partir de la cual soltar cuenta como confirmar. */
const CONFIRM_AT = 0.85;

/**
 * "Desliza para comenzar" del rediseño "Cristal": arrastrar el pomo hasta el
 * final confirma; soltarlo antes lo devuelve con un rebote. Un toque sin
 * arrastrar no empieza nada (empezar sin querer una sesión es justo lo que
 * evita), solo da un empujoncito para enseñar el gesto. Con teclado es un
 * botón normal: Intro o Espacio confirman.
 */
export function SlideToStart({
  label,
  pendingLabel,
  pending,
  disabled,
  onConfirm,
}: {
  label: string;
  pendingLabel: string;
  pending: boolean;
  disabled: boolean;
  onConfirm: () => void;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ startX: number; startPos: number; moved: boolean } | null>(null);
  const [pos, setPos] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [nudge, setNudge] = useState(false);

  const inactive = disabled || pending;
  const maxPos = () => (trackRef.current?.clientWidth ?? 0) - KNOB - PAD * 2;

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (inactive) return;
    drag.current = { startX: event.clientX, startPos: pos, moved: false };
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(true);
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    const state = drag.current;
    if (!state) return;
    const dx = event.clientX - state.startX;
    if (Math.abs(dx) > 4) state.moved = true;
    setPos(Math.max(0, Math.min(maxPos(), state.startPos + dx)));
  }

  function handlePointerUp() {
    const state = drag.current;
    drag.current = null;
    setDragging(false);
    if (!state) return;
    if (!state.moved) {
      setNudge(true);
      setTimeout(() => setNudge(false), 450);
      setPos(0);
      return;
    }
    if (pos >= maxPos() * CONFIRM_AT) {
      setPos(maxPos());
      onConfirm();
    } else {
      setPos(0);
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (inactive) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onConfirm();
    }
  }

  return (
    <div
      ref={trackRef}
      role="button"
      tabIndex={inactive ? -1 : 0}
      aria-disabled={inactive}
      aria-label={pending ? pendingLabel : label}
      onKeyDown={handleKeyDown}
      className={cn(
        "bg-foreground relative h-14 w-full touch-pan-y overflow-hidden rounded-full select-none",
        "focus-visible:ring-ring/50 outline-none focus-visible:ring-3",
        disabled && "opacity-50",
      )}
    >
      <div
        aria-hidden
        className={cn(
          "from-primary absolute inset-y-0 left-0 rounded-full bg-linear-to-r to-[oklch(0.72_0.12_180)] shadow-[0_0_24px_oklch(0.72_0.12_180)]",
          !dragging && "transition-[width] duration-500 ease-[cubic-bezier(0.3,1.4,0.5,1)]",
        )}
        // Mientras arranca la sesión el relleno se queda lleno (sin medir:
        // leer el ancho de la pista durante el render no se puede).
        style={{ width: pending ? "100%" : pos + KNOB + PAD * 2 }}
      />
      <span
        aria-hidden
        className="text-background absolute inset-0 grid place-items-center pl-10 text-sm font-bold"
      >
        {pending ? pendingLabel : label}
      </span>
      <div
        aria-hidden
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={cn(
          "text-primary absolute top-1 left-1 grid size-12 cursor-grab touch-none place-items-center rounded-full bg-white shadow-[0_6px_16px_rgba(0,0,0,0.25)] active:cursor-grabbing",
          !dragging && "transition-transform duration-500 ease-[cubic-bezier(0.3,1.4,0.5,1)]",
          inactive && "cursor-default",
          pending && "right-1 left-auto",
        )}
        style={pending ? undefined : { transform: `translateX(${nudge ? 28 : pos}px)` }}
      >
        <ChevronRight className="size-6" strokeWidth={2.6} />
      </div>
    </div>
  );
}
