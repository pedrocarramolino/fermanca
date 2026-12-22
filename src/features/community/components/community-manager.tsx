"use client";

import { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { ChevronRight, Users, UsersRound, type LucideIcon } from "lucide-react";
import { AnimatedNumber } from "@/components/ui/animated-number";
import { LIST_ROW, LIST_ROW_PRESSABLE } from "@/components/ui/list-row";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { InviteCodeCard } from "@/features/community/components/invite-code-card";
import { AddFriendForm } from "@/features/community/components/add-friend-form";
import { PendingRequestsList } from "@/features/community/components/pending-requests-list";
import type { PendingRequest } from "@/features/community/application/actions";

export function CommunityManager({
  inviteCode,
  initialPendingRequests,
  friendCount,
  groupCount,
}: {
  inviteCode: string;
  initialPendingRequests: PendingRequest[];
  friendCount: number;
  groupCount: number;
}) {
  const t = useTranslations("Community");
  const [pendingRequests, setPendingRequests] = useState(initialPendingRequests);

  return (
    <div className="flex flex-col gap-6">
      <InviteCodeCard inviteCode={inviteCode} />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t("addFriendTitle")}</CardTitle>
        </CardHeader>
        <CardContent>
          <AddFriendForm />
        </CardContent>
      </Card>

      <PendingRequestsList
        requests={pendingRequests}
        onAccepted={(id) => setPendingRequests((prev) => prev.filter((r) => r.friendshipId !== id))}
        onRemoved={(id) => setPendingRequests((prev) => prev.filter((r) => r.friendshipId !== id))}
      />

      {/* Página propia en vez de diálogo: ver community/friends/page.tsx —
          el detalle de un amigo (con su propio <Dialog>) quedaba anidado
          dentro de este diálogo "Amigos", y ese anidamiento de diálogos de
          base-ui rompía el contenido del más interno. */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        <CommunityTile
          href="/community/friends"
          icon={Users}
          label={t("friends.title")}
          count={friendCount}
        />
        <CommunityTile
          href="/community/groups"
          icon={UsersRound}
          label={t("groups.title")}
          count={groupCount}
          index={1}
        />
      </div>
    </div>
  );
}

function CommunityTile({
  href,
  icon: Icon,
  label,
  count,
  index = 0,
}: {
  href: string;
  icon: LucideIcon;
  label: string;
  count: number;
  index?: number;
}) {
  return (
    <Link
      href={href}
      className={cn(LIST_ROW, LIST_ROW_PRESSABLE, "fm-stagger flex flex-col gap-3 rounded-3xl p-4")}
      style={{ "--i": index } as React.CSSProperties}
    >
      <span className="flex items-center justify-between">
        <span className="bg-primary/12 text-primary grid size-10 place-items-center rounded-xl">
          <Icon className="size-5" aria-hidden />
        </span>
        <ChevronRight className="text-muted-foreground size-5" aria-hidden />
      </span>
      <span>
        <span className="block text-3xl leading-tight font-extrabold tracking-tight">
          <AnimatedNumber text={String(count)} />
        </span>
        <span className="text-muted-foreground text-sm font-bold">{label}</span>
      </span>
    </Link>
  );
}
