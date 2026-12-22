import type { SoloStatus } from "@/core/domain/probespiel";

/** Color de cada estado de preparación. El texto lo mezcla con el del tema
 * (ver .fm-solo-status en globals.css) para que se lea de día y de noche. */
export const SOLO_STATUS_COLOR: Record<SoloStatus, string> = {
  pending: "oklch(0.62 0.02 190)",
  studying: "oklch(0.7 0.14 60)",
  progressing: "oklch(0.62 0.12 240)",
  ready: "oklch(0.6 0.11 180)",
  review: "oklch(0.6 0.15 350)",
};

export function soloStatusStyle(status: SoloStatus): React.CSSProperties {
  return { "--solo-status": SOLO_STATUS_COLOR[status] } as React.CSSProperties;
}
