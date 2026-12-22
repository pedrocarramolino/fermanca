const DEFAULT_COLORS = ["#ffffff", "#5eead4", "#fbbf24", "#fb923c"];
const PIECES = 16;

/** Estallido de confeti, una sola vez, desde el centro de su contenedor
 * (que tiene que ser `relative`). Solo CSS y sin azar: las posiciones salen
 * del índice, así el servidor y el navegador pintan lo mismo. */
export function Burst({ colors = DEFAULT_COLORS }: { colors?: string[] }) {
  const palette = colors.length > 0 ? colors : DEFAULT_COLORS;
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0">
      {Array.from({ length: PIECES }, (_, i) => (
        <span
          key={i}
          className="fm-burst absolute top-1/2 left-1/2 h-2.5 w-1.5 rounded-[2px]"
          style={
            {
              backgroundColor: palette[i % palette.length],
              "--angle": `${(360 / PIECES) * i + (i % 3) * 6}deg`,
              "--reach": `${4.5 + (i % 4) * 1.1}rem`,
              animationDelay: `${220 + (i % 5) * 25}ms`,
            } as React.CSSProperties
          }
        />
      ))}
    </span>
  );
}
