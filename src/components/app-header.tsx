import Link from "next/link";
import { Bell, CircleUserRound, Newspaper, Settings } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { AnnouncementsQuickView } from "@/features/community/components/announcements-quick-view";
import { AppLogo } from "@/components/app-logo";

export async function AppHeader() {
  const [t, tNav] = await Promise.all([getTranslations("Common"), getTranslations("Nav")]);

  return (
    <header className="glass:bg-[color-mix(in_oklch,var(--background)_calc(var(--glass-alpha-light,70%)_-_20%),transparent)] glass:[backdrop-filter:blur(var(--glass-blur,40px))_saturate(1.7)_url(#liquid-glass-distortion)] glass:[-webkit-backdrop-filter:blur(var(--glass-blur,40px))_saturate(1.7)] glass:-mx-3 glass:rounded-2xl glass:px-3 glass:py-2 flex items-center justify-between">
      <span className="flex items-center gap-2 font-semibold tracking-tight">
        <AppLogo />
        {/* En los móviles más estrechos no cabe junto a los cinco iconos. */}
        <span className="max-[359px]:sr-only">{siteConfig.name}</span>
      </span>
      <div className="flex items-center gap-2 max-[419px]:gap-1">
        <Button
          variant="ghost"
          size="icon"
          aria-label={tNav("feed")}
          render={<Link href="/feed" />}
          nativeButton={false}
        >
          <Newspaper className="size-4" />
        </Button>
        <AnnouncementsQuickView />
        <Button
          variant="ghost"
          size="icon"
          aria-label={t("remindersAriaLabel")}
          render={<Link href="/reminders" />}
          nativeButton={false}
        >
          <Bell className="size-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label={t("profileAriaLabel")}
          render={<Link href="/profile" />}
          nativeButton={false}
        >
          <CircleUserRound className="size-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label={t("settingsAriaLabel")}
          render={<Link href="/settings" />}
          nativeButton={false}
        >
          <Settings className="size-4" />
        </Button>
      </div>
    </header>
  );
}
