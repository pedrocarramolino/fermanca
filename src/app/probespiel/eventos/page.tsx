import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Archive } from "lucide-react";
import { AppHeader } from "@/components/app-header";
import { EmptyState } from "@/components/ui/empty-state";
import { loadRoom } from "@/features/probespiel/application/load-room";
import { EventCard } from "@/features/probespiel/components/event-card";
import { PageHeading } from "@/features/probespiel/components/page-heading";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Probespiel");
  return { title: t("archiveTitle") };
}

export default async function EventArchivePage() {
  const [{ solos, events, today }, t] = await Promise.all([
    loadRoom(),
    getTranslations("Probespiel"),
  ]);
  const finished = events
    .filter((event) => event.finished)
    .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
  return (
    <main className="mx-auto flex min-h-svh max-w-2xl flex-col gap-6 p-8 pb-32 md:max-w-3xl lg:max-w-4xl">
      <AppHeader />
      <PageHeading
        title={t("archiveTitle")}
        subtitle={t("archiveSubtitle")}
        back={{ href: "/probespiel", label: "Probespiel Room" }}
      />
      {finished.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {finished.map((event) => (
            <li key={event.id}>
              <EventCard event={event} solos={solos} today={today} />
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState icon={Archive} text={t("archiveEmpty")} />
      )}
    </main>
  );
}
