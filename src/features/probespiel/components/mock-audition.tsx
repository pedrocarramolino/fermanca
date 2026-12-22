"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { ArrowLeft, Check, RotateCcw, Shuffle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDurationClock } from "@/core/domain/duration";
import { shuffle, type Solo } from "@/core/domain/probespiel";
import type { SoundChoice } from "@/core/domain/user-settings";
import { saveMockAudition } from "@/features/probespiel/application/actions";
import {
  playNotificationSound,
  unlockAudio,
  vibrate,
} from "@/features/session-timer/application/sounds";
import {
  SESSION_GLASS_PANEL,
  SESSION_GLASS_PILL,
  SESSION_PRIMARY_PILL,
} from "@/features/session-timer/components/session-glass";
import { reloadIfStaleVersion } from "@/lib/app-version";
import { cn } from "@/lib/utils";

const PAUSES = [15, 30, 60] as const;

type Stage = "intro" | "prepare" | "play" | "review" | "done";

/** Que la pantalla no se apague con el instrumento en las manos. */
function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let cancelled = false;
    async function acquire() {
      if (document.visibilityState !== "visible") return;
      try {
        const next = await navigator.wakeLock.request("screen");
        if (cancelled) void next.release();
        else lock = next;
      } catch {
        // Batería baja o sin permiso: el simulacro sigue igual.
      }
    }
    void acquire();
    // El sistema lo suelta al salir de la app; hay que volver a pedirlo.
    document.addEventListener("visibilitychange", acquire);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", acquire);
      void lock?.release();
    };
  }, [active]);
}

/**
 * Simulacro de prueba: los solos del evento en orden aleatorio, de uno en
 * uno, con unos segundos para prepararse y sin repetir. La valoración va al
 * final, para no romper la concentración entre uno y otro.
 */
export function MockAudition({
  eventId,
  eventName,
  solos,
  sound,
  volumePercent,
  vibration,
}: {
  eventId: string;
  eventName: string;
  solos: Solo[];
  sound: SoundChoice;
  volumePercent: number;
  vibration: boolean;
}) {
  const t = useTranslations("Probespiel");
  const [stage, setStage] = useState<Stage>("intro");
  const [pause, setPause] = useState<number>(30);
  const [order, setOrder] = useState<Solo[]>([]);
  const [index, setIndex] = useState(0);
  const [startedAt, setStartedAt] = useState(0);
  const [now, setNow] = useState(0);
  const [played, setPlayed] = useState<number[]>([]);
  const [ratings, setRatings] = useState<Record<string, boolean>>({});
  const [failed, setFailed] = useState(false);
  const [isSaving, startSaving] = useTransition();
  const running = stage === "prepare" || stage === "play";
  const solo = order[index];
  const elapsed = Math.max(0, (now - startedAt) / 1000);
  const goodCount = order.filter((item) => ratings[item.id]).length;
  const allRated = order.every((item) => item.id in ratings);
  useWakeLock(running);

  function enter(next: Stage) {
    const at = Date.now();
    setStartedAt(at);
    setNow(at);
    setStage(next);
  }

  useEffect(() => {
    if (!running) return;
    // Siempre contra la hora de inicio: en segundo plano los intervalos se
    // frenan, y contando tics el tiempo se quedaría corto.
    const timer = setInterval(() => {
      const at = Date.now();
      setNow(at);
      if (stage === "prepare" && at - startedAt >= pause * 1000) {
        playNotificationSound(sound === "none" ? "none" : "bell", volumePercent);
        vibrate(vibration);
        setStartedAt(at);
        setStage("play");
      }
    }, 200);
    return () => clearInterval(timer);
  }, [running, stage, startedAt, pause, sound, volumePercent, vibration]);

  function start() {
    void unlockAudio();
    setOrder(shuffle(solos));
    setIndex(0);
    setPlayed([]);
    setRatings({});
    setFailed(false);
    enter("prepare");
  }

  function finishSolo() {
    setPlayed((current) => [...current, Math.round((Date.now() - startedAt) / 1000)]);
    if (index + 1 < order.length) {
      setIndex(index + 1);
      enter("prepare");
    } else {
      setStage("review");
    }
  }

  function save() {
    setFailed(false);
    startSaving(async () => {
      try {
        await saveMockAudition(
          order.map((item, i) => ({
            soloId: item.id,
            seconds: played[i] ?? 0,
            ok: ratings[item.id] === true,
          })),
        );
        setStage("done");
      } catch (error) {
        if (!reloadIfStaleVersion(error)) setFailed(true);
      }
    });
  }

  return (
    <main className="dark text-foreground mx-auto flex min-h-svh max-w-md flex-col items-center justify-center gap-6 px-6 py-20 text-center text-white [--muted-foreground:rgb(255_255_255/0.8)] lg:max-w-lg">
      <div
        aria-hidden
        className="fm-static pointer-events-none fixed inset-0 z-[-1] bg-[radial-gradient(120%_80%_at_50%_0%,oklch(0.72_0.12_180)_0%,oklch(0.47_0.09_183)_45%,oklch(0.27_0.05_185)_100%)]"
      />
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={t("mock.exit")}
        render={<Link href={`/probespiel/evento/${eventId}`} />}
        nativeButton={false}
        className="fixed left-4 z-10 text-white hover:bg-white/10 hover:text-white"
        style={{ top: "calc(env(safe-area-inset-top, 0px) + 1rem)" }}
      >
        <ArrowLeft className="size-4" />
      </Button>

      {stage === "intro" && (
        <div className={cn(SESSION_GLASS_PANEL, "flex w-full flex-col gap-6 p-6")}>
          <div className="flex flex-col items-center gap-2">
            <span className="fm-pop-in mb-1 grid size-14 place-items-center rounded-full bg-white/15 ring-1 ring-white/25">
              <Shuffle className="size-6" aria-hidden />
            </span>
            <h1 className="text-3xl font-extrabold tracking-tight">{t("mock.title")}</h1>
            <p className="text-sm text-white/80">{eventName}</p>
          </div>
          <p className="text-[15px] leading-relaxed text-balance">
            {t("mock.intro", { count: solos.length })}
          </p>
          <div className="flex flex-col gap-2">
            <p id="mock-pause" className="text-sm font-bold">
              {t("mock.pause")}
            </p>
            <div
              role="group"
              aria-labelledby="mock-pause"
              className="flex rounded-full bg-white/10 p-1 ring-1 ring-white/20"
            >
              {PAUSES.map((seconds) => (
                <button
                  key={seconds}
                  type="button"
                  aria-pressed={pause === seconds}
                  onClick={() => setPause(seconds)}
                  className={cn(
                    "h-10 flex-1 rounded-full text-sm font-bold transition-colors focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:outline-none",
                    pause === seconds
                      ? "bg-white text-[oklch(0.38_0.09_183)]"
                      : "hover:bg-white/15",
                  )}
                >
                  {seconds} s
                </button>
              ))}
            </div>
          </div>
          <Button size="lg" className={cn(SESSION_PRIMARY_PILL, "w-full")} onClick={start}>
            {t("mock.start")}
          </Button>
        </div>
      )}

      {running && solo && (
        <>
          <div className="flex gap-1.5" aria-hidden>
            {order.map((item, i) => (
              <span
                key={item.id}
                className={cn(
                  "h-1.5 rounded-full transition-all duration-300",
                  i === index ? "w-7 bg-white" : i < index ? "w-3 bg-white/70" : "w-3 bg-white/25",
                )}
              />
            ))}
          </div>
          <div
            key={`${solo.id}-${stage}`}
            className="fm-pop-soft flex w-full flex-col items-center gap-3"
          >
            <p
              className="text-xs font-semibold tracking-[0.14em] text-white/75 uppercase"
              role="status"
            >
              {stage === "prepare"
                ? t("mock.next", { index: index + 1, total: order.length })
                : t("mock.playing")}
            </p>
            <h1 className="line-clamp-4 text-4xl leading-tight font-extrabold tracking-tight text-balance break-words">
              {solo.title}
            </h1>
            <p className="text-white/80">
              {[solo.composer, solo.section].filter(Boolean).join(" · ")}
            </p>
            <p className="mt-4 text-7xl font-extrabold tracking-tight tabular-nums" role="timer">
              {stage === "prepare"
                ? Math.max(0, Math.ceil(pause - elapsed))
                : formatDurationClock(elapsed)}
            </p>
          </div>
          {stage === "prepare" ? (
            <Button
              size="lg"
              className={cn(SESSION_GLASS_PILL, "h-14 w-full text-base font-bold")}
              onClick={() => enter("play")}
            >
              {t("mock.startNow")}
            </Button>
          ) : (
            <Button size="lg" className={cn(SESSION_PRIMARY_PILL, "w-full")} onClick={finishSolo}>
              {index + 1 < order.length ? t("mock.finished") : t("mock.finishedLast")}
            </Button>
          )}
        </>
      )}

      {stage === "review" && (
        <div className={cn(SESSION_GLASS_PANEL, "fm-pop-soft flex w-full flex-col gap-5 p-5")}>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">{t("mock.reviewTitle")}</h1>
            <p className="mt-1 text-sm text-white/80">{t("mock.reviewHint")}</p>
          </div>
          <ul className="flex flex-col gap-4 text-left">
            {order.map((item, i) => (
              <li key={item.id} className="flex flex-col gap-2">
                <p className="flex items-baseline justify-between gap-3">
                  <span className="line-clamp-2 font-bold break-words">{item.title}</span>
                  <span className="shrink-0 text-xs text-white/75 tabular-nums">
                    {formatDurationClock(played[i] ?? 0)}
                  </span>
                </p>
                <div className="grid grid-cols-2 gap-2" role="group" aria-label={item.title}>
                  {[true, false].map((ok) => (
                    <button
                      key={String(ok)}
                      type="button"
                      aria-pressed={ratings[item.id] === ok}
                      onClick={() => setRatings((current) => ({ ...current, [item.id]: ok }))}
                      className={cn(
                        "flex h-11 items-center justify-center gap-1.5 rounded-full text-sm font-bold transition-[transform,background-color] focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:outline-none active:scale-95",
                        ratings[item.id] === ok
                          ? "bg-white text-[oklch(0.38_0.09_183)]"
                          : "bg-white/12 hover:bg-white/20",
                      )}
                    >
                      {ok ? (
                        <Check className="size-4" aria-hidden />
                      ) : (
                        <RotateCcw className="size-4" aria-hidden />
                      )}
                      {ok ? t("mock.good") : t("mock.toReview")}
                    </button>
                  ))}
                </div>
              </li>
            ))}
          </ul>
          {failed && (
            <p role="alert" className="text-sm font-semibold">
              {t("saveError")}
            </p>
          )}
          <Button
            size="lg"
            className={cn(SESSION_PRIMARY_PILL, "w-full")}
            disabled={!allRated || isSaving}
            onClick={save}
          >
            {isSaving ? t("saving") : t("save")}
          </Button>
        </div>
      )}

      {stage === "done" && (
        <div
          className={cn(SESSION_GLASS_PANEL, "fm-pop-soft flex w-full flex-col gap-5 p-6")}
          role="status"
        >
          <div>
            <p className="text-6xl font-extrabold tracking-tight tabular-nums">
              {goodCount}/{order.length}
            </p>
            <h1 className="mt-2 text-xl font-extrabold tracking-tight text-balance">
              {goodCount === order.length ? t("mock.allGood") : t("mock.someGood")}
            </h1>
            {goodCount < order.length && (
              <p className="mt-1 text-sm text-white/80">
                {t("mock.moved", { count: order.length - goodCount })}
              </p>
            )}
          </div>
          <div className="flex flex-col gap-2">
            <Button
              size="lg"
              className={cn(SESSION_PRIMARY_PILL, "w-full")}
              render={<Link href={`/probespiel/evento/${eventId}`} />}
              nativeButton={false}
            >
              {t("mock.back")}
            </Button>
            <Button className={cn(SESSION_GLASS_PILL, "h-12 w-full")} onClick={start}>
              {t("mock.again")}
            </Button>
          </div>
        </div>
      )}
    </main>
  );
}
