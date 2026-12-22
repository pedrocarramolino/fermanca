"use client";

import { useTranslations } from "next-intl";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { Solo, StudyEntry } from "@/core/domain/probespiel";
import { deleteStudy, saveStudy } from "@/features/probespiel/application/actions";
import { Field, field, FormDialog } from "@/features/probespiel/components/form-dialog";
import { NATIVE_SELECT } from "@/features/probespiel/components/solo-dialog";

/** datetime-local va en la hora del dispositivo y sin zona. Solo se llama
 * con el diálogo abierto, así que nunca se pinta en el servidor. */
function localDateTime(date: Date): string {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

/** Apuntar a mano un estudio hecho sin la app. */
export function StudyDialog({
  open,
  onClose,
  solos,
  editing,
}: {
  open: boolean;
  onClose: () => void;
  /** Uno solo si ya se sabe cuál es (desde su ficha). */
  solos: Solo[];
  editing?: Extract<StudyEntry, { source: "manual" }>;
}) {
  const t = useTranslations("Probespiel");
  const onlySolo = solos.length === 1 ? solos[0]! : null;
  return (
    <FormDialog
      open={open}
      onClose={onClose}
      title={editing ? t("studyForm.editTitle") : t("studyForm.newTitle")}
      onSubmit={(data) =>
        saveStudy(
          {
            soloId: field(data, "soloId"),
            at: new Date(field(data, "at")).toISOString(),
            minutes: Number(field(data, "minutes")) || null,
            notes: field(data, "notes"),
          },
          editing?.id,
        )
      }
      onDelete={editing ? () => deleteStudy(editing.id) : undefined}
    >
      <p className="text-muted-foreground text-sm">{t("studyForm.hint")}</p>
      {onlySolo ? (
        <p className="font-bold break-words">
          <input type="hidden" name="soloId" value={onlySolo.id} />
          {onlySolo.title}
        </p>
      ) : (
        <Field id="study-solo" label={t("studyForm.solo")}>
          <select id="study-solo" name="soloId" required className={NATIVE_SELECT}>
            {solos.map((solo) => (
              <option key={solo.id} value={solo.id}>
                {solo.composer ? `${solo.title} · ${solo.composer}` : solo.title}
              </option>
            ))}
          </select>
        </Field>
      )}
      {open && (
        <Field id="study-at" label={t("studyForm.at")}>
          <Input
            id="study-at"
            name="at"
            type="datetime-local"
            required
            defaultValue={localDateTime(editing?.at ?? new Date())}
            className="h-11 px-3"
          />
        </Field>
      )}
      <Field id="study-minutes" label={t("studyForm.minutes")}>
        <Input
          id="study-minutes"
          name="minutes"
          type="number"
          inputMode="numeric"
          min={1}
          max={1440}
          defaultValue={editing?.minutes ?? ""}
          className="h-11 w-28 px-3"
        />
      </Field>
      <Field id="study-notes" label={t("notesOptional")}>
        <Textarea
          className="px-3 py-2.5"
          id="study-notes"
          name="notes"
          maxLength={5000}
          placeholder={t("studyForm.notesPlaceholder")}
          defaultValue={editing?.notes ?? ""}
        />
      </Field>
    </FormDialog>
  );
}
