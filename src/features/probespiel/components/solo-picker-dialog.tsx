"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Check } from "lucide-react";
import { Input } from "@/components/ui/input";
import { normalizeText, type Solo } from "@/core/domain/probespiel";
import { FormDialog } from "@/features/probespiel/components/form-dialog";
import { soloStatusStyle } from "@/features/probespiel/components/solo-status";
import { cn } from "@/lib/utils";

/** Elegir uno o varios solos: para un evento o para la sesión de hoy. */
export function SoloPickerDialog(props: {
  open: boolean;
  onClose: () => void;
  title: string;
  solos: Solo[];
  onPick: (solos: Solo[]) => Promise<void> | void;
}) {
  // Desmontado al cerrar: la próxima vez se abre sin nada elegido.
  return props.open ? <Picker {...props} /> : null;
}

function Picker({
  open,
  onClose,
  title,
  solos,
  onPick,
}: React.ComponentProps<typeof SoloPickerDialog>) {
  const t = useTranslations("Probespiel");
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const words = normalizeText(query).split(/\s+/).filter(Boolean);
  const visible = solos.filter((solo) => {
    const text = normalizeText([solo.title, solo.composer, solo.section].filter(Boolean).join(" "));
    return words.every((word) => text.includes(word));
  });

  return (
    <FormDialog
      open={open}
      onClose={onClose}
      title={title}
      submitLabel={t("picker.add", { count: picked.length })}
      submitDisabled={picked.length === 0}
      onSubmit={async () => {
        // En el orden en que se tocaron.
        await onPick(picked.flatMap((id) => solos.find((solo) => solo.id === id) ?? []));
      }}
      pinned={
        solos.length > 6 ? (
          <Input
            type="search"
            aria-label={t("search")}
            placeholder={t("search")}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="h-11 px-3"
          />
        ) : null
      }
    >
      {visible.length === 0 ? (
        <p className="text-muted-foreground py-6 text-center text-sm">{t("picker.empty")}</p>
      ) : (
        <ul className="-mx-1 flex flex-col gap-1 px-1">
          {visible.map((solo) => {
            const active = picked.includes(solo.id);
            return (
              <li key={solo.id}>
                <button
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    setPicked((current) =>
                      active ? current.filter((id) => id !== solo.id) : [...current, solo.id],
                    )
                  }
                  className={cn(
                    "focus-visible:ring-ring/50 flex min-h-12 w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors focus-visible:ring-3 focus-visible:outline-none",
                    active ? "bg-primary/12" : "hover:bg-foreground/5",
                  )}
                >
                  <span
                    className="size-2.5 shrink-0 rounded-full bg-(--solo-status)"
                    style={soloStatusStyle(solo.status)}
                    aria-hidden
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold">{solo.title}</span>
                    <span className="text-muted-foreground block truncate text-xs">
                      {[solo.composer, t(`status.${solo.status}`)].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                  {active && <Check className="fm-pop-in text-primary size-5" aria-hidden />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </FormDialog>
  );
}
