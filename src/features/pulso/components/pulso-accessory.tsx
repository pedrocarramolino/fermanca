import type { Season } from "@/lib/season";

const BLUSH = "oklch(0.75 0.15 0)";

/**
 * El detalle de temporada de Pulso, dibujado en el mismo lienzo de 100×100
 * que la luciérnaga (cabeza: círculo de radio 27 centrado en 50,43; ojos
 * en y≈41). Va encima de todo lo demás.
 */
export function PulsoAccessory({ season }: { season: Season }) {
  switch (season) {
    case "christmas":
      return (
        <g>
          {/* Gorro de Papá Noel, caído hacia la derecha. */}
          <path
            d="M32 21 C 36 4, 58 -2, 70 2 C 78 5, 84 10, 86 16 C 80 12, 74 12, 72 21 Z"
            fill="oklch(0.58 0.2 27)"
          />
          <rect x="29" y="16.5" width="46" height="9" rx="4.5" fill="white" />
          <circle cx="87" cy="17" r="5" fill="white" />
        </g>
      );
    case "new-year":
      return (
        <g>
          {/* Gorrito de fiesta dorado con rayas y borla. */}
          <path d="M38 20 L 50 -7 L 62 20 Z" fill="oklch(0.8 0.15 85)" />
          <path
            d="M43.4 8 L 56.6 8 M40.8 14 L 59.2 14"
            stroke="oklch(0.62 0.2 25)"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <circle cx="50" cy="-8" r="3.6" fill="oklch(0.62 0.2 25)" />
        </g>
      );
    case "valentine":
      return (
        <g>
          <ellipse cx="29" cy="52" rx="4.5" ry="2.6" fill={BLUSH} opacity="0.6" />
          <ellipse cx="71" cy="52" rx="4.5" ry="2.6" fill={BLUSH} opacity="0.6" />
          <path
            d="M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11Z"
            transform="translate(68 54) scale(0.85)"
            fill="oklch(0.65 0.22 10)"
          />
        </g>
      );
    case "spring":
      return (
        <g transform="translate(67 19)">
          {[0, 72, 144, 216, 288].map((angle) => (
            <circle
              key={angle}
              cx="0"
              cy="-4.6"
              r="3.8"
              fill="oklch(0.85 0.09 350)"
              transform={`rotate(${angle})`}
            />
          ))}
          <circle r="2.8" fill="oklch(0.88 0.16 90)" />
        </g>
      );
    case "summer":
      return (
        <g>
          {/* Gafas de sol sobre los ojos. */}
          <rect x="27.5" y="34" width="20" height="14" rx="5.5" fill="oklch(0.22 0.03 250)" />
          <rect x="52.5" y="34" width="20" height="14" rx="5.5" fill="oklch(0.22 0.03 250)" />
          <path
            d="M47.5 39 Q 50 37, 52.5 39"
            stroke="oklch(0.22 0.03 250)"
            strokeWidth="2.4"
            fill="none"
          />
          <path
            d="M31 38.5 L 36 36.5 M56 38.5 L 61 36.5"
            stroke="white"
            strokeOpacity="0.6"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </g>
      );
    case "autumn":
      return (
        <path
          d="M12 2c3 3 7 4 9 3-1 4-1 8-4 11-2 2-5 2-5 2l-.5 4h-1L10 18s-3 0-5-2C2 13 2 9 1 5c2 1 6 0 9-3l1 6 1-6Z"
          transform="translate(58 5) rotate(18) scale(0.75)"
          fill="oklch(0.7 0.17 50)"
        />
      );
    case "halloween":
      return (
        <g>
          {/* Sombrero de bruja con cinta naranja. */}
          <ellipse cx="50" cy="19" rx="31" ry="5.5" fill="oklch(0.3 0.08 300)" />
          <path d="M35 18 Q 44 2, 62 -12 Q 58 4, 65 18 Z" fill="oklch(0.3 0.08 300)" />
          <path
            d="M36.5 14.5 Q 50 11, 64 14.5 L 64.6 17.5 Q 50 14.5, 35.6 17.5 Z"
            fill="oklch(0.7 0.17 50)"
          />
        </g>
      );
  }
}
