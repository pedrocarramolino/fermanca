"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useLocale, useTimeZone, useTranslations } from "next-intl";
import { History } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { INTL_TAG } from "@/lib/format-date";
import type { Locale } from "@/core/domain/user-settings";
import { Button } from "@/components/ui/button";
import { SessionHistoryItem } from "@/features/history/components/session-history-item";
import { loadMoreSessions } from "@/features/history/application/actions";
import { HISTORY_PAGE_SIZE } from "@/features/history/application/constants";
import type { Session } from "@/core/domain/session";

export function HistoryList({ initialSessions }: { initialSessions: Session[] }) {
  const t = useTranslations("History");
  const tEmpty = useTranslations("EmptyState");
  const locale = useLocale() as Locale;
  const timeZone = useTimeZone();
  const [sessions, setSessions] = useState(initialSessions);
  const [hasMore, setHasMore] = useState(initialSessions.length === HISTORY_PAGE_SIZE);
  const [isPending, startTransition] = useTransition();

  function handleLoadMore() {
    startTransition(async () => {
      const more = await loadMoreSessions(sessions.length);
      setSessions((prev) => [...prev, ...more]);
      setHasMore(more.length === HISTORY_PAGE_SIZE);
    });
  }

  // Cada fila se cierra sola al borrarse; aquí solo hace falta saberlo para
  // no dejar el título de un mes que se ha quedado sin sesiones.
  const [deletedIds, setDeletedIds] = useState<string[]>([]);
  const isDeleted = (session: Session) => deletedIds.includes(session.id);
  const monthFormat = new Intl.DateTimeFormat(INTL_TAG[locale], {
    month: "long",
    year: "numeric",
    timeZone,
  });
  const months: { label: string; sessions: Session[] }[] = [];
  for (const session of sessions) {
    const label = monthFormat.format(session.startedAt);
    const last = months[months.length - 1];
    if (last?.label === label) last.sessions.push(session);
    else months.push({ label, sessions: [session] });
  }

  if (sessions.every(isDeleted) && !hasMore) {
    return (
      <EmptyState
        icon={History}
        text={t("empty")}
        action={
          <Button
            render={<Link href="/" />}
            nativeButton={false}
            className="h-10 rounded-full px-5"
          >
            {tEmpty("practice")}
          </Button>
        }
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {months.map((month) => (
        <section key={month.label} className="flex flex-col gap-2.5">
          {!month.sessions.every(isDeleted) && (
            <h2 className="text-muted-foreground px-1 text-sm font-bold first-letter:uppercase">
              {month.label}
            </h2>
          )}
          <div className="-mb-2 flex flex-col">
            {month.sessions.map((session, index) => (
              <SessionHistoryItem
                key={session.id}
                session={session}
                index={index}
                onDeleted={(id) => setDeletedIds((prev) => [...prev, id])}
              />
            ))}
          </div>
        </section>
      ))}

      {hasMore && (
        <Button
          type="button"
          variant="outline"
          onClick={handleLoadMore}
          disabled={isPending}
          className="h-10 self-center rounded-full px-5"
        >
          {isPending ? t("loading") : t("loadMore")}
        </Button>
      )}
    </div>
  );
}
