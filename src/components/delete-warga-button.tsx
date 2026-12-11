"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { deleteWargaAction } from "@/lib/actions/warga";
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

export function DeleteWargaButton({
  id,
  name,
  trigger,
}: {
  id: number;
  name: string;
  trigger?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        {trigger ?? (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Hapus data ${name}`}
            title="Hapus"
            className="text-zinc-500 hover:bg-red-50 hover:text-red-600"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        )}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Hapus data warga?</AlertDialogTitle>
          <AlertDialogDescription>
            Data <span className="font-medium text-zinc-900">{name}</span> akan
            dihapus permanen dan tidak dapat dikembalikan.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Batal</AlertDialogCancel>
          <form action={deleteWargaAction}>
            <input type="hidden" name="id" value={id} />
            <Button type="submit" variant="destructive">
              <Trash2 className="h-4 w-4" />
              Hapus
            </Button>
          </form>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
