import type { Metadata } from "next";
import { AppHeader } from "@/components/app-header";
import { loadRoom } from "@/features/probespiel/application/load-room";
import { RoomView } from "@/features/probespiel/components/room-view";

export const metadata: Metadata = { title: "Probespiel Room" };

export default async function ProbespielPage() {
  const room = await loadRoom();
  return (
    <main className="mx-auto flex min-h-svh max-w-2xl flex-col gap-6 p-8 pb-32 md:max-w-3xl lg:max-w-4xl">
      <AppHeader />
      <RoomView {...room} />
    </main>
  );
}
