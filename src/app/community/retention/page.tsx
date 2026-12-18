import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { getRetentionStats } from "@/features/retention/application/actions";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Retention");
  return { title: t("title") };
}

function percent(part: number, total: number): string {
  return total > 0 ? `${Math.round((part / total) * 100)} %` : "—";
}

/** Solo para administradores: si los avisos para volver a practicar
 * funcionan. Para cualquier otra persona la página no existe. */
export default async function RetentionPage() {
  const [t, stats] = await Promise.all([getTranslations("Retention"), getRetentionStats()]);
  if (!stats) notFound();

  const totals = stats.rows.reduce(
    (sum, row) => ({
      sent: sum.sent + row.sent,
      opened: sum.opened + row.opened,
      returned: sum.returned + row.returned,
    }),
    { sent: 0, opened: 0, returned: 0 },
  );

  return (
    <main className="mx-auto flex min-h-svh max-w-2xl flex-col gap-6 p-8 pb-32 md:max-w-3xl">
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={t("back")}
          render={<Link href="/settings" />}
          nativeButton={false}
        >
          <ArrowLeft className="size-4" />
        </Button>
        <h1 className="text-lg font-medium">{t("title")}</h1>
      </div>

      <p className="text-muted-foreground text-sm">{t("intro")}</p>

      <div className="overflow-x-auto rounded-2xl border">
        <table className="w-full text-sm">
          <thead className="bg-muted/60 text-left">
            <tr>
              <th className="p-3 font-semibold">{t("notice")}</th>
              <th className="p-3 text-right font-semibold">{t("sent")}</th>
              <th className="p-3 text-right font-semibold">{t("opened")}</th>
              <th className="p-3 text-right font-semibold">{t("returned")}</th>
            </tr>
          </thead>
          <tbody>
            {stats.rows.length === 0 && (
              <tr>
                <td colSpan={4} className="text-muted-foreground p-4 text-center">
                  {t("empty")}
                </td>
              </tr>
            )}
            {stats.rows.map((row) => (
              <tr key={`${row.channel}-${row.stage}`} className="border-t">
                <td className="p-3">
                  {t(`stage${row.stage}` as "stage0")}
                  <span className="text-muted-foreground">
                    {" "}
                    · {t(row.channel === "email" ? "email" : "push")}
                  </span>
                </td>
                <td className="p-3 text-right tabular-nums">{row.sent}</td>
                <td className="p-3 text-right tabular-nums">
                  {row.opened}{" "}
                  <span className="text-muted-foreground">({percent(row.opened, row.sent)})</span>
                </td>
                <td className="p-3 text-right tabular-nums">
                  {row.returned}{" "}
                  <span className="text-muted-foreground">({percent(row.returned, row.sent)})</span>
                </td>
              </tr>
            ))}
            {stats.rows.length > 1 && (
              <tr className="bg-muted/40 border-t font-semibold">
                <td className="p-3">{t("total")}</td>
                <td className="p-3 text-right tabular-nums">{totals.sent}</td>
                <td className="p-3 text-right tabular-nums">
                  {percent(totals.opened, totals.sent)}
                </td>
                <td className="p-3 text-right tabular-nums">
                  {percent(totals.returned, totals.sent)}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <p className="text-muted-foreground text-sm">
        {t("streakOpens", { count: stats.streakOpens })}
      </p>
      <p className="text-muted-foreground text-xs">{t("footnote")}</p>
    </main>
  );
}
