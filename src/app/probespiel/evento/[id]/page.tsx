import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AppHeader } from "@/components/app-header";
import { loadRoom } from "@/features/probespiel/application/load-room";
import { EventView } from "@/features/probespiel/components/event-view";

export const metadata: Metadata = { title: "Probespiel Room" };

export default async function EventPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { solos, events, study, today } = await loadRoom();
  const event = events.find((candidate) => candidate.id === id);
  if (!event) redirect("/probespiel");
  return (
    <main className="mx-auto flex min-h-svh max-w-2xl flex-col gap-6 p-8 pb-32 md:max-w-3xl lg:max-w-4xl">
      <AppHeader />
      <EventView event={event} solos={solos} study={study} today={today} />
    </main>
  );
}
