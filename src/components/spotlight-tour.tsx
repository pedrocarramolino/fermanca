"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { X, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Espera tras abrir la pantalla, para no aparecer de golpe. */
const START_DELAY_MS = 1200;
/** Margen con los bordes de la pantalla y separación con lo señalado. */
const EDGE = 16;
const GAP = 14;
const MAX_WIDTH = 320;
/** Lo que tardan en asentarse el dock o un scroll suave tras moverse. */
const SETTLE_MS = 450;
/** Lo que tapan abajo el dock y su margen. */
const DOCK_HEIGHT = 110;

export interface TourStep {
  key: string;
  /** Selector de lo que se señala. */
  target: string;
  /** Se desplaza con la página: se trae a la vista si hace falta. */
  inPage?: boolean;
  icon: LucideIcon;
  title: string;
  text: string;
}

export function hasSeenTour(key: string): boolean {
  try {
    return localStorage.getItem(key) === "1";
  } catch {
    // Sin almacenamiento saldría siempre: mejor que no salga.
    return true;
  }
}

export function markTourSeen(key: string) {
  try {
    localStorage.setItem(key, "1");
  } catch {
    // Sin almacenamiento tampoco llega a enseñarse.
  }
}

/**
 * Tutorial corto: un bocadillo que va señalando partes de la pantalla (con
 * un anillo que late) y explica para qué sirven. Sale una sola vez por
 * dispositivo y nunca encima de otro diálogo. El botón del último paso hace
 * algo (`onAction`); si alguien toca otra cosa por su cuenta, se retira.
 */
export function SpotlightTour({
  seenKey,
  steps,
  actionLabel,
  onAction,
}: {
  seenKey: string;
  steps: TourStep[];
  actionLabel: string;
  onAction: () => void;
}) {
  const t = useTranslations("Tour");
  const [index, setIndex] = useState<number | null>(null);
  const [anchor, setAnchor] = useState<DOMRect | null>(null);
  const bubble = useRef<HTMLDivElement>(null);
  const firstTarget = steps[0]!.target;
  const step = index === null ? null : steps[index]!;
  const target = step?.target;
  const inPage = step?.inPage ?? false;

  useEffect(() => {
    if (hasSeenTour(seenKey)) return;
    let timer: ReturnType<typeof setTimeout>;
    const tryStart = () => {
      if (!document.querySelector(firstTarget) || document.querySelector('[role="dialog"]')) {
        timer = setTimeout(tryStart, 1000);
        return;
      }
      setIndex(0);
    };
    timer = setTimeout(tryStart, START_DELAY_MS);
    return () => clearTimeout(timer);
  }, [seenKey, firstTarget]);

  const finish = useCallback(() => {
    markTourSeen(seenKey);
    setIndex(null);
  }, [seenKey]);

  useEffect(() => {
    if (!target) return;
    const element = document.querySelector<HTMLElement>(target);
    const measure = () => {
      if (element?.isConnected) setAnchor(element.getBoundingClientRect());
    };
    let settle: ReturnType<typeof setTimeout>;
    const update = () => {
      measure();
      clearTimeout(settle);
      settle = setTimeout(measure, SETTLE_MS);
    };
    const rect = element?.getBoundingClientRect();
    if (inPage && rect && (rect.top < 0 || rect.bottom > window.innerHeight - DOCK_HEIGHT)) {
      element?.scrollIntoView({ block: "center" });
    }
    update();
    const handleClick = (event: MouseEvent) => {
      const clicked = event.target as Element;
      if (!bubble.current?.contains(clicked) && clicked.closest("a, button")) finish();
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") finish();
    };
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, { passive: true });
    document.addEventListener("click", handleClick, true);
    document.addEventListener("keydown", handleKey);
    return () => {
      clearTimeout(settle);
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update);
      document.removeEventListener("click", handleClick, true);
      document.removeEventListener("keydown", handleKey);
    };
  }, [target, inPage, finish]);

  if (index === null || !step || !anchor) return null;

  const { icon: Icon } = step;
  const last = index === steps.length - 1;
  const screenWidth = document.documentElement.clientWidth;
  const width = Math.min(MAX_WIDTH, screenWidth - EDGE * 2);
  const center = anchor.left + anchor.width / 2;
  const left = Math.min(Math.max(center - width / 2, EDGE), screenWidth - width - EDGE);
  // Va al lado con más sitio: debajo de lo de arriba y encima de lo de abajo.
  const below = anchor.top + anchor.height / 2 < window.innerHeight / 2;

  return (
    <>
      {/* Anillo que late alrededor de lo que se explica: dice "es aquí". */}
      <span
        aria-hidden
        className="fm-tour-ring border-primary pointer-events-none fixed z-40 border-2"
        style={{
          left: anchor.left - 5,
          top: anchor.top - 5,
          width: anchor.width + 10,
          height: anchor.height + 10,
          borderRadius: Math.min(28, (anchor.height + 10) / 2),
        }}
      />
      <div
        ref={bubble}
        role="dialog"
        aria-modal="false"
        aria-labelledby="tour-title"
        aria-describedby="tour-text"
        className="fm-pop-in bg-popover text-popover-foreground ring-foreground/10 fixed z-50 rounded-2xl p-4 shadow-[0_18px_40px_-18px_rgba(14,60,55,0.55)] ring-1"
        style={{
          left,
          width,
          transformOrigin: `${center - left}px ${below ? "top" : "bottom"}`,
          ...(below
            ? { top: anchor.bottom + GAP }
            : { bottom: window.innerHeight - anchor.top + GAP }),
        }}
      >
        <div className="flex items-start gap-3">
          <span className="bg-primary text-primary-foreground grid size-9 shrink-0 place-items-center rounded-xl">
            <Icon className="size-5" aria-hidden />
          </span>
          <div
            key={step.key}
            aria-live="polite"
            className="fm-pop-soft flex min-w-0 flex-1 flex-col gap-1"
          >
            <p id="tour-title" className="font-bold">
              {step.title}
            </p>
            <p id="tour-text" className="text-muted-foreground text-sm">
              {step.text}
            </p>
          </div>
          <button
            type="button"
            onClick={finish}
            aria-label={t("skip")}
            className="text-muted-foreground hover:text-foreground -mt-1 -mr-1 grid size-8 shrink-0 place-items-center rounded-full"
          >
            <X className="size-4" />
          </button>
        </div>
        <div className="mt-3 flex items-center justify-between gap-3">
          {steps.length > 1 ? (
            <span
              role="img"
              className="flex gap-1"
              aria-label={t("progress", { step: index + 1, total: steps.length })}
            >
              {steps.map((s, i) => (
                <span
                  key={s.key}
                  className={`h-1.5 rounded-full transition-all duration-300 ${i === index ? "bg-primary w-5" : "bg-foreground/15 w-1.5"}`}
                />
              ))}
            </span>
          ) : (
            <span />
          )}
          <Button
            type="button"
            onClick={() => {
              if (!last) return setIndex(index + 1);
              finish();
              onAction();
            }}
          >
            {last ? actionLabel : t("next")}
          </Button>
        </div>
      </div>
    </>
  );
}
