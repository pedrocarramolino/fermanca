"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "motion/react";
import { Flame, Home, LineChart, Music, Users } from "lucide-react";
import { isImmersiveRoute } from "@/lib/immersive-route";
import { cn } from "@/lib/utils";

/** Link de Next animable por Motion (anchos con `layout`). */
const MotionLink = motion.create(Link);

const NAV_ITEMS = [
  { href: "/", key: "home", icon: Home },
  { href: "/statistics", key: "statistics", icon: LineChart },
  { href: "/community", key: "community", icon: Users },
  { href: "/streaks", key: "streaks", icon: Flame },
  { href: "/probespiel", key: "probespiel", icon: Music },
] as const;

/** Scroll hacia abajo por encima de esto para que la barra se encoja; por
 * debajo se queda expandida aunque se mueva un poco (evita parpadeos). */
const SCROLL_COMPACT_THRESHOLD = 24;
/** px de movimiento horizontal antes de interpretar el toque como arrastre
 * en vez de un simple tap — evita arrastres accidentales. */
const DRAG_THRESHOLD = 8;
/** Lo que dura la píldora en modo lente tras cambiar de pestaña. */
const LENS_MS = 420;

/**
 * Barra de navegación flotante, rediseño "Cristal" (diciembre de 2026):
 * vidrio esmerilado con una "píldora líquida" oscura en la pestaña activa,
 * que se estira para mostrar su nombre; el resto de pestañas quedan solo
 * con su icono. Al cambiar de pestaña la píldora fluye hasta la nueva
 * (Motion, `layoutId`: anima posición y tamaño entre las dos sin medir
 * nada a mano).
 * Oculta durante una sesión en marcha (/session/*) para no distraer — igual
 * que Apple Fitness oculta su tab bar durante un entrenamiento activo.
 *
 * Se encoge (sin el nombre de la pestaña activa) al hacer scroll hacia
 * abajo y se expande de nuevo al subir o al llegar arriba del todo; además
 * se puede arrastrar el dedo/cursor por encima de los iconos para
 * recorrerlos con la píldora en vivo — soltar sobre uno navega a esa
 * pestaña. El tap normal (sin arrastre) sigue funcionando como un enlace
 * corriente (clic central, cmd-clic, teclado…).
 */
export function BottomNav() {
  const pathname = usePathname();
  const router = useRouter();
  const t = useTranslations("Nav");
  // Motion no pasa por `transition`/`animation` de CSS (anima con RAF
  // directamente), así que la red de seguridad global de
  // prefers-reduced-motion en globals.css no llega hasta aquí — hay que
  // leerlo a mano y desactivar el muelle.
  const reduceMotion = useReducedMotion();
  const [compact, setCompact] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const itemRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const dragState = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    dragging: boolean;
  } | null>(null);
  const suppressNextClick = useRef(false);

  const activeIndex = NAV_ITEMS.findIndex(({ href }) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href),
  );
  const highlightIndex = dragIndex ?? (activeIndex === -1 ? null : activeIndex);

  // Momento "lente" al cambiar de pestaña (como la tab bar de iOS 26): la
  // píldora se vuelve de cristal transparente, crece un poco y viaja así
  // hasta la nueva pestaña; al llegar vuelve a ser oscura. Mientras se
  // arrastra por la barra se queda en modo lente. `iconTick` reinicia la
  // animación propia del icono que se acaba de activar (ver .fm-nav-* en
  // globals.css). Se ajusta durante el render (patrón "estado derivado de
  // una prop"), no en un efecto, para no pintar un fotograma de más.
  const [prevHighlight, setPrevHighlight] = useState(highlightIndex);
  const [lensing, setLensing] = useState(false);
  const [iconTick, setIconTick] = useState(0);
  if (prevHighlight !== highlightIndex) {
    setPrevHighlight(highlightIndex);
    if (!reduceMotion && highlightIndex !== null && prevHighlight !== null) {
      setLensing(true);
      setIconTick((tick) => tick + 1);
    }
  }
  useEffect(() => {
    if (!lensing) return;
    const timer = setTimeout(() => setLensing(false), LENS_MS);
    return () => clearTimeout(timer);
  }, [lensing, iconTick]);
  const lens = !reduceMotion && (lensing || dragIndex !== null);

  useEffect(() => {
    let lastY = window.scrollY;
    let ticking = false;
    function handleScroll() {
      // Throttle por tiempo (no rAF): rAF solo dispara mientras la pestaña
      // esté pintando fotogramas, y de paso ata el ritmo del efecto a la
      // tasa de refresco de la pantalla en vez de a la del scroll en sí.
      if (ticking) return;
      ticking = true;
      setTimeout(() => {
        const y = window.scrollY;
        if (y <= SCROLL_COMPACT_THRESHOLD) setCompact(false);
        else if (y > lastY) setCompact(true);
        else if (y < lastY) setCompact(false);
        lastY = y;
        ticking = false;
      }, 100);
    }
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  if (isImmersiveRoute(pathname)) return null;

  function itemIndexAt(clientX: number): number | null {
    for (let i = 0; i < NAV_ITEMS.length; i++) {
      const rect = itemRefs.current[i]?.getBoundingClientRect();
      if (rect && clientX >= rect.left && clientX <= rect.right) return i;
    }
    return null;
  }

  function handlePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    dragState.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      dragging: false,
    };
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const state = dragState.current;
    if (!state || state.pointerId !== event.pointerId) return;
    if (!state.dragging) {
      const dx = event.clientX - state.startX;
      const dy = event.clientY - state.startY;
      if (Math.abs(dx) < DRAG_THRESHOLD || Math.abs(dx) < Math.abs(dy)) return;
      state.dragging = true;
      suppressNextClick.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    const index = itemIndexAt(event.clientX);
    if (index !== null) setDragIndex(index);
  }

  function endDrag(event: ReactPointerEvent<HTMLDivElement>, shouldNavigate: boolean) {
    const state = dragState.current;
    dragState.current = null;
    if (!state?.dragging) {
      setDragIndex(null);
      return;
    }
    const index = itemIndexAt(event.clientX) ?? dragIndex;
    setDragIndex(null);
    const target = index !== null ? NAV_ITEMS[index] : undefined;
    if (shouldNavigate && target) router.push(target.href);
  }

  // Un único muelle para todo (anchos de las pestañas, la píldora, el icono
  // y el nombre): antes el ancho cambiaba con una transición CSS y la
  // píldora con Motion, cada uno a su ritmo, y se notaba a saltos. Con el
  // mismo muelle todo llega a la vez. Algo de masa y poca amortiguación
  // dan el punto "líquido" sin que rebote de más. Sin animar con "reducir
  // movimiento".
  const spring = reduceMotion
    ? { duration: 0 }
    : { type: "spring" as const, stiffness: 380, damping: 34, mass: 0.9 };

  return (
    <nav
      className="fixed inset-x-0 z-40 flex justify-center px-4"
      style={{ bottom: "calc(env(safe-area-inset-bottom, 0px) + 1rem)" }}
    >
      <LayoutGroup id="bottom-nav">
        <motion.div
          layout
          transition={spring}
          style={{ borderRadius: 9999 }}
          className={cn(
            "relative flex w-full max-w-sm touch-pan-y items-center",
            compact ? "p-1" : "p-1.5",
            "bg-background ring-border shadow-sm ring-1",
            "glass:bg-[color-mix(in_oklch,var(--background)_var(--glass-alpha-light,70%),transparent)] glass:dark:bg-[color-mix(in_oklch,var(--background)_var(--glass-alpha-dark,50%),transparent)]",
            "glass:ring-white/70 glass:dark:ring-white/10 glass:shadow-[0_18px_36px_-18px_rgba(14,60,55,0.55),inset_0_1px_0_rgba(255,255,255,0.9)]",
            "glass:[backdrop-filter:blur(var(--glass-blur,40px))_saturate(1.7)_url(#liquid-glass-distortion)] glass:[-webkit-backdrop-filter:blur(var(--glass-blur,40px))_saturate(1.7)] glass:dark:shadow-[0_18px_36px_-18px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.08)]",
          )}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={(event) => endDrag(event, true)}
          onPointerCancel={(event) => endDrag(event, false)}
        >
          {NAV_ITEMS.map(({ href, key, icon: Icon }, index) => {
            const active = index === activeIndex;
            const highlighted = index === highlightIndex;
            const showLabel = highlighted && !compact;
            const label = t(key);
            return (
              <MotionLink
                key={href}
                ref={(el: HTMLAnchorElement | null) => {
                  itemRefs.current[index] = el;
                }}
                href={href}
                aria-label={label}
                aria-current={active ? "page" : undefined}
                // Sin esto, con ratón el navegador arrastra el enlace como un
                // archivo y corta el gesto de recorrer las pestañas.
                draggable={false}
                onClick={(event: React.MouseEvent<HTMLAnchorElement>) => {
                  if (suppressNextClick.current) {
                    event.preventDefault();
                    suppressNextClick.current = false;
                  }
                }}
                layout
                transition={spring}
                // El radio va en `style` (no en clase) para que Motion lo
                // corrija mientras escala la pestaña y no se deforme.
                style={{ borderRadius: 9999 }}
                className={cn(
                  "relative flex basis-0 items-center justify-center gap-1.5 transition-colors duration-200",
                  compact ? "h-10" : "h-12",
                  showLabel ? "grow-[2.6]" : "grow",
                  highlighted
                    ? lens
                      ? "text-foreground"
                      : "text-background"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {highlighted && (
                  <motion.span
                    aria-hidden
                    layoutId="bottom-nav-pill"
                    transition={spring}
                    style={{ borderRadius: 9999 }}
                    className="absolute inset-0"
                  >
                    <motion.span
                      animate={{ scale: lens ? 1.1 : 1 }}
                      transition={reduceMotion ? { duration: 0 } : spring}
                      style={{ borderRadius: 9999 }}
                      className="absolute inset-0"
                    >
                      <motion.span
                        animate={{ opacity: lens ? 0 : 1 }}
                        transition={{ duration: reduceMotion ? 0 : 0.18 }}
                        className="bg-foreground absolute inset-0 rounded-full"
                      />
                      <motion.span
                        initial={false}
                        animate={{ opacity: lens ? 1 : 0 }}
                        transition={{ duration: reduceMotion ? 0 : 0.18 }}
                        className="fm-nav-lens absolute inset-0 rounded-full"
                      />
                    </motion.span>
                  </motion.span>
                )}
                <motion.span layout="position" transition={spring} className="relative flex">
                  <motion.span
                    // Cambiar la key reinicia la animación CSS del icono
                    // cada vez que la pestaña se activa.
                    key={highlighted ? `on-${iconTick}` : "off"}
                    animate={{ scale: highlighted && lens ? 1.18 : 1 }}
                    transition={reduceMotion ? { duration: 0 } : spring}
                    className={cn("flex", highlighted && iconTick > 0 && `fm-nav-${key}`)}
                  >
                    <Icon
                      className="size-5 shrink-0"
                      strokeWidth={highlighted ? 2.4 : 2}
                      aria-hidden
                    />
                  </motion.span>
                </motion.span>
                <AnimatePresence initial={false} mode="popLayout">
                  {showLabel && (
                    <motion.span
                      key="label"
                      layout="position"
                      initial={{ opacity: 0, x: -6 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, transition: { duration: 0.08 } }}
                      transition={
                        reduceMotion
                          ? { duration: 0 }
                          : { ...spring, opacity: { duration: 0.2, delay: 0.05 } }
                      }
                      className="relative text-[13px] font-bold whitespace-nowrap"
                    >
                      {label}
                    </motion.span>
                  )}
                </AnimatePresence>
              </MotionLink>
            );
          })}
        </motion.div>
      </LayoutGroup>
    </nav>
  );
}
