import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, BellRing, ChevronRight, Flag } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { getCurrentUserSettings } from "@/core/infrastructure/supabase/current-user";
import { getMyProfile } from "@/features/community/application/actions";
import { SettingsForm } from "@/features/settings/components/settings-form";
import { DeleteAccountCard } from "@/features/settings/components/delete-account-card";
import { BlockedUsersCard } from "@/features/moderation/components/blocked-users-card";
import { countOpenReports, listBlockedUsers } from "@/features/moderation/application/actions";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Settings");
  return { title: t("title") };
}

export default async function SettingsPage() {
  const [settings, profile, blockedUsers] = await Promise.all([
    getCurrentUserSettings(),
    getMyProfile(),
    listBlockedUsers(),
  ]);
  const [t, tCommon, tReports, tRetention, openReports] = await Promise.all([
    getTranslations("Settings"),
    getTranslations("Common"),
    getTranslations("Reports"),
    getTranslations("Retention"),
    profile.isAdmin ? countOpenReports() : Promise.resolve(null),
  ]);

  return (
    <main className="mx-auto flex min-h-svh max-w-2xl flex-col gap-6 p-8 pb-32 md:max-w-3xl lg:max-w-4xl">
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={t("back")}
          render={<Link href="/" />}
          nativeButton={false}
        >
          <ArrowLeft className="size-4" />
        </Button>
        <h1 className="text-lg font-medium">{t("title")}</h1>
      </div>

      <SettingsForm initialSettings={settings} />

      <BlockedUsersCard initialBlocked={blockedUsers} />

      {openReports !== null && (
        <Link
          href="/community/reports"
          className="border-border hover:bg-muted flex items-center gap-3 rounded-xl border p-4 text-sm transition-colors"
        >
          <Flag className="size-4 shrink-0" aria-hidden />
          <span className="flex-1 font-medium">{tReports("settingsLink")}</span>
          <span className="text-muted-foreground">
            {tReports("openCount", { count: openReports })}
          </span>
          <ChevronRight className="text-muted-foreground size-4" aria-hidden />
        </Link>
      )}

      {profile.isAdmin && (
        <Link
          href="/community/retention"
          className="border-border hover:bg-muted flex items-center gap-3 rounded-xl border p-4 text-sm transition-colors"
        >
          <BellRing className="size-4 shrink-0" aria-hidden />
          <span className="flex-1 font-medium">{tRetention("settingsLink")}</span>
          <ChevronRight className="text-muted-foreground size-4" aria-hidden />
        </Link>
      )}

      <DeleteAccountCard username={profile.username} />

      <p className="text-muted-foreground text-center text-xs">
        {tCommon("footerCredit", { year: new Date().getFullYear() })}
      </p>
    </main>
  );
}
