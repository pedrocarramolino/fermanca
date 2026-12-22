import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUserSettings } from "@/core/infrastructure/supabase/current-user";
import { loadRoom } from "@/features/probespiel/application/load-room";
import { MockAudition } from "@/features/probespiel/components/mock-audition";

export const metadata: Metadata = { title: "Probespiel Room" };

export default async function MockAuditionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [{ solos, events }, settings] = await Promise.all([
    loadRoom(),
    getCurrentUserSettings().catch(() => null),
  ]);
  const event = events.find((candidate) => candidate.id === id);
  if (!event) redirect("/probespiel");
  const program = solos.filter((solo) => event.soloIds.includes(solo.id));
  if (program.length === 0) redirect(`/probespiel/evento/${id}`);
  return (
    <MockAudition
      eventId={event.id}
      eventName={event.name}
      solos={program}
      sound={settings?.sound ?? "bell"}
      volumePercent={settings?.volume ?? 80}
      vibration={settings?.vibrationEnabled ?? true}
    />
  );
}
