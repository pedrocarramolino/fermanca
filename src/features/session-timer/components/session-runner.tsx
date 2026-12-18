"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Gauge } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
  useSessionRuntime,
  type PlaybackSettings,
  type RuntimeBlockInput,
} from "@/features/session-timer/hooks/use-session-runtime";
import { unlockAudio } from "@/features/session-timer/application/sounds";
import { getFreshBlocks } from "@/features/session-timer/application/actions";
import { TimerDisplay } from "@/features/session-timer/components/timer-display";
import { PhaseCompleteCard } from "@/features/session-timer/components/phase-complete-card";
import { QuickNoteField } from "@/features/session-timer/components/quick-note-field";
import { MetronomePanel } from "@/features/session-timer/components/metronome-panel";
import { SessionSummary } from "@/features/session-timer/components/session-summary";
import { SessionErrorToast } from "@/features/session-timer/components/session-error-toast";

export function SessionRunner({
  sessionId,
  blocks,
  playbackSettings,
  peerUsername,
  renderedAt,
}: {
  sessionId: string;
  blocks: RuntimeBlockInput[];
  playbackSettings: PlaybackSettings;
  /** Sesión cooperativa — nombre de con quién se practica, solo para el
   * pequeño subtítulo bajo el cronómetro. */
  peerUsername?: string | null;
  /** Ver useSessionRuntime. */
  renderedAt?: number;
}) {
  const t = useTranslations("SessionRunner");
  const [freshBlocks, setFreshBlocks] = useState<RuntimeBlockInput[] | null>(null);
  const [metronomeOpen, setMetronomeOpen] = useState(false);

  const runtime = useSessionRuntime({ sessionId, blocks, playbackSettings, renderedAt });
  const noteableBlock = runtime.lastCompletedBlock;
  const finished = runtime.status === "finished";

  useEffect(() => {
    // Intento silencioso al cargar — no es un gesto real, así que en
    // Safari/iOS normalmente no basta por sí solo. El desbloqueo que de
    // verdad funciona va enganchado a Pausar/Reanudar y Terminar fase
    // ahora más abajo: cualquier botón que ya se pulse durante la sesión
    // sirve, sin necesitar uno aparte solo para esto.
    void unlockAudio();
  }, []);

  useEffect(() => {
    // Las notas guardadas durante la sesión (QuickNoteField) nunca tocan el
    // estado local `blocks`: al terminar, releemos de la BD para que el
    // resumen las muestre sin esperar a una recarga de página.
    if (finished) {
      void getFreshBlocks(sessionId).then((result) =>
        setFreshBlocks(result.map((block) => ({ ...block, status: "completed", startedAt: null }))),
      );
    }
  }, [finished, sessionId]);

  if (finished) {
    // El runtime ya conoce la duración real de cada bloque cerrado (se
    // calculó localmente al confirmar cada fase) — se superpone sobre
    // freshBlocks/blocks para no depender de que ese refetch haya llegado
    // ya, ni de lo que traiga la prop `blocks` original (nunca se actualiza
    // sola al confirmar una fase).
    const summaryBlocks = (freshBlocks ?? blocks).map((block) =>
      runtime.completedDurations[block.id] != null
        ? { ...block, actualDurationSeconds: runtime.completedDurations[block.id]! }
        : block,
    );
    return (
      <SessionSummary sessionId={sessionId} blocks={summaryBlocks} finishing={runtime.finishing} />
    );
  }

  if (!runtime.activeBlock) {
    return null;
  }

  return (
    // Rediseño "Cristal": la sesión en marcha va siempre sobre un fondo verde
    // intenso de la marca, de día y de noche, y por eso todo lo que hay
    // dentro usa los colores del tema oscuro (clase `dark` en el <main>):
    // la tarjeta de fin de fase, la nota rápida o el metrónomo se leen
    // bien sobre ese fondo sin tocarlos uno a uno.
    <main className="dark text-foreground mx-auto flex min-h-svh [--muted-foreground:rgb(255_255_255/0.8)] max-w-md flex-col items-center justify-center gap-8 p-8 lg:max-w-lg xl:max-w-xl">
      <div
        aria-hidden
        className="fm-static pointer-events-none fixed inset-0 z-[-1] bg-[radial-gradient(120%_80%_at_50%_0%,oklch(0.72_0.12_180)_0%,oklch(0.47_0.09_183)_45%,oklch(0.27_0.05_185)_100%)]"
      />
      {/* Fija arriba a la izquierda, no dentro del bloque centrado: así
          siempre está en el mismo sitio sin importar cuánto contenido haya
          encima. Siempre visible, tanto con la fase corriendo como en la
          pantalla de fin de fase — navegar atrás no toca el cronómetro (vive
          en la BD por timestamps, no en este componente), así que el tiempo
          sigue corriendo igual aunque salgas de esta pantalla. */}
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label={t("backHome")}
        render={<Link href="/" />}
        nativeButton={false}
        className="fixed left-4 z-10 text-white hover:bg-white/10 hover:text-white"
        style={{ top: "calc(env(safe-area-inset-top, 0px) + 1rem)" }}
      >
        <ArrowLeft className="size-4" />
      </Button>

      {runtime.errorMessage && (
        <SessionErrorToast message={runtime.errorMessage} onDismiss={runtime.dismissError} />
      )}

      {peerUsername && (
        <p className="-mb-4 text-sm text-white/80">
          {t("practicingWith", { name: peerUsername })}
        </p>
      )}
      {runtime.status === "awaiting-confirmation" ? (
        <PhaseCompleteCard
          completedBlock={runtime.activeBlock}
          nextBlock={runtime.nextBlock}
          remainingBlocks={runtime.remainingBlocks}
          onConfirm={runtime.confirmNextPhase}
          onAddTime={runtime.addExtraTime}
          onAddPhase={runtime.addBlock}
          onReorderPhases={runtime.reorderBlocks}
          onRemovePhase={runtime.removeBlock}
        />
      ) : (
        <div className="flex w-full flex-col items-center gap-6">
          <TimerDisplay
            blockName={runtime.activeBlock.name}
            color={runtime.activeBlock.color}
            remainingSeconds={runtime.remainingSeconds}
            totalSeconds={runtime.activeBlock.plannedDurationSeconds}
            nextBlockName={runtime.nextBlock?.name ?? null}
            isPaused={runtime.isPaused}
          />
          <div className="flex w-full gap-2">
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="h-13 flex-1 rounded-2xl border-white/35 bg-white/14 text-base text-white hover:bg-white/20"
              onClick={() => {
                void unlockAudio();
                (runtime.isPaused ? runtime.resumeTimer : runtime.pauseTimer)();
              }}
            >
              {runtime.isPaused ? t("resume") : t("pause")}
            </Button>
            <Button
              type="button"
              size="lg"
              className="h-13 flex-1 rounded-2xl bg-white text-base text-[oklch(0.42_0.09_183)] shadow-none hover:bg-white/90"
              onClick={() => {
                void unlockAudio();
                runtime.finishPhaseNow();
              }}
            >
              {t("finishPhaseNow")}
            </Button>
          </div>
          {metronomeOpen ? (
            <MetronomePanel volumePercent={playbackSettings.volume} />
          ) : (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-white/85 hover:bg-white/10 hover:text-white"
              onClick={() => setMetronomeOpen(true)}
            >
              <Gauge className="size-4" />
              {t("metronome")}
            </Button>
          )}
        </div>
      )}

      {noteableBlock && (
        <QuickNoteField
          key={noteableBlock.id}
          blockId={noteableBlock.id}
          blockName={noteableBlock.name}
        />
      )}
    </main>
  );
}
