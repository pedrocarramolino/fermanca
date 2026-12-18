import { useId } from "react";
import { cn } from "@/lib/utils";

/**
 * El icono de Fermança dentro de la app, al estilo Cristal: una tesela de
 * vidrio teñida con el color de acento (sigue a --primary, así que cambia
 * con el acento de cada uno), con el anillo de progreso del temporizador y
 * la nota en blanco. El icono de la PWA (los PNG de /icons) es aparte.
 */
export function LogoMark({ className }: { className?: string }) {
  const id = useId();
  const shine = `${id}-shine`;
  const tint = `${id}-tint`;
  return (
    <svg
      viewBox="0 0 32 32"
      aria-hidden
      className={cn(
        "shadow-primary/40 size-7 shrink-0 rounded-[9px] shadow-[0_6px_14px_-6px]",
        className,
      )}
    >
      <defs>
        <linearGradient id={tint} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="color-mix(in oklch, var(--primary) 70%, white)" />
          <stop offset="100%" stopColor="color-mix(in oklch, var(--primary) 85%, black)" />
        </linearGradient>
        <linearGradient id={shine} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="white" stopOpacity="0.45" />
          <stop offset="55%" stopColor="white" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill={`url(#${tint})`} />
      <rect width="32" height="32" rx="9" fill={`url(#${shine})`} />
      <rect
        x="0.5"
        y="0.5"
        width="31"
        height="31"
        rx="8.5"
        fill="none"
        stroke="white"
        strokeOpacity="0.35"
      />
      {/* Anillo del temporizador: la pista y tres cuartos recorridos. */}
      <circle
        cx="16"
        cy="16"
        r="9.5"
        fill="none"
        stroke="white"
        strokeOpacity="0.28"
        strokeWidth="2.2"
      />
      <circle
        cx="16"
        cy="16"
        r="9.5"
        fill="none"
        stroke="white"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeDasharray={`${2 * Math.PI * 9.5 * 0.72} 100`}
        transform="rotate(-90 16 16)"
      />
      {/* Corchea */}
      <path
        d="M16.9 10.6v8.1a2.6 2.1 -20 1 1 -1.5 -1.9V10.6h1.5Zm0 0c1.4.4 3 1.4 3 3.3-.6-.9-1.6-1.4-3-1.5"
        fill="white"
      />
    </svg>
  );
}
