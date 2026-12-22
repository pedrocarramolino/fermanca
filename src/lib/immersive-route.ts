/** Pantallas a sangre, sin barra de navegación ni adornos: la sesión en
 * marcha y el simulacro de prueba. */
export function isImmersiveRoute(pathname: string): boolean {
  return pathname.startsWith("/session/") || pathname.endsWith("/simulacro");
}
