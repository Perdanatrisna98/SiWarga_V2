"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { deletePenggunaAction } from "@/lib/actions/pengguna";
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

export function DeletePenggunaButton({
  id,
  name,
  role,
  returnTo = "users",
  trigger,
}: {
  id: number;
  name: string;
  role: string;
  returnTo?: "users" | "rt" | "rw";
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
            aria-label={`Hapus akun ${name}`}
            title="Hapus"
            className="text-zinc-500 hover:bg-red-50 hover:text-red-600"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        )}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Hapus akun pengguna?</AlertDialogTitle>
          <AlertDialogDescription>
            Akun <span className="font-medium text-zinc-900">{name}</span> akan
            dihapus permanen dan tidak dapat digunakan lagi untuk masuk.
            {role === "warga"
              ? " Data warga yang tertaut dapat ikut dihapus sesuai pilihan di bawah."
              : ""}
          </AlertDialogDescription>
        </AlertDialogHeader>

        <form action={deletePenggunaAction} className="space-y-4">
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="return_to" value={returnTo} />

          {role === "warga" && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-left">
              <label className="flex items-start gap-2.5 text-xs text-amber-900">
                <input
                  type="checkbox"
                  name="delete_warga"
                  value="1"
                  defaultChecked
                  className="mt-0.5 h-4 w-4 rounded border-amber-300 text-red-600 focus:ring-2 focus:ring-red-500"
                />
                <span>
                  <span className="font-semibold">
                    Hapus juga data warga terkait
                  </span>
                  <span className="mt-0.5 block text-amber-800">
                    Jika tidak dicentang, akun dihapus tetapi data warga tetap
                    tersimpan tanpa akun.
                  </span>
                </span>
              </label>
            </div>
          )}

          <AlertDialogFooter>
            <AlertDialogCancel type="button">Batal</AlertDialogCancel>
            <Button type="submit" variant="destructive">
              <Trash2 className="h-4 w-4" />
              Hapus
            </Button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}
