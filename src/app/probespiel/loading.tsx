import { AppHeader } from "@/components/app-header";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <main className="mx-auto flex min-h-svh max-w-2xl flex-col gap-6 p-8 pb-32 md:max-w-3xl lg:max-w-4xl">
      <AppHeader />
      <Skeleton className="h-11 w-56 rounded-2xl" />
      <div className="grid gap-6 lg:grid-cols-2">
        <Skeleton className="-mx-4 h-107 rounded-[2rem] sm:mx-0" />
        <Skeleton className="-mx-4 h-90 rounded-[2rem] sm:mx-0" />
      </div>
    </main>
  );
}
