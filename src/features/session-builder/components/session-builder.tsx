"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Save, UserPlus, Users } from "lucide-react";
import { Card } from "@/components/ui/card";
import { formatDurationShort } from "@/core/domain/duration";
import type { Category, CustomCategory } from "@/core/domain/category";
import { soloBlockName, type Solo } from "@/core/domain/probespiel";
import type { Template } from "@/core/domain/template";
import { useSessionDraft } from "@/features/session-builder/hooks/use-session-draft";
import { SlideToStart } from "@/features/session-builder/components/slide-to-start";
import { AddBlockForm } from "@/features/session-builder/components/add-block-form";
import { BlockList } from "@/features/session-builder/components/block-list";
import { TemplateList } from "@/features/session-builder/components/template-list";
import { SaveTemplateDialog } from "@/features/session-builder/components/save-template-dialog";
import { SoloPickerDialog } from "@/features/probespiel/components/solo-picker-dialog";
import { InviteFriendDialog } from "@/features/session-invites/components/invite-friend-dialog";
import { InviteGroupDialog } from "@/features/groups/components/invite-group-dialog";
import {
  saveAsNewTemplate,
  startSession,
  updateTemplateBlocks,
} from "@/features/session-builder/application/actions";

/** Una fase por solo, como las que se añaden a mano (ver AddBlockForm). */
const SOLO_BLOCK_SECONDS = 10 * 60;

function soloBlock(solo: Solo, categories: Category[]) {
  const category =
    categories.find((c) => c.kind === "system" && c.slug === "repertoire") ?? categories[0];
  if (!category) return null;
  return {
    categoryId: category.id,
    name: soloBlockName(solo),
    durationSeconds: SOLO_BLOCK_SECONDS,
    color: category.color,
    soloId: solo.id,
  };
}

/** Hueco mínimo entre dos marcas, en % de la barra: lo que ocupa "120′" en
 * el móvil más estrecho (unos 220 px de barra) y algo de aire. El final
 * pide más porque su marca se alinea a la derecha. */
const TICK_GAP_PERCENT = 15;
const TICK_GAP_END_PERCENT = 20;

/** Minutos que se escriben bajo la barra: siempre el principio y el final, y
 * entre medias los comienzos de fase que quepan. Con un descanso de 5 min
 * dos marcas caían casi en el mismo sitio y se montaban. */
function timelineTicks(durations: number[]): { seconds: number; percent: number }[] {
  const total = durations.reduce((sum, seconds) => sum + seconds, 0);
  if (total <= 0) return [];
  const ticks = [{ seconds: 0, percent: 0 }];
  let start = 0;
  for (const duration of durations) {
    const percent = (start / total) * 100;
    if (
      percent - ticks[ticks.length - 1]!.percent >= TICK_GAP_PERCENT &&
      100 - percent >= TICK_GAP_END_PERCENT
    ) {
      ticks.push({ seconds: start, percent });
    }
    start += duration;
  }
  return [...ticks, { seconds: total, percent: 100 }];
}

export function SessionBuilder({
  initialCategories,
  initialTemplates,
  solos = [],
  practiceSolos = [],
}: {
  initialCategories: Category[];
  initialTemplates: Template[];
  /** Los de Probespiel Room, para añadirlos como fase. */
  solos?: Solo[];
  /** Los que ya vienen puestos ("Practicar" desde un solo o un evento). */
  practiceSolos?: Solo[];
}) {
  const t = useTranslations("SessionBuilder");
  const [categories, setCategories] = useState(initialCategories);
  const [templates, setTemplates] = useState(initialTemplates);
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [inviteDialogOpen, setInviteDialogOpen] = useState(false);
  const [inviteGroupDialogOpen, setInviteGroupDialogOpen] = useState(false);
  const [isStarting, startStarting] = useTransition();
  const [isSavingChanges, startSavingChanges] = useTransition();

  const tProbespiel = useTranslations("Probespiel");
  const [soloPickerOpen, setSoloPickerOpen] = useState(false);
  const draft = useSessionDraft(
    practiceSolos.flatMap((solo) => {
      const block = soloBlock(solo, initialCategories);
      return block ? [{ ...block, localId: `solo-${solo.id}` }] : [];
    }),
  );
  const loadedTemplate = templates.find((t) => t.id === draft.loadedTemplateId) ?? null;

  function handleUseTemplate(template: Template) {
    draft.loadTemplate(
      template.id,
      template.blocks.map((block) => ({
        categoryId: block.categoryId,
        name: block.name,
        durationSeconds: block.durationSeconds,
        color: block.color,
        soloId: block.soloId,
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

  const ticks = timelineTicks(draft.blocks.map((block) => block.durationSeconds));

  return (
    // En pantallas anchas la sesión y las plantillas van lado a lado.
    <div
      id="sesion"
      className="flex scroll-mt-6 flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:items-start"
    >
      <Card className="gap-0 rounded-3xl p-4 sm:p-6">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-lg font-extrabold tracking-tight max-[359px]:text-base">
            {t("title")}
          </h2>
          <span
            key={draft.totalDurationSeconds}
            className="fm-pop-in shrink-0 text-[15px] font-extrabold whitespace-nowrap tabular-nums"
            aria-label={`${t("totalDuration")} ${formatDurationShort(draft.totalDurationSeconds)}`}
          >
            {formatDurationShort(draft.totalDurationSeconds)}
          </span>
        </div>

        {/* Cronograma: cada fase ocupa lo que dura. */}
        {draft.blocks.length > 0 && (
          <div className="mt-4" aria-hidden>
            <div className="flex h-3.5 gap-0.5 overflow-hidden rounded-full">
              {draft.blocks.map((block) => (
                <span
                  key={block.localId}
                  className="fm-seg-in basis-0 rounded-[3px] transition-[flex-grow] duration-300 ease-out"
                  style={{ backgroundColor: block.color, flexGrow: block.durationSeconds }}
                />
              ))}
            </div>
            <div className="text-muted-foreground relative mt-1.5 h-4 text-[11px] font-semibold tabular-nums">
              {ticks.map(({ seconds, percent }) => (
                <span
                  key={seconds}
                  data-tick
                  className="absolute top-0"
                  style={{
                    left: `${percent}%`,
                    transform: `translateX(${percent === 0 ? 0 : percent === 100 ? -100 : -50}%)`,
                  }}
                >
                  {Math.round(seconds / 60)}′
                </span>
              ))}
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
            onPickSolos={solos.length > 0 ? () => setSoloPickerOpen(true) : undefined}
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

      <SoloPickerDialog
        open={soloPickerOpen}
        onClose={() => setSoloPickerOpen(false)}
        title={tProbespiel("pickForSession")}
        solos={solos}
        onPick={(picked) => {
          for (const solo of picked) {
            const block = soloBlock(solo, categories);
            if (block) draft.addBlock(block);
          }
        }}
      />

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
