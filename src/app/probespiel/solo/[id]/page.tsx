import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AppHeader } from "@/components/app-header";
import { loadRoom } from "@/features/probespiel/application/load-room";
import { SoloView } from "@/features/probespiel/components/solo-view";

export const metadata: Metadata = { title: "Probespiel Room" };

export default async function SoloPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { solos, events, study, today } = await loadRoom(id);
  const solo = solos.find((candidate) => candidate.id === id);
  // Borrado (quizá ahora mismo, desde esta pantalla) o de otra persona.
  if (!solo) redirect("/probespiel");
  return (
    <main className="mx-auto flex min-h-svh max-w-2xl flex-col gap-6 p-8 pb-32 md:max-w-3xl lg:max-w-4xl">
      <AppHeader />
      <SoloView
        solo={solo}
        solos={solos}
        events={events.filter((event) => event.soloIds.includes(solo.id))}
        study={study}
        today={today}
      />
    </main>
  );
}
