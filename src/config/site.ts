export const siteConfig = {
  name: "Fermança",
  shortName: "Fermança",
  /** El título de la portada en Google: nombre + de qué va. */
  title: "Fermança · App para organizar tu práctica musical",
  description:
    "Temporizador de estudio para músicos: divide tu práctica en fases, recibe un aviso en cada cambio y sigue tu progreso con rachas y estadísticas. Gratis y sin anuncios.",
  // Dominio público: lo leen metadataBase/OG en layout.tsx, robots.ts,
  // sitemap.ts y los avisos por correo, en vez de tener la URL repetida.
  // fermanca.vercel.app sigue funcionando (mismo proyecto de Vercel).
  url: "https://fermanca.com",
  themeColor: "#0a0a0a",
  backgroundColor: "#ffffff",
  locale: "es-ES",
} as const;
