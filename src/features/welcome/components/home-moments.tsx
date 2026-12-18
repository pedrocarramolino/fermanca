"use client";

import { useState } from "react";
import { CristalWelcome } from "@/features/welcome/components/cristal-welcome";
import { MonthlyRecapDialog } from "@/features/monthly-recap/components/monthly-recap-dialog";
import { PulsoTour } from "@/features/pulso/components/pulso-tour";

type Stage = "welcome" | "recap" | "tour" | "done";

/**
 * Los "momentos" de Inicio, de uno en uno y como mucho uno por visita: la
 * bienvenida al rediseño, el resumen del mes y el tutorial de Pulso, por
 * ese orden. Si uno no toca, pasa al siguiente; si uno se enseña, los
 * demás esperan a la próxima vez que se abra Inicio.
 */
export function HomeMoments() {
  const [stage, setStage] = useState<Stage>("welcome");
  const next = (following: Stage) => (shown: boolean) => setStage(shown ? "done" : following);

  return (
    <>
      {stage === "welcome" && <CristalWelcome onResolved={next("recap")} />}
      {stage === "recap" && <MonthlyRecapDialog onResolved={next("tour")} />}
      {stage === "tour" && <PulsoTour />}
    </>
  );
}
