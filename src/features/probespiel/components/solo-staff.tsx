"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { ListPlus, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { CalendarDay } from "@/core/domain/calendar-day";
import type { SoloId } from "@/core/domain/ids";
import { soloForToday, type Solo, type SoloStatus, type SoloStudy } from "@/core/domain/probespiel";
import { soloStatusStyle } from "@/features/probespiel/components/solo-status";
import { SoloStatusSelect } from "@/features/probespiel/components/solo-status-select";
import { useRelativeDay } from "@/features/probespiel/components/use-relative-day";
import { practiceHref } from "@/features/probespiel/lib/composers";
import { cn } from "@/lib/utils";

/** Un estado por línea del pentagrama, de arriba (preparado) abajo. */
const LINES: SoloStatus[] = ["ready", "progressing", "review", "studying", "pending"];
const LINE_GAP = 28;
/** Sitio para la cabeza y la plica por encima y por debajo de las líneas. */
const PADDING = 22;
const HEIGHT = LINE_GAP * (LINES.length - 1) + PADDING * 2;
const lineTop = (status: SoloStatus) => PADDING + LINES.indexOf(status) * LINE_GAP;

function Note({ status }: { status: SoloStatus }) {
  // Como en una partitura: de la línea central hacia abajo, plica arriba.
  const up = LINES.indexOf(status) >= 2;
  return (
    <svg viewBox="-20 -50 40 100" className="h-25 w-10 overflow-visible" aria-hidden>
      <line
        x1={up ? 10 : -10}
        x2={up ? 10 : -10}
        y1="0"
        y2={up ? -44 : 44}
        stroke="var(--solo-status)"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <ellipse rx="12" ry="9" transform="rotate(-20)" fill="var(--solo-status)" />
    </svg>
  );
}

/**
 * Los solos como notas en un pentagrama: cinco estados, cinco líneas, y
 * cuanto más arriba, más preparado. Al tocar una nota, debajo sale ese solo
 * para practicarlo o cambiarlo de línea; de entrada, el que toca hoy.
 */
export function SoloStaff({
  solos,
  bySolo,
  today,
  onAddSolo,
}: {
  solos: Solo[];
  bySolo: Map<SoloId, SoloStudy>;
  today: CalendarDay;
  onAddSolo: () => void;
}) {
  const t = useTranslations("Probespiel");
  const relative = useRelativeDay(today);
  const scroller = useRef<HTMLDivElement>(null);
  const [selectedId, setSelectedId] = useState<SoloId | null>(null);
  const suggested = soloForToday(solos, bySolo);
  const selected = solos.find((solo) => solo.id === selectedId) ?? suggested;
  const last = selected && bySolo.get(selected.id)?.last;
  const suggestedId = suggested?.id;

  // Con muchos solos el pentagrama se desliza: que se vea el que toca.
  useEffect(() => {
    const box = scroller.current;
    const note = box?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (box && note) {
      box.scrollLeft = note.offsetLeft - box.clientWidth / 2 + note.offsetWidth / 2;
    }
  }, [suggestedId]);

  return (
    <Card className="-mx-4 gap-0 rounded-[2rem] p-5 sm:mx-0">
      <div data-tour="probespiel-staff" className="-mx-2 flex flex-col gap-0.5 px-2">
        <h2 className="text-lg leading-tight font-extrabold tracking-tight">{t("staff.title")}</h2>
        <p className="text-muted-foreground text-sm">{t("staff.hint")}</p>
      </div>

      <div className="mt-2 flex" style={{ height: HEIGHT + (solos.length > 0 ? 20 : 0) }}>
        <div className="relative w-17 shrink-0" aria-hidden>
          {LINES.map((status) => (
            <span
              key={status}
              className="text-muted-foreground absolute left-0 -translate-y-1/2 text-[11px] leading-none font-semibold"
              style={{ top: lineTop(status) }}
            >
              {t(`status.${status}`)}
            </span>
          ))}
        </div>
        <div className="relative min-w-0 flex-1">
          {LINES.map((status, index) => (
            <span
              key={status}
              aria-hidden
              className="fm-grow-x bg-foreground/20 absolute inset-x-0 h-px"
              style={{ top: lineTop(status), animationDelay: `${index * 60}ms` }}
            />
          ))}
          {/* La doble barra final: el día de la prueba. */}
          <span
            aria-hidden
            className="border-foreground absolute right-0 w-2 border-r-4 border-l-[1.5px]"
            style={{ top: PADDING, height: LINE_GAP * (LINES.length - 1) + 1 }}
          />
          <div
            ref={scroller}
            className="absolute inset-y-0 right-3 left-0 flex [scrollbar-width:none] overflow-x-auto overflow-y-hidden"
          >
            {solos.length === 0 &&
              (["studying", "review", "progressing", "ready"] as const).map((status, index) => (
                <span
                  key={status}
                  aria-hidden
                  className="relative flex-1 opacity-25"
                  style={soloStatusStyle(status)}
                >
                  <span
                    className="fm-stagger absolute inset-x-0 flex justify-center"
                    style={{ top: lineTop(status) - 50, "--i": index + 2 } as React.CSSProperties}
                  >
                    <Note status={status} />
                  </span>
                </span>
              ))}
            {solos.map((solo, index) => {
              const active = solo.id === selected?.id;
              return (
                <button
                  key={solo.id}
                  type="button"
                  aria-pressed={active}
                  aria-label={`${solo.title}: ${t(`status.${solo.status}`)}`}
                  onClick={() => setSelectedId(solo.id)}
                  className="group relative h-full min-w-11.5 flex-1 focus-visible:outline-none"
                  style={soloStatusStyle(solo.status)}
                >
                  {/* La altura va con transición: al cambiar de estado la
                      nota sube o baja a su línea. */}
                  <span
                    className="absolute inset-x-0 flex justify-center transition-[top] duration-700 ease-[cubic-bezier(0.3,1.3,0.5,1)]"
                    style={{ top: lineTop(solo.status) - 50 }}
                  >
                    <span
                      className="fm-stagger relative"
                      style={{ "--i": Math.min(index, 8) + 2 } as React.CSSProperties}
                    >
                      <span
                        className={cn(
                          "group-focus-visible:ring-ring absolute top-1/2 left-1/2 size-10 -translate-1/2 rounded-full bg-[color-mix(in_oklab,var(--solo-status)_24%,transparent)] transition-transform duration-300 group-focus-visible:scale-100 group-focus-visible:ring-2",
                          active ? "scale-100" : "scale-0",
                        )}
                      />
                      <Note status={solo.status} />
                    </span>
                  </span>
                  <span
                    className={cn(
                      "absolute inset-x-0.5 bottom-0 truncate text-[11px] leading-5",
                      active ? "font-extrabold" : "text-muted-foreground font-semibold",
                    )}
                  >
                    {solo.title}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {selected ? (
        <div key={selected.id} className="fm-pop-soft border-foreground/8 mt-4 border-t pt-4">
          {selected.id === suggestedId && (
            <p className="text-primary mb-1 text-xs font-bold tracking-wider uppercase">
              {t("staff.today")}
            </p>
          )}
          <Link
            href={`/probespiel/solo/${selected.id}`}
            className="focus-visible:ring-ring/50 line-clamp-2 rounded-lg text-xl leading-tight font-extrabold break-words focus-visible:ring-3 focus-visible:outline-none"
          >
            {selected.title}
          </Link>
          <p className="text-muted-foreground mt-0.5 line-clamp-2 text-sm">
            {[selected.composer, last ? relative.ofInstant(last) : t("neverStudied")]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <div className="mt-3 flex items-center gap-3">
            <Button
              className="h-11 min-w-0 flex-1 rounded-full font-bold"
              render={<Link href={practiceHref([selected])} />}
              nativeButton={false}
            >
              <Play className="size-4" aria-hidden />
              {t("practice")}
            </Button>
            <SoloStatusSelect solo={selected} />
          </div>
        </div>
      ) : (
        <div className="mt-4 flex flex-col items-center gap-4 text-center">
          <p className="text-muted-foreground max-w-xs text-sm text-balance">{t("noSolos")}</p>
          <Button type="button" className="h-11 rounded-full px-6 font-bold" onClick={onAddSolo}>
            <ListPlus className="size-4" aria-hidden />
            {t("newSolo")}
          </Button>
        </div>
      )}
    </Card>
  );
}
