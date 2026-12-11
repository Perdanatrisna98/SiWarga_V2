"use client";

import { useState } from "react";
import { Trash2, X } from "lucide-react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

type ConfirmActionButtonProps = {
  action: (formData: FormData) => void | Promise<void>;
  id: number;
  title: string;
  description: string;
  confirmLabel?: string;
  triggerLabel?: string;
  icon?: "trash" | "x";
};

export function ConfirmActionButton({
  action,
  id,
  title,
  description,
  confirmLabel = "Hapus",
  triggerLabel = "Hapus",
  icon = "trash",
}: ConfirmActionButtonProps) {
  const [open, setOpen] = useState(false);
  const IconComp = icon === "x" ? X : Trash2;

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={triggerLabel}
          title={triggerLabel}
          className="text-zinc-500 hover:bg-red-50 hover:text-red-600"
        >
          <IconComp className="h-4 w-4" />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Batal</AlertDialogCancel>
          <form action={action}>
            <input type="hidden" name="id" value={id} />
            <Button
              type="submit"
              variant="destructive"
              onClick={() => setOpen(false)}
            >
              <IconComp className="h-4 w-4" />
              {confirmLabel}
            </Button>
          </form>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
