"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Se guarda al terminar o saltar el tutorial: sale una sola vez. */
const SEEN_KEY = "fermanca:pulso-tour:v1";
/** Espera tras abrir Inicio antes de enseñarlo, para no aparecer de golpe. */
const START_DELAY_MS = 1200;
const STEPS = ["meet", "tell", "plan"] as const;

function markSeen() {
  try {
    localStorage.setItem(SEEN_KEY, "1");
  } catch {
    // Sin almacenamiento: como mucho se vería otra vez.
  }
}

/**
 * Tutorial corto de Pulso: un bocadillo de tres pasos que señala el botón
 * flotante (con un anillo que late) y explica qué hace. Sale una sola vez
 * por dispositivo y nunca encima de otro diálogo (HomeMoments lo ordena
 * con la bienvenida y el resumen del mes). El último paso abre Pulso.
 */
export function PulsoTour() {
  const t = useTranslations("PulsoTour");
  const tPulso = useTranslations("Pulso");
  const triggerLabel = tPulso("trigger");
  const [step, setStep] = useState<number | null>(null);
  const [anchor, setAnchor] = useState<DOMRect | null>(null);

  useEffect(() => {
    try {
      if (localStorage.getItem(SEEN_KEY) === "1") return;
    } catch {
      return;
    }
    let timer: ReturnType<typeof setTimeout>;
    const tryStart = () => {
      const trigger = document.querySelector<HTMLElement>(`button[aria-label="${triggerLabel}"]`);
      const dialogOpen = document.querySelector('[role="dialog"]');
      if (!trigger || dialogOpen) {
        timer = setTimeout(tryStart, 1000);
        return;
      }
      setAnchor(trigger.getBoundingClientRect());
      setStep(0);
    };
    timer = setTimeout(tryStart, START_DELAY_MS);
    return () => clearTimeout(timer);
  }, [triggerLabel]);

  useEffect(() => {
    if (step === null) return;
    const update = () => {
      const trigger = document.querySelector<HTMLElement>(`button[aria-label="${triggerLabel}"]`);
      if (trigger) setAnchor(trigger.getBoundingClientRect());
    };
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update);
    };
  }, [step, triggerLabel]);

  if (step === null || !anchor) return null;

  const key = STEPS[step]!;
  const last = step === STEPS.length - 1;

  function finish() {
    markSeen();
    setStep(null);
  }

  function tryPulso() {
    finish();
    document.querySelector<HTMLElement>(`button[aria-label="${triggerLabel}"]`)?.click();
  }

  const ringSize = Math.max(anchor.width, anchor.height) + 16;

  return (
    <>
      {/* Anillo que late alrededor del botón de Pulso: dice "es aquí". */}
      <span
        aria-hidden
        className="border-primary pointer-events-none fixed z-40 animate-ping rounded-full border-2 [animation-duration:1.6s]"
        style={{
          width: ringSize,
          height: ringSize,
          left: anchor.left + anchor.width / 2 - ringSize / 2,
          top: anchor.top + anchor.height / 2 - ringSize / 2,
        }}
      />
      <div
        role="dialog"
        aria-modal="false"
        aria-labelledby="pulso-tour-title"
        aria-describedby="pulso-tour-text"
        className="fm-pop-in bg-popover text-popover-foreground ring-foreground/10 fixed right-4 z-50 w-[min(20rem,calc(100vw-2rem))] origin-bottom-right rounded-2xl p-4 shadow-[0_18px_40px_-18px_rgba(14,60,55,0.55)] ring-1"
        style={{ bottom: `calc(${window.innerHeight - anchor.top}px + 0.75rem)` }}
      >
        <div className="flex items-start gap-3">
          <span className="bg-primary text-primary-foreground grid size-9 shrink-0 place-items-center rounded-xl">
            <Sparkles className="size-5" aria-hidden />
          </span>
          <div key={key} className="fm-pop-soft flex flex-1 flex-col gap-1">
            <p id="pulso-tour-title" className="font-bold">
              {t(`${key}.title`)}
            </p>
            <p id="pulso-tour-text" className="text-muted-foreground text-sm">
              {t(`${key}.text`)}
            </p>
          </div>
          <button
            type="button"
            onClick={finish}
            aria-label={t("skip")}
            className="text-muted-foreground hover:text-foreground -mt-1 -mr-1 grid size-8 place-items-center rounded-full"
          >
            <X className="size-4" />
          </button>
        </div>
        <div className="mt-3 flex items-center justify-between gap-3">
          <span
            className="flex gap-1"
            aria-label={t("progress", { step: step + 1, total: STEPS.length })}
          >
            {STEPS.map((s, index) => (
              <span
                key={s}
                className={`h-1.5 rounded-full transition-all duration-300 ${index === step ? "bg-primary w-5" : "bg-foreground/15 w-1.5"}`}
              />
            ))}
          </span>
          {last ? (
            <Button type="button" onClick={tryPulso}>
              {t("try")}
            </Button>
          ) : (
            <Button type="button" onClick={() => setStep(step + 1)}>
              {t("next")}
            </Button>
          )}
        </div>
      </div>
    </>
  );
}
