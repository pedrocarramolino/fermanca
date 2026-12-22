import type { LucideIcon } from "lucide-react";

/** Pantalla o apartado sin nada todavía: icono, una frase y, si hay algo
 * que hacer al respecto, el botón para hacerlo. */
export function EmptyState({
  icon: Icon,
  text,
  action,
}: {
  icon: LucideIcon;
  text: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="border-foreground/12 bg-card/40 flex flex-col items-center gap-4 rounded-3xl border border-dashed px-6 py-10 text-center">
      <span className="fm-pop-in bg-primary/12 text-primary grid size-14 place-items-center rounded-2xl">
        <Icon className="fm-float size-7" aria-hidden />
      </span>
      <p className="text-muted-foreground max-w-sm text-sm text-balance">{text}</p>
      {action}
    </div>
  );
}
