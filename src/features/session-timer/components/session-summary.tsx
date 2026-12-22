"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Burst } from "@/components/ui/burst";
import { ArrowLeft, Camera, Check, Repeat, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatDurationShort } from "@/core/domain/duration";
import { cn } from "@/lib/utils";
import { useCountUp } from "@/hooks/use-count-up";
import {
  SESSION_GLASS_PANEL,
  SESSION_GLASS_PILL,
  SESSION_PRIMARY_PILL,
} from "@/features/session-timer/components/session-glass";
import { hasPracticedTime } from "@/core/domain/session";
import { finishSession, listGhostCategoryIds } from "@/features/session-timer/application/actions";
import { startSession } from "@/features/session-builder/application/actions";
import { deleteSession } from "@/features/history/application/actions";
import { ShareSessionButton } from "@/features/session-timer/components/share-session-button";
import { ShareToFeedButton } from "@/features/session-timer/components/share-to-feed-button";
import { PushAskCard } from "@/features/session-timer/components/push-ask-card";
import { CreateStoryOverlay } from "@/features/session-timer/components/create-story-overlay";
import type { RuntimeBlockInput } from "@/features/session-timer/hooks/use-session-runtime";

export function SessionSummary({
  sessionId,
  blocks,
  initialFinalNote = "",
  finishing = false,
}: {
  sessionId: string;
  blocks: RuntimeBlockInput[];
  initialFinalNote?: string;
  finishing?: boolean;
}) {
  const t = useTranslations("SessionSummaryScreen");
  const tStory = useTranslations("StoryCreator");
  const router = useRouter();
  const [note, setNote] = useState(initialFinalNote);
  const [saved, setSaved] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [storyOpen, setStoryOpen] = useState(false);
  const [ghostCategoryIds, setGhostCategoryIds] = useState<string[]>([]);
  const [isRepeating, startRepeating] = useTransition();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [isDeleting, startDeleting] = useTransition();

  useEffect(() => {
    void listGhostCategoryIds()
      .then(setGhostCategoryIds)
      .catch(() => {
        // Solo afecta a qué se oculta — si falla, el resumen muestra todo.
      });
  }, []);

  // Los bloques de categorías "fantasma" y las fases terminadas a los 0s no
  // cuentan aquí: ni en la lista, ni en el tiempo total, ni en lo que se
  // manda a compartir/Story.
  const visibleBlocks = blocks
    .filter((block) => !ghostCategoryIds.includes(block.categoryId))
    .filter(hasPracticedTime);
  const totalSeconds = visibleBlocks.reduce(
    (total, block) => total + block.actualDurationSeconds,
    0,
  );
  // El total sube contando al entrar (en segundos, para que se vea correr),
  // y vuelve a contar si cambia al llegar la lista de categorías fantasma.
  const shownSeconds = useCountUp(totalSeconds, true, 250);
  const shareBlocks = visibleBlocks.map((block) => ({
    id: block.id,
    name: block.name,
    color: block.color,
    actualDurationSeconds: block.actualDurationSeconds,
  }));

  function handleSaveNote() {
    startTransition(async () => {
      await finishSession(sessionId, note || null);
      setSaved(true);
    });
  }

  function handleRepeat() {
    startRepeating(async () => {
      // El plan original (con la duración PLANEADA de cada bloque, no la
      // que se practicó de verdad) — todos los bloques, no solo
      // visibleBlocks: una fase saltada o de categoría fantasma seguía
      // siendo parte del plan que se quiere repetir otro día.
      const draftBlocks = blocks.map((block, position) => ({
        categoryId: block.categoryId,
        name: block.name,
        durationSeconds: block.plannedDurationSeconds,
        color: block.color,
        soloId: block.soloId,
        position,
      }));
      await startSession(null, draftBlocks);
    });
  }

  function handleConfirmDelete() {
    startDeleting(async () => {
      await deleteSession(sessionId);
      router.push("/");
    });
  }

  return (
    // Mismo fondo y mismo vidrio que la sesión en marcha (ver
    // session-runner.tsx): terminar es el último paso de la sesión, no una
    // pantalla aparte.
    <main className="dark text-foreground mx-auto flex min-h-svh max-w-md flex-col items-center justify-center gap-6 p-8 text-center text-white [--muted-foreground:rgb(255_255_255/0.75)] lg:max-w-lg xl:max-w-xl">
      <div
        aria-hidden
        className="fm-static pointer-events-none fixed inset-0 z-[-1] bg-[radial-gradient(120%_80%_at_50%_0%,oklch(0.72_0.12_180)_0%,oklch(0.47_0.09_183)_45%,oklch(0.27_0.05_185)_100%)]"
      />
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label={t("backHome")}
        render={<Link href="/" />}
        nativeButton={false}
        disabled={finishing}
        aria-busy={finishing}
        className="fixed left-4 z-10 text-white hover:bg-white/15 hover:text-white"
        style={{ top: "calc(env(safe-area-inset-top, 0px) + 1rem)" }}
      >
        <ArrowLeft className="size-4" />
      </Button>

      <div className="flex flex-col items-center gap-3">
        <span className="relative">
          <Burst colors={["#ffffff", ...new Set(visibleBlocks.map((block) => block.color))]} />
          <span className="fm-pop-in grid size-20 place-items-center rounded-full bg-white text-[oklch(0.42_0.09_183)] shadow-[0_18px_40px_-16px_rgba(0,0,0,0.6)]">
            <Check className="size-10" strokeWidth={3} aria-hidden />
          </span>
        </span>
        <h1 className="text-sm font-semibold tracking-[0.14em] text-white/80 uppercase">
          {t("title")}
        </h1>
        <p
          className="text-6xl font-extrabold tracking-tight tabular-nums"
          aria-label={formatDurationShort(totalSeconds)}
        >
          {formatDurationShort(shownSeconds)}
        </p>
        <p className="text-sm text-white/75">{t("phaseCount", { count: visibleBlocks.length })}</p>
      </div>

      {visibleBlocks.length > 0 && (
        <div className={cn(SESSION_GLASS_PANEL, "flex w-full flex-col gap-4 p-5 text-left")}>
          {/* Cuánto se llevó cada fase, de un vistazo, antes del detalle. */}
          <div className="flex h-2.5 w-full gap-1 overflow-hidden rounded-full" aria-hidden>
            {visibleBlocks.map((block) => (
              <span
                key={block.id}
                className="h-full rounded-full"
                style={{
                  backgroundColor: block.color,
                  flexGrow: Math.max(block.actualDurationSeconds, 1),
                }}
              />
            ))}
          </div>
          <ul className="flex flex-col gap-3">
            {visibleBlocks.map((block) => (
              <li key={block.id} className="flex flex-col gap-1">
                <div className="flex items-center gap-3 text-sm">
                  <span
                    className="size-3 shrink-0 rounded-full ring-2 ring-white/25"
                    style={{ backgroundColor: block.color }}
                    aria-hidden
                  />
                  <span className="flex-1 font-medium">{block.name}</span>
                  <span className="font-semibold text-white/75 tabular-nums">
                    {formatDurationShort(block.actualDurationSeconds)}
                  </span>
                </div>
                {block.note && (
                  <p className="pl-6 text-xs text-white/65 italic">&ldquo;{block.note}&rdquo;</p>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      <PushAskCard />

      {/* Los botones de compartir son componentes compartidos con otras
          pantallas; aquí se visten de vidrio desde fuera. */}
      <div className="flex flex-wrap justify-center gap-2 [&_[data-slot=button]]:rounded-full [&_[data-slot=button]]:border-0 [&_[data-slot=button]]:bg-white/12 [&_[data-slot=button]]:text-white [&_[data-slot=button]]:ring-1 [&_[data-slot=button]]:ring-white/25 [&_[data-slot=button]]:backdrop-blur-md [&_[data-slot=button]:hover]:bg-white/20">
        <ShareSessionButton
          sessionId={sessionId}
          totalSeconds={totalSeconds}
          blockCount={visibleBlocks.length}
          blocks={shareBlocks}
        />
        <Button type="button" variant="outline" size="sm" onClick={() => setStoryOpen(true)}>
          <Camera className="size-4" />
          {tStory("trigger")}
        </Button>
        <ShareToFeedButton sessionId={sessionId} blocks={shareBlocks} />
      </div>

      {storyOpen && (
        <CreateStoryOverlay
          sessionId={sessionId}
          totalSeconds={totalSeconds}
          blockCount={visibleBlocks.length}
          blocks={shareBlocks}
          onClose={() => setStoryOpen(false)}
        />
      )}

      <div className={cn(SESSION_GLASS_PANEL, "flex w-full flex-col gap-2 p-4 text-left")}>
        <Textarea
          value={note}
          onChange={(event) => {
            setNote(event.target.value);
            setSaved(false);
          }}
          placeholder={t("notePlaceholder")}
          rows={3}
          className="rounded-2xl border-white/20 bg-white/10 text-white placeholder:text-white/50"
        />
        <Button
          type="button"
          variant="outline"
          className={cn(SESSION_GLASS_PILL, "h-10")}
          onClick={handleSaveNote}
          disabled={isPending}
        >
          {saved ? t("noteSaved") : isPending ? t("savingNote") : t("saveNote")}
        </Button>
      </div>

      <div className="flex w-full flex-col gap-3">
        <Button
          className={cn(SESSION_PRIMARY_PILL, "w-full")}
          render={<Link href="/" />}
          nativeButton={false}
          disabled={finishing}
          aria-busy={finishing}
        >
          {finishing ? t("finishingSession") : t("backHome")}
        </Button>
        <Button
          type="button"
          variant="outline"
          className={cn(SESSION_GLASS_PILL, "h-12 w-full gap-2")}
          onClick={handleRepeat}
          disabled={isRepeating}
        >
          <Repeat className="size-4" />
          {isRepeating ? t("repeatingSession") : t("repeatSession")}
        </Button>
      </div>

      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="text-white/60 hover:bg-white/10 hover:text-[oklch(0.82_0.1_25)]"
        onClick={() => setDeleteOpen(true)}
      >
        <Trash2 className="size-4" />
        {t("deleteSession")}
      </Button>

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("deleteConfirmTitle")}</DialogTitle>
            <DialogDescription>{t("deleteConfirmDescription")}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="destructive"
              disabled={isDeleting}
              onClick={handleConfirmDelete}
            >
              {isDeleting ? t("deletingSession") : t("deleteConfirmCta")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
}
