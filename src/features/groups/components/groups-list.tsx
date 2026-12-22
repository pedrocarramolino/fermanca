"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { EmptyState } from "@/components/ui/empty-state";
import { LIST_ROW, LIST_ROW_PRESSABLE } from "@/components/ui/list-row";
import { cn } from "@/lib/utils";
import { ChevronRight, GraduationCap, Plus, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CreateGroupDialog } from "@/features/groups/components/create-group-dialog";
import { JoinGroupDialog } from "@/features/groups/components/join-group-dialog";
import type { MyGroup } from "@/features/groups/application/actions";

export function GroupsList({ initialGroups }: { initialGroups: MyGroup[] }) {
  const t = useTranslations("Groups");
  const router = useRouter();
  const [groups, setGroups] = useState(initialGroups);
  const [createOpen, setCreateOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" onClick={() => setCreateOpen(true)}>
          <Plus className="size-4" />
          {t("createGroup")}
        </Button>
        <Button type="button" variant="outline" onClick={() => setJoinOpen(true)}>
          {t("joinGroup")}
        </Button>
      </div>

      {groups.length === 0 ? (
        <EmptyState icon={Users} text={t("empty")} />
      ) : (
        <ul className="flex flex-col gap-2">
          {groups.map((group, index) => (
            <li
              key={group.id}
              className="fm-stagger"
              style={{ "--i": index } as React.CSSProperties}
            >
              <Link
                href={`/community/groups/${group.id}`}
                className={cn(
                  LIST_ROW,
                  LIST_ROW_PRESSABLE,
                  "flex items-center justify-between gap-3",
                )}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="bg-primary/12 text-primary grid size-11 shrink-0 place-items-center rounded-xl">
                    {group.kind === "admin" ? (
                      <GraduationCap className="size-5" aria-hidden />
                    ) : (
                      <Users className="size-5" aria-hidden />
                    )}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate font-bold">{group.name}</span>
                    <span className="text-muted-foreground block text-xs font-semibold">
                      {t("memberCount", { count: group.memberCount })}
                    </span>
                  </span>
                </div>
                <ChevronRight className="text-muted-foreground size-5 shrink-0" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      )}

      <CreateGroupDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreated={(group) => setGroups((prev) => [group, ...prev])}
      />
      <JoinGroupDialog
        open={joinOpen}
        onOpenChange={setJoinOpen}
        onJoined={() => router.refresh()}
      />
    </div>
  );
}
