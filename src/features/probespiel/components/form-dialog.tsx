"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { reloadIfStaleVersion } from "@/lib/app-version";

/** Campo de texto de un FormData; "" si no está. */
export function field(data: FormData, name: string): string {
  const value = data.get(name);
  return typeof value === "string" ? value : "";
}

export function Field({
  id,
  label,
  children,
}: {
  id: string;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  );
}

/** El armazón de los diálogos de Probespiel Room: formulario, guardar,
 * error y, si se edita algo que se puede borrar, el botón de borrar. El
 * contenido se desmonta al cerrar, así que cada apertura empieza limpia. */
export function FormDialog({
  open,
  onClose,
  title,
  submitLabel,
  submitDisabled = false,
  onSubmit,
  onDelete,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  submitLabel?: string;
  submitDisabled?: boolean;
  onSubmit: (data: FormData) => Promise<void>;
  onDelete?: () => Promise<void>;
  children: React.ReactNode;
}) {
  const t = useTranslations("Probespiel");
  const [isPending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);

  function run(action: () => Promise<void>) {
    setFailed(false);
    startTransition(async () => {
      try {
        await action();
        onClose();
      } catch (error) {
        if (reloadIfStaleVersion(error)) return;
        setFailed(true);
      }
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next || isPending) return;
        setFailed(false);
        onClose();
      }}
    >
      <DialogContent>
        <form
          className="grid gap-4"
          autoComplete="off"
          onSubmit={(event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            run(() => onSubmit(data));
          }}
        >
          <DialogHeader>
            <DialogTitle className="pr-8 leading-snug">{title}</DialogTitle>
          </DialogHeader>
          {children}
          {failed && (
            <p role="alert" className="text-destructive text-sm">
              {t("saveError")}
            </p>
          )}
          <DialogFooter>
            {onDelete && (
              <Button
                type="button"
                variant="outline"
                disabled={isPending}
                className="h-11 rounded-full px-5 sm:mr-auto"
                onClick={() => run(onDelete)}
              >
                <Trash2 className="size-4" aria-hidden />
                {t("delete")}
              </Button>
            )}
            <Button
              type="submit"
              className="h-11 rounded-full px-6 font-bold"
              disabled={isPending || submitDisabled}
            >
              {isPending ? t("saving") : (submitLabel ?? t("save"))}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** "¿Seguro?" antes de borrar algo que se lleva más cosas por delante. */
export function ConfirmDialog({
  open,
  onClose,
  title,
  description,
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description: string;
  onConfirm: () => Promise<void>;
}) {
  const t = useTranslations("Probespiel");
  const [isPending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);
  return (
    <Dialog open={open} onOpenChange={(next) => !next && !isPending && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="pr-8 leading-snug break-words">{title}</DialogTitle>
          <DialogDescription>{failed ? t("saveError") : description}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            type="button"
            variant="destructive"
            disabled={isPending}
            className="h-11 rounded-full px-6"
            onClick={() =>
              startTransition(async () => {
                try {
                  await onConfirm();
                } catch (error) {
                  if (!reloadIfStaleVersion(error)) setFailed(true);
                }
              })
            }
          >
            {isPending ? t("deleting") : t("delete")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
