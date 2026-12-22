import type { LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { AnimatedNumber } from "@/components/ui/animated-number";

export function StatTile({
  label,
  value,
  icon: Icon,
  index = 0,
  className,
}: {
  label: string;
  value: string;
  icon: LucideIcon;
  /** Posición en la fila: las tarjetas entran escalonadas. */
  index?: number;
  className?: string;
}) {
  return (
    <Card
      className={`fm-stagger min-w-0 justify-between gap-3 rounded-3xl p-4 sm:p-5 ${className ?? ""}`}
      style={{ "--i": index } as React.CSSProperties}
    >
      <span className="flex flex-col gap-2 min-[380px]:flex-row min-[380px]:items-center">
        <span className="bg-primary/12 text-primary grid size-8 shrink-0 place-items-center rounded-xl">
          <Icon className="size-4" aria-hidden />
        </span>
        <span className="text-muted-foreground min-w-0 text-xs leading-tight font-bold break-words hyphens-auto">
          {label}
        </span>
      </span>
      <span className="text-2xl font-extrabold tracking-tight whitespace-nowrap sm:text-3xl">
        <AnimatedNumber text={value} />
      </span>
    </Card>
  );
}
