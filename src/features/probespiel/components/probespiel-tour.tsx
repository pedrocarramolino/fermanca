"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { CalendarPlus, ListPlus, Music, NotebookPen, Shuffle } from "lucide-react";
import { markTourSeen, SpotlightTour } from "@/components/spotlight-tour";

const INTRO_KEY = "fermanca:probespiel-intro:v1";
const ROOM_KEY = "fermanca:probespiel-tour:v1";

const ROOM_STEPS = [
  { key: "event", icon: CalendarPlus },
  { key: "solo", icon: ListPlus },
  { key: "study", icon: NotebookPen },
  { key: "mock", icon: Shuffle },
] as const;

/** En Inicio: señala la pestaña nueva del dock y lleva a ella. */
export function ProbespielIntro() {
  const t = useTranslations("ProbespielTour");
  const router = useRouter();

  return (
    <SpotlightTour
      seenKey={INTRO_KEY}
      steps={[
        {
          key: "intro",
          target: 'nav a[href="/probespiel"]',
          icon: Music,
          title: t("intro.title"),
          text: t("intro.text"),
        },
      ]}
      actionLabel={t("enter")}
      onAction={() => router.push("/probespiel")}
    />
  );
}

/** Dentro de Probespiel Room: qué hace cada cosa. El último paso abre el
 * diálogo para crear el primer evento. */
export function ProbespielRoomTour({
  hasEvents,
  onCreateEvent,
}: {
  hasEvents: boolean;
  onCreateEvent: () => void;
}) {
  const t = useTranslations("ProbespielTour");
  // Quien ya ha entrado no necesita que Inicio le presente la pestaña.
  useEffect(() => markTourSeen(INTRO_KEY), []);

  return (
    <SpotlightTour
      seenKey={ROOM_KEY}
      steps={ROOM_STEPS.map(({ key, icon }) => ({
        key,
        icon,
        target: `[data-tour="probespiel-${key}"]`,
        title: t(`${key}.title`),
        text: t(`${key}.text`),
      }))}
      actionLabel={hasEvents ? t("done") : t("create")}
      onAction={() => {
        if (!hasEvents) onCreateEvent();
      }}
    />
  );
}
