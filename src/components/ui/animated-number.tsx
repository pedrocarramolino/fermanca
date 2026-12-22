/**
 * Un número (o una duración como "12 h 30 min") que sube contando al
 * aparecer. Es solo CSS (@property + counter(), ver .fm-count en
 * globals.css): sale ya en el HTML del servidor, sin esperar a React ni
 * parpadear del valor final al cero al hidratar. Un navegador sin
 * @property enseña el valor final directamente.
 *
 * El texto de verdad va aparte para los lectores de pantalla.
 */
export function AnimatedNumber({ text }: { text: string }) {
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {text
          .split(/(\d+)/)
          .map((part, index) =>
            /^\d+$/.test(part) ? (
              <span
                key={index}
                className="fm-count tabular-nums"
                style={{ "--fm-to": Number(part) } as React.CSSProperties}
              />
            ) : (
              part
            ),
          )}
      </span>
    </>
  );
}
