"use client";

import { useTranslations } from "next-intl";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type { ProbespielEvent } from "@/core/domain/probespiel";
import { saveEvent } from "@/features/probespiel/application/actions";
import { Field, field, FormDialog } from "@/features/probespiel/components/form-dialog";

export function EventDialog({
  open,
  onClose,
  editing,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  editing?: ProbespielEvent;
  onCreated?: (id: string) => void;
}) {
  const t = useTranslations("Probespiel");
  const types = t.raw("eventTypes") as string[];
  return (
    <FormDialog
      open={open}
      onClose={onClose}
      title={editing ? t("eventForm.editTitle") : t("eventForm.newTitle")}
      onSubmit={async (data) => {
        const id = await saveEvent(
          {
            name: field(data, "name"),
            type: field(data, "type"),
            date: field(data, "date"),
            time: field(data, "time"),
            place: field(data, "place"),
            notes: field(data, "notes"),
            notify: data.get("notify") === "on",
          },
          editing?.id,
        );
        if (!editing) onCreated?.(id);
      }}
    >
      <Field id="event-name" label={t("eventForm.name")}>
        <Input
          id="event-name"
          name="name"
          required
          pattern=".*\S.*"
          maxLength={120}
          placeholder={t("eventForm.namePlaceholder")}
          defaultValue={editing?.name}
          className="h-11 px-3"
        />
      </Field>
      <Field id="event-type" label={t("eventForm.type")}>
        <Input
          id="event-type"
          name="type"
          list="event-types"
          maxLength={60}
          placeholder={types[0]}
          defaultValue={editing?.type ?? ""}
          className="h-11 px-3"
        />
        <datalist id="event-types">
          {types.map((type) => (
            <option key={type} value={type} />
          ))}
        </datalist>
      </Field>
      <div className="grid grid-cols-[minmax(0,3fr)_minmax(0,2fr)] gap-3">
        <Field id="event-date" label={t("eventForm.date")}>
          <Input
            id="event-date"
            name="date"
            type="date"
            defaultValue={editing?.date ?? ""}
            className="h-11 px-3"
          />
        </Field>
        <Field id="event-time" label={t("eventForm.time")}>
          <Input
            id="event-time"
            name="time"
            type="time"
            defaultValue={editing?.time ?? ""}
            className="h-11 px-3"
          />
        </Field>
      </div>
      <div className="border-input flex min-h-12 items-center justify-between gap-4 rounded-lg border px-3 py-2.5">
        <Label htmlFor="event-notify" className="leading-snug">
          {t("notices.toggle")}
        </Label>
        <Switch id="event-notify" name="notify" defaultChecked={editing?.notify ?? true} />
      </div>
      <Field id="event-place" label={t("eventForm.place")}>
        <Input
          id="event-place"
          name="place"
          autoCapitalize="words"
          maxLength={200}
          defaultValue={editing?.place ?? ""}
          className="h-11 px-3"
        />
      </Field>
      <Field id="event-notes" label={t("notesOptional")}>
        <Textarea
          className="px-3 py-2.5"
          id="event-notes"
          name="notes"
          maxLength={5000}
          defaultValue={editing?.notes ?? ""}
        />
      </Field>
    </FormDialog>
  );
}
