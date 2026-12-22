"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Check, Music, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { CategoryDialog } from "@/features/session-builder/components/category-dialog";
import { deleteCustomCategory } from "@/features/session-builder/application/actions";
import { categoryDisplayName, type Category, type CustomCategory } from "@/core/domain/category";
import { cn } from "@/lib/utils";

/** Una fase nueva entra con estos minutos; luego se ajusta con − / +. */
const NEW_BLOCK_MINUTES = 10;

/**
 * Añadir fases con un toque: una ficha por categoría ("+ Escalas"). Antes
 * era un desplegable, un deslizador de minutos y un botón Añadir; ahora los
 * minutos se ajustan en la propia fase (ver SortableBlockItem). Las
 * categorías propias se editan o borran con el modo "Editar".
 */
/** Con más categorías que estas, el resto se guarda tras "N más": si no, las
 * fichas llenaban media pantalla. */
const VISIBLE_CATEGORIES = 8;

const CHIP =
  "focus-visible:ring-ring/50 flex h-9 max-w-full items-center gap-1.5 rounded-full border px-3 text-[13px] font-bold transition-[transform,background-color] focus-visible:ring-3 focus-visible:outline-none active:scale-95";

export function AddBlockForm({
  categories,
  onCategoryCreated,
  onCategoryUpdated,
  onCategoryDeleted,
  onAdd,
  onPickSolos,
}: {
  categories: Category[];
  onCategoryCreated: (category: CustomCategory) => void;
  onCategoryUpdated: (category: CustomCategory) => void;
  onCategoryDeleted: (categoryId: string) => void;
  onAdd: (input: {
    categoryId: string;
    name: string;
    durationSeconds: number;
    color: string;
  }) => void;
  /** Solo si tiene solos en Probespiel Room. */
  onPickSolos?: () => void;
}) {
  const tProbespiel = useTranslations("Probespiel");
  const t = useTranslations("AddBlockForm");
  const tCategories = useTranslations("Categories");
  const [managing, setManaging] = useState(false);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CustomCategory | null>(null);
  const [deletingCategory, setDeletingCategory] = useState<CustomCategory | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, startDeleting] = useTransition();
  const hasCustom = categories.some((category) => category.kind === "custom");
  const [showAll, setShowAll] = useState(false);
  // Las propias primero: quien se ha creado una es porque la usa.
  const ordered = [
    ...categories.filter((category) => category.kind === "custom"),
    ...categories.filter((category) => category.kind !== "custom"),
  ];
  // Esconder una sola no ahorra sitio: su ficha ocupa lo mismo que "1 más".
  const collapsed = !showAll && !managing && ordered.length > VISIBLE_CATEGORIES + 1;
  const visible = collapsed ? ordered.slice(0, VISIBLE_CATEGORIES) : ordered;

  function addBlockOf(category: Category) {
    onAdd({
      categoryId: category.id,
      name: categoryDisplayName(category, tCategories),
      durationSeconds: NEW_BLOCK_MINUTES * 60,
      color: category.color,
    });
  }

  function handleCategoryCreated(category: CustomCategory) {
    onCategoryCreated(category);
    addBlockOf(category);
  }

  function handleCategoryUpdated(category: CustomCategory) {
    onCategoryUpdated(category);
  }

  function handleConfirmDelete() {
    if (!deletingCategory) return;
    const deletedId = deletingCategory.id;
    startDeleting(async () => {
      setDeleteError(null);
      try {
        const result = await deleteCustomCategory(deletedId);
        if (!result.ok) {
          setDeleteError(t("deleteInUse"));
          return;
        }
        onCategoryDeleted(deletedId);
        setDeletingCategory(null);
      } catch {
        setDeleteError(t("deleteError"));
      }
    });
  }
  return (
    <div className="flex flex-wrap gap-2">
      {visible.map((category) => {
        const name = categoryDisplayName(category, tCategories);
        if (managing && category.kind === "custom") {
          return (
            <span
              key={category.id}
              className="fm-pop-in border-foreground/15 bg-card flex h-9 max-w-full items-center gap-1 rounded-full border pr-1 pl-3 text-[13px] font-bold"
            >
              <span
                className="size-2 shrink-0 rounded-full"
                style={{ backgroundColor: category.color }}
                aria-hidden
              />
              <span className="truncate">{name}</span>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label={t("editCategory")}
                onClick={() => setEditingCategory(category)}
              >
                <Pencil className="size-3.5" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label={t("deleteCategory")}
                onClick={() => {
                  setDeleteError(null);
                  setDeletingCategory(category);
                }}
              >
                <Trash2 className="size-3.5" />
              </Button>
            </span>
          );
        }
        return (
          <button
            key={category.id}
            type="button"
            disabled={managing}
            aria-label={t("addCategory", { name })}
            onClick={() => addBlockOf(category)}
            className={cn(
              CHIP,
              "border-foreground/15 text-foreground/80 hover:bg-foreground/5 border-dashed disabled:opacity-40",
            )}
          >
            <span
              className="size-2 shrink-0 rounded-full"
              style={{ backgroundColor: category.color }}
              aria-hidden
            />
            <span className="truncate">+ {name}</span>
          </button>
        );
      })}
      {collapsed && (
        <button
          type="button"
          onClick={() => setShowAll(true)}
          className={cn(CHIP, "bg-foreground/6 text-foreground/80 border-transparent")}
        >
          {t("showMore", { count: ordered.length - VISIBLE_CATEGORIES })}
        </button>
      )}
      {!managing && onPickSolos && (
        <button
          type="button"
          onClick={onPickSolos}
          className={cn(CHIP, "bg-primary/12 text-primary border-transparent")}
        >
          <Music className="size-3.5" aria-hidden />
          {tProbespiel("addToSession")}
        </button>
      )}
      {!managing && (
        <button
          type="button"
          onClick={() => setCreateDialogOpen(true)}
          className={cn(CHIP, "border-primary/40 text-primary hover:bg-primary/5 border-dashed")}
        >
          <Plus className="size-3.5" aria-hidden />
          {t("newCategoryShort")}
        </button>
      )}
      {hasCustom && (
        <button
          type="button"
          aria-pressed={managing}
          onClick={() => setManaging((value) => !value)}
          className={cn(
            CHIP,
            managing
              ? "bg-foreground text-background border-transparent"
              : "text-muted-foreground hover:bg-foreground/5 border-transparent",
          )}
        >
          {managing ? (
            <Check className="size-3.5" aria-hidden />
          ) : (
            <Pencil className="size-3.5" aria-hidden />
          )}
          {managing ? t("manageDone") : t("manage")}
        </button>
      )}

      <CategoryDialog
        key={editingCategory?.id ?? "new"}
        open={createDialogOpen || editingCategory !== null}
        onOpenChange={(open) => {
          if (!open) {
            setCreateDialogOpen(false);
            setEditingCategory(null);
          }
        }}
        category={editingCategory}
        onSaved={editingCategory ? handleCategoryUpdated : handleCategoryCreated}
      />

      <Dialog
        open={deletingCategory !== null}
        onOpenChange={(open) => {
          if (!open) {
            setDeletingCategory(null);
            setDeleteError(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {t("deleteConfirmTitle", { name: deletingCategory?.name ?? "" })}
            </DialogTitle>
            <DialogDescription>{deleteError ?? t("deleteConfirmDescription")}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="destructive"
              disabled={isDeleting}
              onClick={handleConfirmDelete}
            >
              {isDeleting ? t("deleting") : t("deleteConfirmCta")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
