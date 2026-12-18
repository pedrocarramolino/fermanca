import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { createServiceClient } from "@/core/infrastructure/supabase/service-client";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Unsubscribe");
  return { title: t("title"), robots: { index: false } };
}

async function unsubscribe(formData: FormData) {
  "use server";
  const token = String(formData.get("t") ?? "");
  if (!UUID.test(token)) redirect("/baja?estado=error");
  const { data, error } = await createServiceClient().rpc("unsubscribe_emails", {
    p_token: token,
  });
  redirect(error || !data ? "/baja?estado=error" : "/baja?estado=hecho");
}

/** Página de baja de los correos de Fermança, enlazada al pie de cada uno.
 * Pública: se llega desde el correo, con o sin sesión iniciada. */
export default async function UnsubscribePage({
  searchParams,
}: {
  searchParams: Promise<{ t?: string; estado?: string }>;
}) {
  const [t, params] = await Promise.all([getTranslations("Unsubscribe"), searchParams]);
  const state = params.estado === "hecho" ? "done" : params.estado === "error" ? "error" : null;
  const token = params.t && UUID.test(params.t) ? params.t : null;

  return (
    <main className="mx-auto flex min-h-svh max-w-md flex-col items-center justify-center gap-5 p-8 text-center">
      <h1 className="text-2xl font-extrabold tracking-tight">
        {state === "done" ? t("doneTitle") : t("title")}
      </h1>
      <p className="text-muted-foreground text-balance">
        {state === "done" ? t("doneText") : state === "error" || !token ? t("error") : t("text")}
      </p>
      {!state && token && (
        <form action={unsubscribe} className="w-full">
          <input type="hidden" name="t" value={token} />
          <Button type="submit" size="lg" className="h-12 w-full text-base">
            {t("confirm")}
          </Button>
        </form>
      )}
      <Button variant="ghost" render={<Link href="/" />} nativeButton={false}>
        {t("goHome")}
      </Button>
    </main>
  );
}
