import { useTranslations } from "next-intl";
import type { EventProgress } from "@/core/domain/probespiel";

export function EventProgressBar({ progress }: { progress: EventProgress }) {
  const t = useTranslations("Probespiel");
  return (
    <div>
      <div className="bg-foreground/10 h-2.5 overflow-hidden rounded-full" aria-hidden>
        <div
          className="fm-grow-x bg-primary h-full rounded-full transition-[width] duration-500"
          style={{ width: `${progress.percent}%` }}
        />
      </div>
      <p className="text-muted-foreground mt-1.5 flex justify-between gap-2 text-xs font-semibold tabular-nums">
        <span>{t("readyOf", { ready: progress.ready, total: progress.total })}</span>
        <span>{progress.percent} %</span>
      </p>
    </div>
  );
}
