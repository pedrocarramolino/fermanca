"use client";

import { useEffect, useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Check, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { categoryDisplayName, type Category } from "@/core/domain/category";
import { startSession } from "@/features/session-builder/application/actions";
import { splitPlan, type PlanCategory } from "@/features/first-session/lib/split-plan";

const SEEN_KEY = "fermanca:first-session:v1";
const DURATIONS = [10, 20, 30, 45] as const;
const DEFAULT_MINUTES = 20;

function markSeen() {
  try {
    localStorage.setItem(SEEN_KEY, "1");
  } catch {
    // Sin almacenamiento: como mucho se vería otra vez.
  }
}

/**
 * La primera sesión, guiada: casi seis de cada diez cuentas se registraban
 * y nunca llegaban a practicar, porque Inicio les recibía con un
 * constructor de sesiones vacío. Aquí, en dos pasos (qué quieres trabajar y
 * cuánto tiempo tienes), se les deja una sesión montada y a un toque de
 * empezar. Solo para quien no tiene ninguna sesión; si prefiere montarla a
 * mano, no se vuelve a enseñar en este dispositivo.
 */
export function FirstSessionDialog({
  categories,
  onResolved,
}: {
  categories: Category[];
  onResolved: (shown: boolean) => void;
}) {
  const t = useTranslations("FirstSession");
  const tCategories = useTranslations("Categories");
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<"what" | "time">("what");
  const [selected, setSelected] = useState<string[]>([]);
  const [minutes, setMinutes] = useState<number>(DEFAULT_MINUTES);
  const [isStarting, startStarting] = useTransition();

  const options: PlanCategory[] = categories
    .filter((category) => category.kind === "system" || !category.isGhost)
    .map((category) => ({
      id: category.id,
      name: categoryDisplayName(category, tCategories),
      color: category.color,
    }));

  useEffect(() => {
    let seen = true;
    try {
      seen = localStorage.getItem(SEEN_KEY) === "1";
    } catch {
      seen = true;
    }
    if (seen || options.length === 0) {
      onResolved(false);
      return;
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOpen(true);
    // Solo al montar: onResolved puede cambiar de identidad sin que importe.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // En el orden de la lista (el calentamiento delante), no en el que se tocaron.
  const chosen = options.filter((option) => selected.includes(option.id));
  const plan = splitPlan(chosen, minutes);

  function close() {
    markSeen();
    setOpen(false);
    onResolved(true);
  }

  function toggle(id: string) {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function start() {
    markSeen();
    startStarting(async () => {
      await startSession(
        null,
        plan.map((block, position) => ({
          categoryId: block.id,
          name: block.name,
          color: block.color,
          durationSeconds: block.minutes * 60,
          position,
        })),
      );
    });
  }

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? setOpen(true) : close())}>
      <DialogContent className="gap-5 p-6 sm:max-w-md">
        <div className="flex flex-col items-center gap-2 text-center">
          <span className="fm-pop-in bg-primary/10 text-primary rounded-full px-3 py-1 text-xs font-bold tracking-wide uppercase">
            {t("eyebrow", { step: step === "what" ? 1 : 2 })}
          </span>
          <DialogTitle className="text-2xl leading-tight font-extrabold tracking-tight text-balance">
            {step === "what" ? t("whatTitle") : t("timeTitle")}
          </DialogTitle>
          <DialogDescription className="text-balance">
            {step === "what" ? t("whatText") : t("timeText")}
          </DialogDescription>
        </div>

        {step === "what" ? (
          <div key="what" className="flex flex-wrap justify-center gap-2">
            {options.map((option, index) => {
              const active = selected.includes(option.id);
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggle(option.id)}
                  className={cn(
                    "fm-pop-in focus-visible:ring-ring/50 inline-flex h-11 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors outline-none focus-visible:ring-[3px]",
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-background hover:bg-foreground/5",
                  )}
                  style={{ animationDelay: `${index * 60}ms` }}
                >
                  {active ? (
                    <Check className="size-4" strokeWidth={3} aria-hidden />
                  ) : (
                    <span
                      className="size-2.5 rounded-full"
                      style={{ backgroundColor: option.color }}
                      aria-hidden
                    />
                  )}
                  {option.name}
                </button>
              );
            })}
          </div>
        ) : (
          <div key="time" className="flex flex-col gap-4">
            <div role="radiogroup" aria-label={t("timeTitle")} className="grid grid-cols-4 gap-2">
              {DURATIONS.map((value) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={minutes === value}
                  onClick={() => setMinutes(value)}
                  className={cn(
                    "focus-visible:ring-ring/50 flex h-14 flex-col items-center justify-center rounded-2xl border text-lg font-extrabold tabular-nums transition-colors outline-none focus-visible:ring-[3px]",
                    minutes === value
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border hover:bg-foreground/5",
                  )}
                >
                  {value}
                  <span className="text-[11px] font-semibold opacity-80">min</span>
                </button>
              ))}
            </div>
            <ul
              className="bg-foreground/5 flex flex-col gap-2 rounded-2xl p-3"
              aria-label={t("planLabel")}
            >
              {plan.map((block) => (
                <li key={block.id} className="flex items-center gap-3 text-sm">
                  <span
                    className="size-3 shrink-0 rounded-full"
                    style={{ backgroundColor: block.color }}
                    aria-hidden
                  />
                  <span className="flex-1 font-medium">{block.name}</span>
                  <span className="text-muted-foreground font-mono tabular-nums">
                    {block.minutes} min
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex flex-col gap-2">
          {step === "what" ? (
            <Button
              type="button"
              size="lg"
              className="h-12 w-full text-base"
              disabled={selected.length === 0}
              onClick={() => setStep("time")}
            >
              {t("next")}
            </Button>
          ) : (
            <Button
              type="button"
              size="lg"
              className="h-12 w-full gap-2 text-base"
              disabled={isStarting || plan.length === 0}
              onClick={start}
            >
              {isStarting ? (
                t("starting")
              ) : (
                <>
                  <Play className="size-4 fill-current" aria-hidden />
                  {t("start", { minutes })}
                </>
              )}
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            className="w-full"
            disabled={isStarting}
            onClick={step === "what" ? close : () => setStep("what")}
          >
            {step === "what" ? t("myself") : t("back")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
