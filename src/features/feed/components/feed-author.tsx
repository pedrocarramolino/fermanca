import { FeedAvatar } from "@/features/feed/components/feed-avatar";

/** Quién y cuándo. Compartido entre FeedItem (sesión) y WeeklyGoalFeedItem
 * (objetivo semanal). Un nombre largo se recorta: el botón de al lado
 * (quitar, denunciar) tiene que caber siempre. */
export function FeedAuthor({
  username,
  avatarUrl,
  date,
}: {
  username: string;
  avatarUrl: string | null;
  date: string;
}) {
  return (
    <div className="flex min-w-0 flex-1 items-center gap-3">
      <FeedAvatar username={username} avatarUrl={avatarUrl} />
      <div className="flex min-w-0 flex-col">
        <span className="truncate text-sm font-medium">@{username}</span>
        <span className="text-muted-foreground text-xs">{date}</span>
      </div>
    </div>
  );
}
