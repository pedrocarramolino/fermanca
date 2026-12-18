"use client";

import { useEffect, useState, ViewTransition } from "react";
import { APP_LOGO_VT_NAME, useSplashDone } from "@/components/launch-animation";
import { LogoMark } from "@/components/logo-mark";

/** Lo que dura el vuelo del icono del splash a la cabecera, con margen. */
const MORPH_WINDOW_MS = 1500;

/**
 * El logo de la cabecera. Toma el nombre del elemento compartido solo justo
 * al irse el splash, para que su icono vuele hasta aquí: mientras se ve, el
 * nombre lo lleva el icono del splash (dos a la vez romperían el
 * emparejamiento), y después se suelta — si no, cada cambio de pestaña
 * emparejaba el logo de una página con el de la siguiente y se le veía
 * moverse y desenfocarse.
 */
export function AppLogo() {
  const splashDone = useSplashDone();
  const [morphOpen, setMorphOpen] = useState(true);

  useEffect(() => {
    if (!splashDone) return;
    const timer = setTimeout(() => setMorphOpen(false), MORPH_WINDOW_MS);
    return () => clearTimeout(timer);
  }, [splashDone]);

  const logo = <LogoMark />;
  if (!splashDone || !morphOpen) return logo;

  return (
    <ViewTransition name={APP_LOGO_VT_NAME} share="morph" default="none">
      {logo}
    </ViewTransition>
  );
}
