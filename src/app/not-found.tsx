import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Compass } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export default async function NotFound() {
  const t = await getTranslations("NotFound");
  return (
    <main className="mx-auto flex min-h-svh max-w-md flex-col justify-center gap-5 p-8 text-center">
      <h1 className="text-2xl font-extrabold tracking-tight">{t("title")}</h1>
      <EmptyState
        icon={Compass}
        text={t("description")}
        action={
          <Button
            render={<Link href="/" />}
            nativeButton={false}
            className="h-10 rounded-full px-5"
          >
            {t("cta")}
          </Button>
        }
      />
    </main>
  );
}
