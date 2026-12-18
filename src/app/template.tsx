/**
 * A diferencia del layout, una plantilla se vuelve a montar en cada
 * navegación: así la animación de entrada de cada pantalla (.fm-page en
 * globals.css) se repite al cambiar de pestaña, como en Brote.
 */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="fm-page">{children}</div>;
}
