"use client";

import { useTranslations } from "next-intl";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { SOLO_STATUSES, type Solo, type SoloStatus } from "@/core/domain/probespiel";
import { saveSolo } from "@/features/probespiel/application/actions";
import { Field, field, FormDialog } from "@/features/probespiel/components/form-dialog";

export const NATIVE_SELECT =
  "border-input dark:bg-input/30 focus-visible:border-ring focus-visible:ring-ring/50 h-11 w-full min-w-0 rounded-lg border bg-transparent px-3 text-base outline-none focus-visible:ring-3 md:text-sm [&>option]:text-black";

export function SoloDialog({
  open,
  onClose,
  editing,
  eventId,
  composers,
}: {
  open: boolean;
  onClose: () => void;
  editing?: Solo;
  /** Al crearlo, se añade también a este evento. */
  eventId?: string;
  /** Los ya usados, para no escribirlos dos veces. */
  composers: string[];
}) {
  const t = useTranslations("Probespiel");
  return (
    <FormDialog
      open={open}
      onClose={onClose}
      title={editing ? t("soloForm.editTitle") : t("soloForm.newTitle")}
      onSubmit={(data) =>
        saveSolo(
          {
            title: field(data, "title"),
            composer: field(data, "composer"),
            section: field(data, "section"),
            notes: field(data, "notes"),
            status: field(data, "status") as SoloStatus,
          },
          { soloId: editing?.id, eventId },
        )
      }
    >
      <Field id="solo-title" label={t("soloForm.title")}>
        <Input
          id="solo-title"
          name="title"
          required
          pattern=".*\S.*"
          maxLength={200}
          placeholder={t("soloForm.titlePlaceholder")}
          defaultValue={editing?.title}
          className="h-11 px-3"
        />
      </Field>
      <Field id="solo-composer" label={t("soloForm.composer")}>
        <Input
          id="solo-composer"
          name="composer"
          list="solo-composers"
          autoCapitalize="words"
          maxLength={200}
          defaultValue={editing?.composer ?? ""}
          className="h-11 px-3"
        />
        <datalist id="solo-composers">
          {composers.map((composer) => (
            <option key={composer} value={composer} />
          ))}
        </datalist>
      </Field>
      <Field id="solo-section" label={t("soloForm.section")}>
        <Input
          id="solo-section"
          name="section"
          maxLength={200}
          placeholder={t("soloForm.sectionPlaceholder")}
          defaultValue={editing?.section ?? ""}
          className="h-11 px-3"
        />
      </Field>
      <Field id="solo-status" label={t("soloForm.status")}>
        <select
          id="solo-status"
          name="status"
          defaultValue={editing?.status ?? "pending"}
          className={NATIVE_SELECT}
        >
          {SOLO_STATUSES.map((status) => (
            <option key={status} value={status}>
              {t(`status.${status}`)}
            </option>
          ))}
        </select>
      </Field>
      <Field id="solo-notes" label={t("notesOptional")}>
        <Textarea
          className="px-3 py-2.5"
          id="solo-notes"
          name="notes"
          maxLength={10000}
          defaultValue={editing?.notes ?? ""}
        />
      </Field>
    </FormDialog>
  );
}
