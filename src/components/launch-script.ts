/**
 * Decide el splash ANTES del primer pintado, desde un <script> en <head>
 * (ver layout.tsx), y lo deja en `<html data-splash="full|short|off">`.
 *
 * Antes se decidía al hidratar React: hasta que llegaba el JS (en frío,
 * a veces más de un segundo) el HTML del servidor pintaba siempre la
 * versión entera, y al hidratar podía cambiar a la corta y reiniciar la
 * animación, o desaparecer de golpe si ya se había visto. Ahora el HTML
 * ya sale con la versión correcta desde el primer fotograma.
 *
 * Archivo sin "use client" a propósito: el layout (Server Component) tiene
 * que poder leer la cadena tal cual, no una referencia de cliente.
 */
export const LAUNCH_SESSION_KEY = "pf-launch-shown";
export const LAUNCH_FULL_DAY_KEY = "fermanca:launch-full-day";

export type SplashMode = "full" | "short" | "off";

export const LAUNCH_SCRIPT = `(function(){var r=document.documentElement,v="full";try{if(sessionStorage.getItem(${JSON.stringify(
  LAUNCH_SESSION_KEY,
)})!==null){r.dataset.splash="off";return}var d=new Date(),k=d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate();if(localStorage.getItem(${JSON.stringify(
  LAUNCH_FULL_DAY_KEY,
)})===k)v="short";else localStorage.setItem(${JSON.stringify(LAUNCH_FULL_DAY_KEY)},k)}catch(e){v="short"}r.dataset.splash=v})();`;

/** Fondo de la app y splash oculto si ya se vio, sin esperar a la hoja de
 * estilos: así el primer fotograma ya tiene el color del tema (no un
 * blanco de navegador) y una recarga no enseña el splash ni un instante. */
export const LAUNCH_CRITICAL_CSS = `html{background:oklch(0.97 0.012 185)}html.dark{background:oklch(0.17 0.02 185)}html[data-splash="off"] [data-launch]{display:none}`;
