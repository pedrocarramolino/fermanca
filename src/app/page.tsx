import { HomeMoments } from "@/features/welcome/components/home-moments";
import { PushOpenTracker } from "@/features/retention/components/push-open-tracker";
import { TimeZoneSync } from "@/features/reminders/components/time-zone-sync";
import { getTimeZone, getTranslations } from "next-intl/server";
import { AppHeader } from "@/components/app-header";
import { HomeGreeting } from "@/components/home-greeting";
import { LandingPage } from "@/components/landing-page";
import { SessionBuilder } from "@/features/session-builder/components/session-builder";
import {
  getAuthenticatedUser,
  getCurrentUserProfile,
  getCurrentUserSettings,
} from "@/core/infrastructure/supabase/current-user";
import { accentHue } from "@/features/settings/lib/accent-presets";
import { SupabaseCategoryRepository } from "@/core/infrastructure/supabase/repositories/category-repository";
import { SupabaseTemplateRepository } from "@/core/infrastructure/supabase/repositories/template-repository";
import { SupabaseProbespielRepository } from "@/core/infrastructure/supabase/repositories/probespiel-repository";
import { SupabaseSessionRepository } from "@/core/infrastructure/supabase/repositories/session-repository";
import { SupabaseWeeklyGoalRepository } from "@/core/infrastructure/supabase/repositories/weekly-goal-repository";
import { activeEvents } from "@/core/domain/probespiel";
import { ProbespielHomeCard } from "@/features/probespiel/components/home-card";
import { currentWeekStartKey, weeklyPractice } from "@/core/domain/weekly-goal";
import { calendarDay, dayKey, mondayOf, startOfDay } from "@/core/domain/calendar-day";
import { WeeklyGoalCard } from "@/features/weekly-goals/components/weekly-goal-card";
import { ActiveSessionCard } from "@/features/session-timer/components/active-session-card";
import { PulsoWidget } from "@/features/pulso/components/pulso-widget";
import { buildPulsoSignals } from "@/features/pulso/application/signals";

const RECENT_SESSIONS_PREVIEW = 3;
/** Ventana de sesiones que consultan las señales de Pulso (racha, categoría
 * dominante reciente, minutos por categoría) — acotada para que sea una
 * sola consulta barata, no todo el historial. */
const PULSO_SIGNAL_SESSIONS = 60;

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ solos?: string | string[] }>;
}) {
  const { supabase, userId } = await getAuthenticatedUser();

  // Sin sesión, "/" es la única página con contenido público de verdad que
  // un buscador puede indexar (ver robots.ts/sitemap.ts) — antes se
  // renderizaba igual el panel de la app, vacío y roto para quien no tiene
  // cuenta todavía.
  if (!userId) return <LandingPage />;

  const tCommon = await getTranslations("Common");

  const categoryRepo = new SupabaseCategoryRepository(supabase);
  const templateRepo = new SupabaseTemplateRepository(supabase);
  const probespielRepo = new SupabaseProbespielRepository(supabase);
  const sessionRepo = new SupabaseSessionRepository(supabase);
  const weeklyGoalRepo = new SupabaseWeeklyGoalRepository(supabase);
  const timeZone = await getTimeZone();
  const now = new Date();
  const today = calendarDay(now, timeZone);
  const weekStart = startOfDay(mondayOf(today), timeZone);
  const weekStartKey = currentWeekStartKey(today);
  const [
    categories,
    templates,
    recentSessions,
    profile,
    settings,
    latestGoal,
    pulsoSessions,
    weekSessions,
    solos,
    events,
    params,
  ] = await Promise.all([
    categoryRepo.listAvailable(userId),
    templateRepo.listByOwner(userId),
    sessionRepo.listByOwner(userId, { limit: RECENT_SESSIONS_PREVIEW }),
    getCurrentUserProfile().catch(() => null),
    // Ya lo pide el layout raíz y getCurrentUserSettings está cacheado por
    // petición, así que esto no añade ninguna consulta.
    getCurrentUserSettings().catch(() => null),
    weeklyGoalRepo.getLatestUpTo(userId, weekStartKey),
    sessionRepo.listByOwner(userId, { limit: PULSO_SIGNAL_SESSIONS }),
    // En paralelo con el resto aunque luego no haya objetivo: antes se
    // pedía después, solo si lo había, y añadía una vuelta entera a la
    // base de datos antes de poder pintar Inicio.
    sessionRepo.listByOwner(userId, { from: weekStart }),
    // Un fallo aquí no puede dejar a nadie sin Inicio.
    probespielRepo.listSolos(userId).catch(() => []),
    probespielRepo.listEvents(userId).catch(() => []),
    searchParams,
  ]);

  // El objetivo es de una semana concreta: el lunes el último ya no vale,
  // pero sirve para ofrecer repetirlo.
  const weeklyGoal = latestGoal?.weekStart === weekStartKey ? latestGoal : null;

  // "Practicar" en Probespiel Room: /?solos=id,id trae esas fases puestas.
  const practiceSolos = [...new Set(String(params.solos ?? "").split(","))].flatMap(
    (id) => solos.find((solo) => solo.id === id) ?? [],
  );

  // Uno que ya pasó y sigue sin archivar no es "lo próximo".
  const nextEvent =
    activeEvents(events, today).find((event) => !event.date || event.date >= dayKey(today)) ?? null;

  const pulsoSignals = buildPulsoSignals(pulsoSessions, categories, now, timeZone);

  // La única sesión reciente que sigue interesando aquí es la que está sin
  // terminar (ActiveSessionCard) — el resto de "últimas sesiones" se movió
  // al final de Estadísticas, y el Feed a su propia página (/feed), que
  // era lo que hacía a Inicio interminable.
  const activeSession = recentSessions.find((session) => session.status === "in_progress");

  return (
    <main className="mx-auto flex min-h-svh max-w-4xl flex-col gap-8 p-8 pb-32 lg:max-w-5xl xl:max-w-6xl 2xl:max-w-7xl">
      <AppHeader />

      <HomeGreeting username={profile?.username ?? null} />

      <WeeklyGoalCard
        initialGoal={weeklyGoal}
        previousGoal={weeklyGoal ? null : latestGoal}
        practice={weeklyPractice(weekSessions, timeZone)}
        streakDays={pulsoSignals.currentStreak}
      />

      {activeSession && <ActiveSessionCard session={activeSession} />}

      {nextEvent && <ProbespielHomeCard event={nextEvent} solos={solos} today={today} />}

      <SessionBuilder
        key={practiceSolos.map((solo) => solo.id).join()}
        initialCategories={categories}
        initialTemplates={templates}
        solos={solos}
        practiceSolos={practiceSolos}
      />

      <p className="text-muted-foreground text-center text-xs">
        {tCommon("footerCredit", { year: new Date().getFullYear() })}
      </p>

      <PushOpenTracker />
      <TimeZoneSync />
      <HomeMoments isNewcomer={recentSessions.length === 0} categories={categories} />

      <PulsoWidget
        categories={categories}
        signals={pulsoSignals}
        accentHue={accentHue(settings?.accentColor ?? null)}
      />
    </main>
  );
}
