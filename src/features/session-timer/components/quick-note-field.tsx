"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { saveBlockNote } from "@/features/session-timer/application/actions";
import { cn } from "@/lib/utils";
import {
  SESSION_GLASS_PANEL,
  SESSION_GLASS_PILL,
} from "@/features/session-timer/components/session-glass";

/** Se remonta con una `key={blockId}` distinta por bloque (ver session-runner),
 * así el estado se reinicia solo al cambiar de bloque sin necesitar un efecto. */
export function QuickNoteField({ blockId, blockName }: { blockId: string; blockName: string }) {
  const t = useTranslations("QuickNote");
  const [note, setNote] = useState("");
  const [saved, setSaved] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleSave() {
    startTransition(async () => {
      await saveBlockNote(blockId, note);
      setSaved(true);
    });
  }

  return (
    <div className={cn(SESSION_GLASS_PANEL, "flex w-full flex-col gap-2 p-4")}>
      <p className="text-muted-foreground text-xs">{t("label", { name: blockName })}</p>
      <Textarea
        value={note}
        onChange={(event) => {
          setNote(event.target.value);
          setSaved(false);
        }}
        placeholder={t("placeholder")}
        rows={2}
        className="rounded-2xl border-white/20 bg-white/10 text-white placeholder:text-white/50"
      />
      <Button
        type="button"
        size="sm"
        variant="outline"
        className={cn(SESSION_GLASS_PILL, "h-9")}
        onClick={handleSave}
        disabled={isPending || !note.trim()}
      >
        {saved ? t("saved") : isPending ? t("saving") : t("save")}
      </Button>
    </div>
  );
}
