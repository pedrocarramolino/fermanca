import { AppHeader } from "@/components/app-header";
import { Skeleton } from "@/components/ui/skeleton";

/** Esqueleto de Inicio: saludo, los tres widgets de la semana y la sesión. */
export default function Loading() {
  return (
    <main className="mx-auto flex min-h-svh max-w-4xl flex-col gap-8 p-8 pb-32 lg:max-w-5xl xl:max-w-6xl 2xl:max-w-7xl">
      <AppHeader />
      <div className="flex flex-col gap-2">
        <Skeleton className="h-9 w-64" />
        <Skeleton className="h-5 w-48" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Skeleton className="row-span-2 h-56 rounded-3xl" />
        <Skeleton className="h-[106px] rounded-3xl" />
        <Skeleton className="h-[106px] rounded-3xl" />
      </div>
      <Skeleton className="h-96 rounded-3xl" />
    </main>
  );
}
