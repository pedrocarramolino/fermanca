"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { AnimatedItem, AnimatedList } from "@/components/ui/animated-list";
import { LIST_ROW } from "@/components/ui/list-row";
import { cn } from "@/lib/utils";
import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { acceptFriendRequest, removeFriendship } from "@/features/community/application/actions";
import type { PendingRequest } from "@/features/community/application/actions";
import { UserSafetyControls } from "@/features/moderation/components/user-safety";

export function PendingRequestsList({
  requests,
  onAccepted,
  onRemoved,
}: {
  requests: PendingRequest[];
  onAccepted: (friendshipId: string) => void;
  onRemoved: (friendshipId: string) => void;
}) {
  const t = useTranslations("Community.pending");
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  if (requests.length === 0) return null;

  return (
    <div className="flex flex-col gap-2">
      <h2 className="text-lg font-extrabold tracking-tight">{t("title")}</h2>
      <AnimatedList>
        {requests.map((request, index) => (
          <AnimatedItem key={request.friendshipId} index={index}>
            <div className={cn(LIST_ROW, "flex items-center justify-between gap-3")}>
              <span className="min-w-0 flex-1 truncate font-medium">{request.fromUsername}</span>
              <div className="flex shrink-0 items-center gap-2">
                <Button
                  type="button"
                  size="icon-sm"
                  aria-label={t("accept")}
                  disabled={isPending}
                  onClick={() =>
                    startTransition(async () => {
                      await acceptFriendRequest(request.friendshipId);
                      onAccepted(request.friendshipId);
                      // El nuevo amigo (y su progreso) solo existen en los
                      // datos del servidor — un refresh trae esa parte que el
                      // estado local del cliente no puede rellenar solo.
                      router.refresh();
                    })
                  }
                >
                  <Check className="size-4" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  aria-label={t("reject")}
                  disabled={isPending}
                  onClick={() =>
                    startTransition(async () => {
                      await removeFriendship(request.friendshipId);
                      onRemoved(request.friendshipId);
                    })
                  }
                >
                  <X className="size-4" />
                </Button>
                {/* Bloquear ya borra la solicitud (ver cutTiesBetween). */}
                <UserSafetyControls
                  target={{ ownerId: request.fromOwnerId, username: request.fromUsername }}
                  context="friend_request"
                  onBlocked={() => onRemoved(request.friendshipId)}
                />
              </div>
            </div>
          </AnimatedItem>
        ))}
      </AnimatedList>
    </div>
  );
}
