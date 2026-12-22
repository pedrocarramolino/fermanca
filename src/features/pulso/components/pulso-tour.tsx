"use client";

import { useTranslations } from "next-intl";
import { Sparkles } from "lucide-react";
import { SpotlightTour } from "@/components/spotlight-tour";

/** Se guarda al terminar o saltar el tutorial: sale una sola vez. */
export const PULSO_TOUR_KEY = "fermanca:pulso-tour:v1";
const STEPS = ["meet", "tell", "plan"] as const;

/** Presenta el botón flotante de Pulso en tres pasos; el último lo abre. */
export function PulsoTour() {
  const t = useTranslations("PulsoTour");
  const tPulso = useTranslations("Pulso");
  const target = `button[aria-label="${tPulso("trigger")}"]`;

  return (
    <SpotlightTour
      seenKey={PULSO_TOUR_KEY}
      steps={STEPS.map((key) => ({
        key,
        target,
        icon: Sparkles,
        title: t(`${key}.title`),
        text: t(`${key}.text`),
      }))}
      actionLabel={t("try")}
      onAction={() => document.querySelector<HTMLElement>(target)?.click()}
    />
  );
}
