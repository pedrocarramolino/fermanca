"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { AnimatedItem, AnimatedList } from "@/components/ui/animated-list";
import { EmptyState } from "@/components/ui/empty-state";
import { LIST_ROW } from "@/components/ui/list-row";
import { cn } from "@/lib/utils";
import { AlarmClock, Trash2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { deleteReminder, setReminderEnabled } from "@/features/reminders/application/actions";
import type { DayOfWeek, Reminder } from "@/core/domain/reminder";

const DAY_KEYS: Record<DayOfWeek, string> = {
  0: "sun",
  1: "mon",
  2: "tue",
  3: "wed",
  4: "thu",
  5: "fri",
  6: "sat",
};
const ORDERED_DAYS: DayOfWeek[] = [1, 2, 3, 4, 5, 6, 0];

export function ReminderList({
  reminders,
  onDeleted,
  onToggled,
}: {
  reminders: Reminder[];
  onDeleted: (id: string) => void;
  onToggled: (id: string, enabled: boolean) => void;
}) {
  const t = useTranslations("Reminders");
  const [isPending, startTransition] = useTransition();
  const [deletingReminder, setDeletingReminder] = useState<Reminder | null>(null);

  function handleConfirmDelete() {
    if (!deletingReminder) return;
    const id = deletingReminder.id;
    startTransition(async () => {
      await deleteReminder(id);
      onDeleted(id);
      setDeletingReminder(null);
    });
  }

  if (reminders.length === 0) {
    return <EmptyState icon={AlarmClock} text={t("list.empty")} />;
  }

  return (
    <>
      <AnimatedList>
        {reminders.map((reminder, index) => (
          <AnimatedItem key={reminder.id} index={index}>
            <div className={cn(LIST_ROW, "flex flex-col gap-2.5")}>
              <div className="flex items-center justify-between gap-3">
                <span
                  data-off={!reminder.enabled || undefined}
                  className="text-3xl leading-none font-extrabold tracking-tight tabular-nums transition-opacity duration-300 data-[off]:opacity-40"
                >
                  {reminder.timeOfDay}
                </span>
                <div className="flex items-center gap-2">
                  <Switch
                    checked={reminder.enabled}
                    aria-label={reminder.timeOfDay}
                    disabled={isPending}
                    onCheckedChange={(checked: boolean) => {
                      onToggled(reminder.id, checked);
                      startTransition(() => setReminderEnabled(reminder.id, checked));
                    }}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    className="text-muted-foreground"
                    aria-label={t("list.delete")}
                    disabled={isPending}
                    onClick={() => setDeletingReminder(reminder)}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </div>
              <div
                data-off={!reminder.enabled || undefined}
                className="flex gap-1.5 transition-opacity duration-300 data-[off]:opacity-40"
              >
                {ORDERED_DAYS.map((day) => (
                  <span
                    key={day}
                    className={cn(
                      "grid size-7 place-items-center rounded-full text-xs font-bold",
                      reminder.daysOfWeek.includes(day)
                        ? "bg-primary text-primary-foreground"
                        : "bg-foreground/7 text-muted-foreground",
                    )}
                  >
                    {t(`day.${DAY_KEYS[day]}`)}
                  </span>
                ))}
              </div>
            </div>
          </AnimatedItem>
        ))}
      </AnimatedList>

      <Dialog
        open={deletingReminder !== null}
        onOpenChange={(open) => {
          if (!open) setDeletingReminder(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("list.deleteConfirmTitle")}</DialogTitle>
            <DialogDescription>{t("list.deleteConfirmDescription")}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="destructive"
              disabled={isPending}
              onClick={handleConfirmDelete}
            >
              {isPending ? t("list.deleting") : t("list.deleteConfirmCta")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
