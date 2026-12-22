"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { SOLO_STATUSES, type SoloStatus } from "@/core/domain/probespiel";
import { getSoloStatus, setSoloStatus } from "@/features/probespiel/application/actions";
import { reloadIfStaleVersion } from "@/lib/app-version";
import { cn } from "@/lib/utils";

/** Al acabar la fase de un solo: cómo se queda. Un toque y listo; no tocar
 * nada lo deja como estaba. */
export function PhaseStatusPicker({ soloId }: { soloId: string }) {
  const t = useTranslations("Probespiel");
  const [status, setStatus] = useState<SoloStatus | null>(null);

  useEffect(() => {
    let cancelled = false;
    getSoloStatus(soloId)
      .then((current) => !cancelled && setStatus((chosen) => chosen ?? current))
      .catch(() => {
        // Sin conexión: se ven las opciones sin ninguna marcada.
      });
    return () => {
      cancelled = true;
    };
  }, [soloId]);

  function choose(next: SoloStatus) {
    const previous = status;
    setStatus(next);
    setSoloStatus(soloId, next, { quiet: true }).catch((error: unknown) => {
      if (!reloadIfStaleVersion(error)) setStatus(previous);
    });
  }

  return (
    <div
      role="group"
      aria-label={t("howIsIt")}
      className="flex w-full flex-col items-center gap-2.5"
    >
      <p className="text-sm font-bold">{t("howIsIt")}</p>
      <div className="flex flex-wrap justify-center gap-1.5">
        {SOLO_STATUSES.map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={status === value}
            onClick={() => choose(value)}
            className={cn(
              "h-9 rounded-full px-3 text-xs font-bold transition-[transform,background-color] focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:outline-none active:scale-95",
              status === value
                ? "bg-white text-[oklch(0.3_0.06_183)]"
                : "bg-white/12 text-white hover:bg-white/20",
            )}
          >
            {t(`status.${value}`)}
          </button>
        ))}
      </div>
    </div>
  );
}
