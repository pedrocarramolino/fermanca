"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatDurationShort } from "@/core/domain/duration";
import { templateTotalDurationSeconds, type Template } from "@/core/domain/template";
import { deleteTemplate, renameTemplate } from "@/features/session-builder/application/actions";
import { SaveTemplateDialog } from "@/features/session-builder/components/save-template-dialog";

export function TemplateList({
  templates,
  onUse,
  onDeleted,
  onRenamed,
  activeTemplateId,
}: {
  templates: Template[];
  activeTemplateId: string | null;
  onUse: (template: Template) => void;
  onDeleted: (templateId: string) => void;
  onRenamed: (template: Template) => void;
}) {
  const t = useTranslations("TemplateList");
  const [isPending, startTransition] = useTransition();
  const [renamingTemplate, setRenamingTemplate] = useState<Template | null>(null);
  const [deletingTemplate, setDeletingTemplate] = useState<Template | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  async function handleRename(name: string) {
    if (!renamingTemplate) return;
    const updated = await renameTemplate(renamingTemplate.id, name);
    onRenamed(updated);
  }

  function handleConfirmDelete() {
    if (!deletingTemplate) return;
    const deletedId = deletingTemplate.id;
    startTransition(async () => {
      try {
        await deleteTemplate(deletedId);
        onDeleted(deletedId);
        setDeletingTemplate(null);
        setDeleteError(null);
      } catch {
        setDeleteError(t("deleteError"));
      }
    });
  }

  if (templates.length === 0) {
    return (
      <p className="border-foreground/15 text-muted-foreground rounded-2xl border border-dashed p-5 text-center text-sm">
        {t("empty")}
      </p>
    );
  }

  return (
    <>
      {/* Tarjetas en fila que se deslizan de lado: tocar una la carga en la
          sesión de arriba. La barrita de colores es la mezcla de sus fases. */}
      <ul className="-mx-8 flex snap-x snap-mandatory scroll-px-8 [scrollbar-width:none] gap-3 overflow-x-auto px-8 pt-1 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 lg:grid-cols-1">
        {templates.map((template, index) => {
          const total = templateTotalDurationSeconds(template);
          const active = template.id === activeTemplateId;
          return (
            <li
              key={template.id}
              data-active={active || undefined}
              style={{ "--i": Math.min(index, 6) } as React.CSSProperties}
              className="fm-stagger bg-card/70 ring-foreground/8 data-[active]:ring-primary relative flex w-44 shrink-0 snap-start flex-col rounded-3xl p-3.5 ring-1 backdrop-blur-xl transition-shadow data-[active]:ring-2 sm:w-auto"
            >
              <div className="flex h-1.5 gap-0.5 overflow-hidden rounded-full" aria-hidden>
                {template.blocks.map((block, index) => (
                  <span
                    key={index}
                    style={{ backgroundColor: block.color, flexGrow: block.durationSeconds }}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={() => onUse(template)}
                className="focus-visible:ring-ring/50 mt-2.5 flex flex-col text-left after:absolute after:inset-0 after:rounded-3xl focus-visible:outline-none after:focus-visible:ring-3"
              >
                <span className="line-clamp-2 text-sm leading-snug font-extrabold">
                  {template.name}
                </span>
                <span className="text-muted-foreground mt-0.5 text-xs font-semibold">
                  {t("blocksCount", { count: template.blocks.length })} ·{" "}
                  {formatDurationShort(total)}
                </span>
              </button>
              <div className="relative mt-auto -mb-1 flex justify-end gap-0.5 pt-2">
                <Button
                  type="button"
                  size="icon-xs"
                  variant="ghost"
                  aria-label={t("rename", { name: template.name })}
                  onClick={() => setRenamingTemplate(template)}
                >
                  <Pencil className="size-3.5" />
                </Button>
                <Button
                  type="button"
                  size="icon-xs"
                  variant="ghost"
                  aria-label={t("delete", { name: template.name })}
                  disabled={isPending}
                  onClick={() => setDeletingTemplate(template)}
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            </li>
          );
        })}
      </ul>

      <SaveTemplateDialog
        key={renamingTemplate?.id ?? "none"}
        open={renamingTemplate !== null}
        onOpenChange={(open) => {
          if (!open) setRenamingTemplate(null);
        }}
        defaultName={renamingTemplate?.name ?? ""}
        title={t("renameTitle")}
        saveLabel={t("renameSave")}
        savingLabel={t("renaming")}
        onSave={handleRename}
      />

      <Dialog
        open={deletingTemplate !== null}
        onOpenChange={(open) => {
          if (!open) {
            setDeletingTemplate(null);
            setDeleteError(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {t("deleteConfirmTitle", { name: deletingTemplate?.name ?? "" })}
            </DialogTitle>
            <DialogDescription>{deleteError ?? t("deleteConfirmDescription")}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="destructive"
              disabled={isPending}
              onClick={handleConfirmDelete}
            >
              {isPending ? t("deleting") : t("deleteConfirmCta")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
