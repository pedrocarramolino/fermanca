"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { Newspaper } from "lucide-react";
import { Button } from "@/components/ui/button";

/** El Feed es la única pantalla de la cabecera que también la lleva: ahí se
 * queda marcado, como la pestaña activa del dock. */
export function HeaderFeedLink() {
  const t = useTranslations("Nav");
  const active = usePathname().startsWith("/feed");

  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={t("feed")}
      aria-current={active ? "page" : undefined}
      className="aria-[current=page]:bg-primary/12 aria-[current=page]:text-primary rounded-full"
      render={<Link href="/feed" />}
      nativeButton={false}
    >
      <Newspaper className="size-4" />
    </Button>
  );
}
