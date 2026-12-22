"use client";

import {
  createContext,
  startTransition,
  use,
  useCallback,
  useEffect,
  useLayoutEffect,
  useId,
  useState,
  ViewTransition,
  type ReactNode,
} from "react";
import { useTranslations } from "next-intl";
import { siteConfig } from "@/config/site";
import {
  LAUNCH_FULL_DAY_KEY,
  LAUNCH_SESSION_KEY,
  type SplashMode,
} from "@/components/launch-script";

/** Cuánto se ve el splash, contado desde que se empezó a cargar la página
 * (no desde que hidrata React, que en frío puede llegar tarde): lo que tarda en
 * construirse el icono y en entrar el nombre y el lema (ver las
 * animaciones pf-a-* en globals.css). Con "reducir movimiento" no hay nada
 * que esperar. */
const VISIBLE_MS = 2700;
const VISIBLE_MS_REDUCED = 700;
/** La animación entera solo se ve en la primera apertura de cada día; el
 * resto de veces sale la versión corta (el icono se monta igual pero en la
 * mitad de tiempo), que no hace esperar tanto a quien entra varias veces. */
const VISIBLE_MS_SHORT = 1500;
/** Aunque el JS llegue tarde, el splash se deja un mínimo para que el
 * icono no desaparezca a medio construir. */
const MIN_REMAINING_MS = 250;

type SplashVariant = Exclude<SplashMode, "off">;

function localDayKey() {
  const now = new Date();
  return `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
}

/** Lo normal es que ya lo haya decidido LAUNCH_SCRIPT antes de pintar (ver
 * launch-script.ts); esto solo cubre que ese script no llegara a correr.
 * Deja apuntado que hoy ya se vio la entera al decidir (no al terminar) a
 * propósito: si una recarga del service worker corta la animación, la
 * segunda vez basta con la corta. */
function pickVariant(): SplashVariant {
  try {
    const today = localDayKey();
    if (localStorage.getItem(LAUNCH_FULL_DAY_KEY) === today) return "short";
    localStorage.setItem(LAUNCH_FULL_DAY_KEY, today);
  } catch {
    // Sin almacenamiento no se puede saber: mejor la corta que hacer
    // esperar 2,7 s en cada apertura.
    return "short";
  }
  return "full";
}

/**
 * Nombre del elemento compartido que hace que el icono del splash se
 * convierta en el logo de la cabecera. Solo puede haber UN elemento montado
 * con este nombre a la vez, de ahí todo el tejemaneje del contexto: mientras
 * se ve el splash lo lleva su icono, y la cabecera solo lo toma en el mismo
 * render en que el splash desaparece — que es justo lo que empareja los dos
 * y dibuja el recorrido.
 */
export const APP_LOGO_VT_NAME = "app-logo";

/** `true` cuando el splash ya no está (o nunca llegó a verse). Fuera del
 * proveedor se asume que no hay splash, que es lo correcto para cualquier
 * pantalla suelta. */
const SplashDoneContext = createContext(true);

export function useSplashDone() {
  return use(SplashDoneContext);
}

/**
 * El icono original de la app dibujado pieza a pieza (la tesela, la pista
 * del anillo, el arco, la nota y un brillo) para que se pueda construir en
 * el splash, al estilo de Brote: la tesela entra con un rebote, el anillo se
 * dibuja, la nota cae en su sitio y pasa un brillo.
 */
function LaunchIcon() {
  const id = useId();
  const tile = `${id}-tile`;
  const clip = `${id}-clip`;
  return (
    <svg
      viewBox="0 0 96 96"
      aria-hidden
      className="relative size-24 overflow-visible drop-shadow-[0_16px_26px_rgba(8,32,26,0.35)]"
    >
      <defs>
        <linearGradient id={tile} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#123f33" />
          <stop offset="1" stopColor="#08201a" />
        </linearGradient>
        <clipPath id={clip}>
          <rect width="96" height="96" rx="22" />
        </clipPath>
      </defs>
      <rect className="pf-a-tile" width="96" height="96" rx="22" fill={`url(#${tile})`} />
      <circle
        className="pf-a-track"
        cx="48"
        cy="48"
        r="28"
        fill="none"
        stroke="#ffffff"
        strokeOpacity="0.13"
        strokeWidth="5"
      />
      <circle
        className="pf-a-arc"
        cx="48"
        cy="48"
        r="28"
        fill="none"
        stroke="#45d6a8"
        strokeWidth="5"
        strokeLinecap="round"
        strokeDasharray="57 200"
        transform="rotate(-90 48 48)"
      />
      <g className="pf-a-note">
        <path
          d="M50.5 34v20.5a6 4.8 -20 1 1 -3.6 -4.4V34h3.6Zm0 0c3.2 1 6.8 3.4 6.8 7.6 -1.4-2-3.6-3.2-6.8-3.4"
          fill="#ffffff"
        />
      </g>
      <g clipPath={`url(#${clip})`}>
        <rect
          className="pf-a-glint"
          x="-60"
          y="-10"
          width="40"
          height="116"
          fill="#ffffff"
          fillOpacity="0.16"
          transform="skewX(-18)"
        />
      </g>
    </svg>
  );
}

function Splash({ variant, onSkip }: { variant: SplashVariant; onSkip: () => void }) {
  const t = useTranslations("Launch");
  return (
    // Tocar en cualquier parte del splash lo salta (con el mismo vuelo del
    // icono a la cabecera). Es un atajo para el dedo, no un control: el
    // splash está oculto a lectores de pantalla y se va solo.
    <div
      aria-hidden
      data-launch={variant}
      onClick={onSkip}
      className="bg-background fixed inset-0 z-[100] flex flex-col items-center justify-center"
    >
      <ViewTransition name={APP_LOGO_VT_NAME} share="morph" default="none">
        <LaunchIcon />
      </ViewTransition>
      <p className="text-foreground mt-6 flex text-[2rem] font-extrabold tracking-tight">
        {[...siteConfig.name].map((letter, index) => (
          <span
            key={index}
            className="pf-a-letter inline-block"
            style={{ "--i": index } as React.CSSProperties}
          >
            {letter}
          </span>
        ))}
      </p>
      <p className="pf-a-tagline text-muted-foreground mt-1.5 text-[15px]">{t("tagline")}</p>
    </div>
  );
}

/**
 * Solo se reproduce una vez por sesión de pestaña (sessionStorage), no en
 * cada navegación interna — "cuando se abre la app", no "cada vez que
 * cambias de página".
 *
 * `visible` arranca en `true` tanto en el servidor como en el primer render
 * del cliente — antes se calculaba mirando `sessionStorage` ya en ese primer
 * render (`typeof window !== "undefined"`), pero eso es justo el patrón que
 * React avisa que rompe la hidratación: el servidor nunca puede ver esa
 * rama, así que el HTML que pinta y lo que React espera al hidratar nunca
 * coincidían, y en cada carga se descartaba y volvía a renderizar medio
 * árbol de la página. Ahora la comprobación de sessionStorage vive en un
 * `useLayoutEffect` (se ejecuta antes de que el navegador pinte, así que
 * sigue sin verse el salto que este componente ya evitaba) — el único coste
 * es que una recarga dura dentro de la misma pestaña, con el splash ya
 * mostrado antes, puede volver a verlo un instante; abrir la PWA de cero
 * siempre empieza con sessionStorage vacío, así que ese caso no cambia.
 *
 * La marca de "ya vista" se escribe al TERMINAR la animación, no al empezar:
 * si algo recarga la página a mitad —como hace el service worker nuevo al
 * tomar el control tras un despliegue, ver register-service-worker.tsx— la
 * animación no se da por vista y se reproduce entera en la carga siguiente,
 * en vez de perderse.
 *
 * El splash se oculta dentro de `startTransition` a propósito: es lo único
 * que activa <ViewTransition>. Con un setState normal desaparecería de golpe,
 * sin recorrido del icono.
 */
export function LaunchProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ visible: boolean; variant: SplashVariant }>({
    visible: true,
    variant: "full",
  });
  const { visible, variant } = state;

  useLayoutEffect(() => {
    const decided = document.documentElement.dataset.splash as SplashMode | undefined;
    if (decided === "off" || decided === "full" || decided === "short") {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setState(
        decided === "off"
          ? { visible: false, variant: "short" }
          : { visible: true, variant: decided },
      );
      return;
    }
    // En ventana privada o con el almacenamiento bloqueado, sessionStorage
    // lanza al leerlo; sin este try el layout raíz entero se caería.
    let alreadySeen = false;
    try {
      alreadySeen = sessionStorage.getItem(LAUNCH_SESSION_KEY) !== null;
    } catch {
      // Sin almacenamiento, se comporta como si nunca se hubiera visto.
    }
    // Ya se vio en esta pestaña: se quita sin transición, no hay nada que
    // contar al usuario. Si no, se decide aquí (antes de pintar) si toca la
    // entrada entera o la corta, para que no se vea empezar una y saltar a
    // la otra.
    setState(
      alreadySeen
        ? { visible: false, variant: "short" }
        : { visible: true, variant: pickVariant() },
    );
  }, []);

  const hide = useCallback(() => {
    try {
      sessionStorage.setItem(LAUNCH_SESSION_KEY, "1");
    } catch {
      // Si no se puede guardar, como mucho se vuelve a ver: preferible a
      // que reventara aquí y dejara el splash colgado para siempre.
    }
    startTransition(() => setState((prev) => ({ ...prev, visible: false })));
  }, []);

  useEffect(() => {
    if (!visible) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const total = reduce ? VISIBLE_MS_REDUCED : variant === "full" ? VISIBLE_MS : VISIBLE_MS_SHORT;
    // performance.now() cuenta desde el inicio de la navegación: la
    // animación CSS ya lleva ese tiempo corriendo, así que solo se espera lo
    // que le falta.
    const timer = setTimeout(hide, Math.max(MIN_REMAINING_MS, total - performance.now()));
    return () => clearTimeout(timer);
  }, [visible, variant, hide]);

  return (
    <SplashDoneContext value={!visible}>
      {children}
      {visible && (
        <ViewTransition exit="splash-dissolve" default="none">
          <Splash variant={variant} onSkip={hide} />
        </ViewTransition>
      )}
    </SplashDoneContext>
  );
}
