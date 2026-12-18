import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { getSupabaseEnv } from "@/core/infrastructure/supabase/env";

// Accesibles sin sesión; si el usuario YA está autenticado, se le saca de
// aquí. /reset-password se trata aparte: exige sesión (la que deja la
// propia recuperación de contraseña), así que es una ruta protegida más,
// no pública.
//
// /terms, /privacy, /compartir, /community/join, /delete-account y /guias son la excepción a "si hay
// sesión, fuera de aquí": son consultables da igual si has iniciado sesión o
// no (un usuario registrado también quiere poder leer los términos, abrir
// un enlace de compartir, o aceptar una invitación de amistad sin que lo
// mande a inicio), así que además de listarlas aquí se excluyen
// explícitamente de esa segunda condición más abajo.
const PUBLIC_ROUTES = [
  "/login",
  "/register",
  "/forgot-password",
  "/terms",
  "/privacy",
  "/compartir",
  "/community/join",
  "/delete-account",
  "/guias",
  "/baja",
];
const PUBLIC_ROUTES_ALWAYS_ACCESSIBLE = [
  "/terms",
  "/privacy",
  "/compartir",
  "/community/join",
  // Google Play exige que se pueda consultar sin instalar la app ni iniciar
  // sesión; y con sesión tampoco tiene sentido echar a nadie de ella.
  "/delete-account",
  // Contenido para Google y para quien llega desde un buscador; con sesión
  // también se puede leer.
  "/guias",
  // La baja de los correos: se llega desde el correo, con o sin sesión.
  "/baja",
];

// "/" es pública (sin sesión, page.tsx ya renderiza la landing en vez del
// panel) Y siempre accesible (con sesión, sigue siendo la home de siempre) —
// pero no puede sumarse a los arrays de arriba: ahí se comparan con
// `startsWith`, y "/" es prefijo de cualquier ruta, así que habría
// convertido toda la app en pública.
function isRoot(pathname: string): boolean {
  return pathname === "/";
}

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const { url, anonKey } = getSupabaseEnv();
  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookiesToSet) => {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  // getClaims() valida el JWT localmente y refresca la sesión si hace
  // falta; nunca usar getSession() aquí, que confía en las cookies sin
  // verificar el token contra Supabase.
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims ?? null;

  const pathname = request.nextUrl.pathname;
  const isPublicRoute =
    isRoot(pathname) || PUBLIC_ROUTES.some((route) => pathname.startsWith(route));

  if (!claims && !isPublicRoute) {
    const redirectUrl = new URL("/login", request.url);
    redirectUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(redirectUrl);
  }

  const isAlwaysAccessible =
    isRoot(pathname) || PUBLIC_ROUTES_ALWAYS_ACCESSIBLE.some((route) => pathname.startsWith(route));
  if (claims && isPublicRoute && !isAlwaysAccessible) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Aplica a todas las rutas excepto assets estáticos, PWA (manifest,
     * iconos, service worker), rutas internas de Next, /api (cada endpoint
     * gestiona su propia autenticación — p. ej. /api/cron/reminders usa un
     * bearer token fijo, no una sesión de usuario), las rutas de metadatos
     * para SEO/redes (robots.txt, sitemap.xml, opengraph-image,
     * twitter-image) y el archivo de verificación de Google Search Console
     * (google*.html, en public/): todo esto lo piden rastreadores sin
     * cookies (Google, el verificador de Search Console, el previsualizador
     * de enlaces de WhatsApp/Twitter...), así que también tiene que quedar
     * fuera de la comprobación de sesión, no solo del listado de
     * PUBLIC_ROUTES de arriba (ese solo decide qué ve un navegador real,
     * esto decide qué ve el proxy siquiera).
     *
     * Dos archivos estáticos más que tienen que servirse sin sesión:
     *  · /.well-known/ — assetlinks.json, que Google descarga sin cookies para
     *    verificar que el APK de Play Store (TWA) es de este dominio; si se
     *    redirige a /login, la app se abre con la barra del navegador.
     *  · /offline.html — la pantalla sin conexión, que el service worker
     *    guarda al instalarse, casi siempre en la primera visita (sin sesión):
     *    redirigida, lo que guardaba era la página de login.
     */
    "/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|icon|apple-icon|sw.js|offline\\.html|\\.well-known/|auth/callback|api/|robots.txt|sitemap.xml|opengraph-image|twitter-image|google[^/]*\\.html).*)",
  ],
};
