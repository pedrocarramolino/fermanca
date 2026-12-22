"use client";

import { useState } from "react";
import { CristalWelcome } from "@/features/welcome/components/cristal-welcome";
import { NewYearDialog } from "@/features/monthly-recap/components/new-year-dialog";
import { MonthlyRecapDialog } from "@/features/monthly-recap/components/monthly-recap-dialog";
import { hasSeenTour } from "@/components/spotlight-tour";
import { ProbespielIntro } from "@/features/probespiel/components/probespiel-tour";
import { PULSO_TOUR_KEY, PulsoTour } from "@/features/pulso/components/pulso-tour";
import { ComebackDialog } from "@/features/comeback/components/comeback-dialog";
import { FirstSessionDialog } from "@/features/first-session/components/first-session-dialog";
import type { Category } from "@/core/domain/category";

type Stage =
  "first-session" | "comeback" | "welcome" | "new-year" | "recap" | "pulso" | "probespiel" | "done";

/**
 * Los "momentos" de Inicio, de uno en uno y como mucho uno por visita: la
 * primera sesión guiada para quien aún no ha practicado nunca, el
 * "¡has vuelto!" para quien llevaba semanas sin practicar, la bienvenida al
 * rediseño, la felicitación de Año Nuevo, el resumen del mes
 * y los tutoriales de Pulso y de Probespiel Room, por ese orden. Si uno no toca, pasa al siguiente; si uno se enseña, los
 * demás esperan a la próxima vez que se abra Inicio.
 */
export function HomeMoments({
  isNewcomer,
  categories,
}: {
  /** No tiene ninguna sesión todavía (ni terminada ni a medias). */
  isNewcomer: boolean;
  categories: Category[];
}) {
  const [stage, setStage] = useState<Stage>(isNewcomer ? "first-session" : "comeback");
  const next = (following: Stage) => (shown: boolean) => setStage(shown ? "done" : following);

  return (
    <>
      {stage === "first-session" && (
        <FirstSessionDialog categories={categories} onResolved={next("welcome")} />
      )}
      {stage === "comeback" && <ComebackDialog onResolved={next("welcome")} />}
      {stage === "welcome" && <CristalWelcome onResolved={next("new-year")} />}
      {stage === "new-year" && <NewYearDialog onResolved={next("recap")} />}
      {stage === "recap" && (
        <MonthlyRecapDialog
          onResolved={(shown) => next(hasSeenTour(PULSO_TOUR_KEY) ? "probespiel" : "pulso")(shown)}
        />
      )}
      {stage === "pulso" && <PulsoTour />}
      {stage === "probespiel" && <ProbespielIntro />}
    </>
  );
}
