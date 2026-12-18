import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import {
  ArrowRight,
  BarChart3,
  Check,
  ChevronDown,
  Flame,
  GraduationCap,
  Headphones,
  Timer,
  Users,
  UsersRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { siteConfig } from "@/config/site";
import { GUIDES } from "@/features/guides/guides";
import deRun from "@/assets/landing/de-run.webp";
import deSummary from "@/assets/landing/de-summary.webp";
import enRun from "@/assets/landing/en-run.webp";
import enSummary from "@/assets/landing/en-summary.webp";
import esRun from "@/assets/landing/es-run.webp";
import esSummary from "@/assets/landing/es-summary.webp";

/** Capturas reales de la app (cronómetro y resumen) en cada idioma. Van
 * importadas, no en /public: así se sirven desde /_next, que el proxy deja
 * pasar sin sesión (lo de /public lo redirigiría a /login). */
const HERO_SHOTS: Record<string, { run: StaticImageData; summary: StaticImageData }> = {
  es: { run: esRun, summary: esSummary },
  en: { run: enRun, summary: enSummary },
  de: { run: deRun, summary: deSummary },
};

const HERO_POINTS = ["phases", "progress", "instruments"] as const;

const FEATURES = [
  { icon: Timer, key: "sessions" },
  { icon: Flame, key: "streaks" },
  { icon: Users, key: "cooperative" },
  { icon: BarChart3, key: "stats" },
] as const;

const HOW_STEPS = ["plan", "play", "track"] as const;

const AUDIENCES = [
  { icon: GraduationCap, key: "students" },
  { icon: Headphones, key: "selfTaught" },
  { icon: UsersRound, key: "teachers" },
] as const;

/** Las mismas preguntas se pintan en la página y van en el JSON-LD
 * (FAQPage): Google solo usa ese marcado si el texto está visible. */
const FAQ_KEYS = ["free", "instrument", "install", "friends", "reminders", "data"] as const;

/** Lo que ve quien entra en "/" sin haber iniciado sesión — antes no existía
 * ninguna versión pública de la home: se le mostraba el mismo panel de la
 * app, vacío y sin sentido para alguien que todavía no tiene cuenta. Esta es
 * también la única página que un buscador puede rastrear con contenido real
 * (ver robots.ts/sitemap.ts), así que lleva el texto/keywords y el JSON-LD. */
export async function LandingPage() {
  const [t, tCommon, tTerms, tPrivacy, locale] = await Promise.all([
    getTranslations("Landing"),
    getTranslations("Common"),
    getTranslations("Terms"),
    getTranslations("Privacy"),
    getLocale(),
  ]);
  const shots = HERO_SHOTS[locale] ?? HERO_SHOTS.es!;

  const faq = FAQ_KEYS.map((key) => ({
    key,
    question: t(`faq.${key}.q`),
    answer: t(`faq.${key}.a`),
  }));

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebApplication",
        name: siteConfig.name,
        description: siteConfig.description,
        url: siteConfig.url,
        applicationCategory: "MusicApplication",
        operatingSystem: "Any (PWA)",
        offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
      },
      {
        "@type": "FAQPage",
        mainEntity: faq.map(({ question, answer }) => ({
          "@type": "Question",
          name: question,
          acceptedAnswer: { "@type": "Answer", text: answer },
        })),
      },
    ],
  };

  return (
    <main className="mx-auto flex min-h-svh max-w-4xl flex-col gap-16 p-8 pb-16 lg:max-w-5xl">
      <script
        type="application/ld+json"
        // El JSON-LD solo depende del idioma (igual en servidor y cliente),
        // así que no puede provocar el desajuste de hidratación que tuvo
        // LaunchAnimation.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <header className="flex items-center justify-between">
        <span className="flex items-center gap-2 font-semibold tracking-tight">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icons/icon-96x96.png" alt="" className="size-7 rounded-lg" />
          {siteConfig.name}
        </span>
        <Button variant="ghost" render={<Link href="/login" />} nativeButton={false}>
          {t("signIn")}
        </Button>
      </header>

      <section className="grid items-center gap-12 py-4 sm:py-10 lg:grid-cols-[1.1fr_1fr]">
        <div className="flex flex-col items-center gap-6 text-center lg:items-start lg:text-left">
          <p className="border-primary/30 bg-primary/10 text-primary rounded-full border px-4 py-1.5 text-xs font-semibold tracking-wider uppercase">
            {t("heroKicker")}
          </p>
          <h1 className="max-w-2xl text-4xl font-bold tracking-tight text-balance sm:text-5xl">
            {t.rich("heroTitle", {
              hl: (chunks) => <span className="text-primary">{chunks}</span>,
            })}
          </h1>
          <p className="text-muted-foreground max-w-xl text-lg text-pretty">{t("heroSubtitle")}</p>
          <ul className="flex flex-col gap-2.5 text-left">
            {HERO_POINTS.map((key) => (
              <li key={key} className="flex items-start gap-3">
                <span className="bg-primary/15 text-primary mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full">
                  <Check className="size-3.5" aria-hidden />
                </span>
                <span>{t(`heroPoints.${key}`)}</span>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap items-center justify-center gap-3 lg:justify-start">
            <Button size="lg" render={<Link href="/register" />} nativeButton={false}>
              {t("ctaPrimary")}
            </Button>
            <Button
              size="lg"
              variant="outline"
              render={<Link href="/login" />}
              nativeButton={false}
            >
              {t("ctaSecondary")}
            </Button>
          </div>
          <p className="text-muted-foreground text-sm">{t("heroNote")}</p>
        </div>

        <figure className="relative mx-auto h-[440px] w-full max-w-[400px] sm:h-[520px]">
          <Image
            src={shots.summary}
            alt={t("heroShotSummaryAlt")}
            sizes="220px"
            className="absolute top-8 right-0 w-[52%] rotate-[5deg] rounded-[1.75rem] opacity-90 shadow-2xl ring-1 ring-white/15"
          />
          <Image
            src={shots.run}
            alt={t("heroShotTimerAlt")}
            sizes="240px"
            priority
            className="absolute top-0 left-0 w-[58%] -rotate-[3deg] rounded-[1.75rem] shadow-2xl ring-1 ring-white/20"
          />
        </figure>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        {FEATURES.map(({ icon: Icon, key }) => (
          <Card key={key}>
            <CardContent className="flex flex-col gap-3">
              <Icon className="text-primary size-6" aria-hidden />
              <h2 className="font-semibold">{t(`features.${key}.title`)}</h2>
              <p className="text-muted-foreground text-sm">{t(`features.${key}.description`)}</p>
            </CardContent>
          </Card>
        ))}
      </section>

      <section className="flex flex-col gap-6">
        <h2 className="text-center text-2xl font-semibold">{t("howTitle")}</h2>
        <ol className="grid gap-4 sm:grid-cols-3">
          {HOW_STEPS.map((key, index) => (
            <li key={key} className="flex flex-col gap-2">
              <span
                className="bg-primary text-primary-foreground flex size-8 items-center justify-center rounded-full text-sm font-semibold"
                aria-hidden
              >
                {index + 1}
              </span>
              <h3 className="font-semibold">{t(`how.${key}.title`)}</h3>
              <p className="text-muted-foreground text-sm">{t(`how.${key}.description`)}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="flex flex-col gap-6">
        <h2 className="text-center text-2xl font-semibold">{t("audienceTitle")}</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {AUDIENCES.map(({ icon: Icon, key }) => (
            <Card key={key}>
              <CardContent className="flex flex-col gap-3">
                <Icon className="text-primary size-6" aria-hidden />
                <h3 className="font-semibold">{t(`audience.${key}.title`)}</h3>
                <p className="text-muted-foreground text-sm">{t(`audience.${key}.description`)}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="mx-auto flex w-full max-w-2xl flex-col gap-6">
        <h2 className="text-center text-2xl font-semibold">{t("faqTitle")}</h2>
        <div className="border-border divide-border divide-y rounded-xl border">
          {faq.map(({ key, question, answer }) => (
            <details key={key} className="group px-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-medium [&::-webkit-details-marker]:hidden">
                <h3>{question}</h3>
                <ChevronDown
                  className="text-muted-foreground size-4 shrink-0 transition-transform group-open:rotate-180"
                  aria-hidden
                />
              </summary>
              <p className="text-muted-foreground pb-4 text-sm">{answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="mx-auto flex w-full max-w-2xl flex-col gap-6">
        <h2 className="text-center text-2xl font-semibold">{t("guidesTitle")}</h2>
        {/* Las guías solo están en español (ver features/guides/guides.ts). */}
        <ul lang="es" className="flex flex-col gap-2">
          {GUIDES.map((guide) => (
            <li key={guide.slug}>
              <Link
                href={`/guias/${guide.slug}`}
                className="border-border hover:border-primary flex items-center justify-between gap-4 rounded-xl border p-4 font-medium transition-colors"
              >
                {guide.title}
                <ArrowRight className="text-muted-foreground size-4 shrink-0" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
        <Link
          href="/guias"
          className="text-primary self-center text-sm font-medium underline-offset-4 hover:underline"
        >
          {t("guidesAll")}
        </Link>
      </section>

      <section className="border-border flex flex-col items-center gap-4 rounded-xl border py-12 text-center">
        <h2 className="text-2xl font-semibold">{t("finalCtaTitle")}</h2>
        <Button size="lg" render={<Link href="/register" />} nativeButton={false}>
          {t("ctaPrimary")}
        </Button>
      </section>

      <footer className="text-muted-foreground flex flex-col items-center gap-2 text-center text-xs">
        <div className="flex gap-4">
          <Link href="/guias" className="hover:text-foreground underline underline-offset-4">
            {t("guidesLink")}
          </Link>
          <Link href="/privacy" className="hover:text-foreground underline underline-offset-4">
            {tPrivacy("title")}
          </Link>
          <Link href="/terms" className="hover:text-foreground underline underline-offset-4">
            {tTerms("title")}
          </Link>
        </div>
        <p>{tCommon("footerCredit", { year: new Date().getFullYear() })}</p>
      </footer>
    </main>
  );
}
