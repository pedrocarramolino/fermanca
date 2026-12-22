"use client";

import { useOptimistic, useTransition } from "react";
import { useTranslations } from "next-intl";
import { ChevronDown } from "lucide-react";
import { SOLO_STATUSES, type Solo, type SoloStatus } from "@/core/domain/probespiel";
import { setSoloStatus } from "@/features/probespiel/application/actions";
import { soloStatusStyle } from "@/features/probespiel/components/solo-status";
import { reloadIfStaleVersion } from "@/lib/app-version";

/** El estado como una ficha que se toca para cambiarlo. Es un <select> del
 * sistema: en el móvil abre la rueda o la lista nativa. */
export function SoloStatusSelect({ solo }: { solo: Pick<Solo, "id" | "title" | "status"> }) {
  const t = useTranslations("Probespiel");
  const [status, setStatus] = useOptimistic(solo.status);
  const [, startTransition] = useTransition();
  return (
    <span className="fm-solo-status relative inline-flex shrink-0" style={soloStatusStyle(status)}>
      <select
        aria-label={t("statusOf", { name: solo.title })}
        value={status}
        onChange={(event) => {
          const next = event.target.value as SoloStatus;
          startTransition(async () => {
            setStatus(next);
            try {
              await setSoloStatus(solo.id, next);
            } catch (error) {
              // El valor optimista vuelve solo al de antes.
              reloadIfStaleVersion(error);
            }
          });
        }}
        className="focus-visible:ring-ring/50 h-8 cursor-pointer appearance-none rounded-full bg-transparent pr-6 pl-3 text-xs font-bold outline-none focus-visible:ring-3 [&>option]:text-black"
      >
        {SOLO_STATUSES.map((value) => (
          <option key={value} value={value}>
            {t(`status.${value}`)}
          </option>
        ))}
      </select>
      <ChevronDown
        className="pointer-events-none absolute top-1/2 right-2 size-3 -translate-y-1/2"
        aria-hidden
      />
    </span>
  );
}
