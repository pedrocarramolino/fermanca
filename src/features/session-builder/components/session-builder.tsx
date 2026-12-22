"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Save, UserPlus, Users } from "lucide-react";
import { Card } from "@/components/ui/card";
import { formatDurationShort } from "@/core/domain/duration";
import type { Category, CustomCategory } from "@/core/domain/category";
import type { Template } from "@/core/domain/template";
import { useSessionDraft } from "@/features/session-builder/hooks/use-session-draft";
import { SlideToStart } from "@/features/session-builder/components/slide-to-start";
import { AddBlockForm } from "@/features/session-builder/components/add-block-form";
import { BlockList } from "@/features/session-builder/components/block-list";
import { TemplateList } from "@/features/session-builder/components/template-list";
import { SaveTemplateDialog } from "@/features/session-builder/components/save-template-dialog";
import { InviteFriendDialog } from "@/features/session-invites/components/invite-friend-dialog";
import { InviteGroupDialog } from "@/features/groups/components/invite-group-dialog";
import {
  saveAsNewTemplate,
  startSession,
  updateTemplateBlocks,
} from "@/features/session-builder/application/actions";

export function SessionBuilder({
  initialCategories,
  initialTemplates,
}: {
  initialCategories: Category[];
  initialTemplates: Template[];
}) {
  const t = useTranslations("SessionBuilder");
  const [categories, setCategories] = useState(initialCategories);
  const [templates, setTemplates] = useState(initialTemplates);
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [inviteDialogOpen, setInviteDialogOpen] = useState(false);
  const [inviteGroupDialogOpen, setInviteGroupDialogOpen] = useState(false);
  const [isStarting, startStarting] = useTransition();
  const [isSavingChanges, startSavingChanges] = useTransition();

  const draft = useSessionDraft();
  const loadedTemplate = templates.find((t) => t.id === draft.loadedTemplateId) ?? null;

  function handleUseTemplate(template: Template) {
    draft.loadTemplate(
      template.id,
      template.blocks.map((block) => ({
        categoryId: block.categoryId,
        name: block.name,
        durationSeconds: block.durationSeconds,
        color: block.color,
      })),
    );
  }

  function handleTemplateDeleted(templateId: string) {
    setTemplates((prev) => prev.filter((t) => t.id !== templateId));
    if (draft.loadedTemplateId === templateId) draft.clear();
  }

  function handleTemplateRenamed(updated: Template) {
    setTemplates((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
  }

  function handleCategoryUpdated(updated: CustomCategory) {
    setCategories((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
  }

  function handleCategoryDeleted(categoryId: string) {
    setCategories((prev) => prev.filter((c) => c.id !== categoryId));
  }

  async function handleSaveAsNew(name: string) {
    const template = await saveAsNewTemplate(name, draft.blocksInput);
    setTemplates((prev) => [template, ...prev]);
  }

  function handleSaveChanges() {
    if (!loadedTemplate) return;
    startSavingChanges(async () => {
      const updated = await updateTemplateBlocks(
        loadedTemplate.id,
        loadedTemplate.name,
        draft.blocksInput,
      );
      setTemplates((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    });
  }

  function handleStart() {
    startStarting(async () => {
      await startSession(draft.loadedTemplateId, draft.blocksInput);
    });
  }

  // Marcas bajo la barra: el minuto en que empieza cada fase, y el final.
  const boundaries = draft.blocks.reduce<number[]>(
    (acc, block) => [...acc, acc[acc.length - 1]! + block.durationSeconds],
    [0],
  );

  return (
    // En pantallas anchas la sesión y las plantillas van lado a lado.
    <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:items-start">
      <Card className="gap-0 rounded-3xl p-4 sm:p-6">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-lg font-extrabold tracking-tight">{t("title")}</h2>
          <span
            key={draft.totalDurationSeconds}
            className="fm-pop-in text-[15px] font-extrabold tabular-nums"
            aria-label={`${t("totalDuration")} ${formatDurationShort(draft.totalDurationSeconds)}`}
          >
            {formatDurationShort(draft.totalDurationSeconds)}
          </span>
        </div>

        {/* Cronograma: cada fase ocupa lo que dura. */}
        {draft.blocks.length > 0 && (
          <div className="mt-4" aria-hidden>
            <div className="flex h-3.5 gap-1">
              {draft.blocks.map((block) => (
                <span
                  key={block.localId}
                  className="fm-seg-in rounded-full transition-[flex-grow] duration-300 ease-out"
                  style={{ backgroundColor: block.color, flexGrow: block.durationSeconds }}
                />
              ))}
            </div>
            <div className="text-muted-foreground relative mt-1.5 h-4 text-[11px] font-semibold tabular-nums">
              {boundaries.map((seconds, index) => {
                const left = (seconds / Math.max(1, draft.totalDurationSeconds)) * 100;
                return (
                  <span
                    key={index}
                    className="absolute top-0 transition-[left,transform] duration-300 ease-out"
                    style={{
                      left: `${left}%`,
                      transform:
                        index === 0
                          ? undefined
                          : index === boundaries.length - 1
                            ? "translateX(-100%)"
                            : "translateX(-50%)",
                    }}
                  >
                    {Math.round(seconds / 60)}′
                  </span>
                );
              })}
            </div>
          </div>
        )}

        <div className="mt-3">
          <BlockList
            blocks={draft.blocks}
            onReorder={draft.reorder}
            onRemove={draft.removeBlock}
            onDurationChange={draft.setBlockDuration}
          />
        </div>

        <div className="mt-4">
          <AddBlockForm
            categories={categories}
            onCategoryCreated={(category) => setCategories((prev) => [...prev, category])}
            onCategoryUpdated={handleCategoryUpdated}
            onCategoryDeleted={handleCategoryDeleted}
            onAdd={draft.addBlock}
          />
        </div>

        <div className="mt-5">
          <SlideToStart
            label={t("start")}
            pendingLabel={t("starting")}
            pending={isStarting}
            disabled={draft.blocks.length === 0}
            onConfirm={handleStart}
          />
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {loadedTemplate ? (
            <Button
              type="button"
              variant="outline"
              className="col-span-2 rounded-full sm:col-span-4"
              disabled={isSavingChanges || draft.blocks.length === 0}
              onClick={handleSaveChanges}
            >
              <span className="truncate">
                {isSavingChanges ? t("saving") : t("saveChangesTo", { name: loadedTemplate.name })}
              </span>
            </Button>
          ) : null}
          <Button
            type="button"
            variant="outline"
            className="col-span-2 rounded-full"
            disabled={draft.blocks.length === 0}
            onClick={() => setSaveDialogOpen(true)}
          >
            <Save className="size-4" aria-hidden />
            {t("saveAsTemplate")}
          </Button>
          <Button
            type="button"
            variant="outline"
            className="rounded-full"
            disabled={draft.blocks.length === 0}
            onClick={() => setInviteDialogOpen(true)}
          >
            <UserPlus className="size-4" aria-hidden />
            {t("inviteFriendShort")}
          </Button>
          <Button
            type="button"
            variant="outline"
            className="rounded-full"
            disabled={draft.blocks.length === 0}
            onClick={() => setInviteGroupDialogOpen(true)}
          >
            <Users className="size-4" aria-hidden />
            {t("inviteGroupShort")}
          </Button>
        </div>
      </Card>

      <section aria-labelledby="saved-templates-title" className="flex flex-col gap-3">
        <h2 id="saved-templates-title" className="text-lg font-extrabold tracking-tight">
          {t("savedTemplates")}
        </h2>
        <TemplateList
          templates={templates}
          activeTemplateId={draft.loadedTemplateId}
          onUse={handleUseTemplate}
          onDeleted={handleTemplateDeleted}
          onRenamed={handleTemplateRenamed}
        />
      </section>

      <SaveTemplateDialog
        open={saveDialogOpen}
        onOpenChange={setSaveDialogOpen}
        onSave={handleSaveAsNew}
        title={t("saveAsTemplate")}
      />

      <InviteFriendDialog
        open={inviteDialogOpen}
        onOpenChange={setInviteDialogOpen}
        templateId={draft.loadedTemplateId}
        blocks={draft.blocksInput}
      />

      <InviteGroupDialog
        open={inviteGroupDialogOpen}
        onOpenChange={setInviteGroupDialogOpen}
        templateId={draft.loadedTemplateId}
        blocks={draft.blocksInput}
      />
    </div>
  );
}
