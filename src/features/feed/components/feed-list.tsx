"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { Newspaper } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AnimatedItem, AnimatedList } from "@/components/ui/animated-list";
import { EmptyState } from "@/components/ui/empty-state";
import { FeedItem } from "@/features/feed/components/feed-item";
import { WeeklyGoalFeedItem } from "@/features/feed/components/weekly-goal-feed-item";
import type { FeedEntry } from "@/features/feed/application/actions";

export function FeedList({
  initialEntries,
  currentUserId,
}: {
  initialEntries: FeedEntry[];
  currentUserId: string;
}) {
  const t = useTranslations("Feed");
  const tEmpty = useTranslations("EmptyState");
  const [entries, setEntries] = useState(initialEntries);

  function handleRemoved(id: string) {
    setEntries((prev) => prev.filter((entry) => entry.share.id !== id));
  }

  /** Tras bloquear a alguien desaparece todo lo suyo, no solo la
   * publicación desde la que se le bloqueó. */
  function handleAuthorBlocked(ownerId: string) {
    setEntries((prev) => prev.filter((entry) => entry.share.ownerId !== ownerId));
  }

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl leading-tight font-extrabold tracking-tight">{t("title")}</h1>
      {entries.length === 0 ? (
        <EmptyState
          icon={Newspaper}
          text={t("empty")}
          action={
            <Button
              render={<Link href="/community" />}
              nativeButton={false}
              className="h-10 rounded-full px-5"
            >
              {tEmpty("findFriends")}
            </Button>
          }
        />
      ) : (
        <AnimatedList className="-mb-4 [&>li>div]:pb-4">
          {entries.map((entry, index) => (
            <AnimatedItem key={entry.share.id} index={index}>
              {entry.kind === "session" ? (
                <FeedItem
                  share={entry.share}
                  isOwn={entry.share.ownerId === currentUserId}
                  onRemoved={handleRemoved}
                  onAuthorBlocked={handleAuthorBlocked}
                />
              ) : (
                <WeeklyGoalFeedItem
                  share={entry.share}
                  isOwn={entry.share.ownerId === currentUserId}
                  onRemoved={handleRemoved}
                  onAuthorBlocked={handleAuthorBlocked}
                />
              )}
            </AnimatedItem>
          ))}
        </AnimatedList>
      )}
    </div>
  );
}
