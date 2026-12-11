"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Check,
  MoreHorizontal,
  Pencil,
  Trash2,
  Users,
} from "lucide-react";
import { deletePenggunaAction } from "@/lib/actions/pengguna";
import { deleteWargaAction } from "@/lib/actions/warga";
import { approveWargaEditRequestAction } from "@/lib/actions/warga-profile";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function WargaRowActions({
  id,
  name,
  editHref,
  familyHref,
  canManage,
  canApproveEdit,
}: {
  id: number;
  name: string;
  editHref: string;
  familyHref?: string;
  canManage: boolean;
  canApproveEdit: boolean;
}) {
  const [deleteOpen, setDeleteOpen] = useState(false);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Aksi untuk ${name}`}
            className="text-zinc-500 hover:text-zinc-950"
          >
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {familyHref && (
            <DropdownMenuItem asChild>
              <Link href={familyHref}>
                <Users className="h-4 w-4 text-zinc-500" />
                Lihat keluarga
              </Link>
            </DropdownMenuItem>
          )}
          {canApproveEdit && (
            <DropdownMenuItem asChild>
              <form action={approveWargaEditRequestAction} className="w-full">
                <input type="hidden" name="id" value={id} />
                <button
                  type="submit"
                  className="flex w-full items-center gap-2 text-left text-emerald-700"
                >
                  <Check className="h-4 w-4" />
                  Setujui perubahan
                </button>
              </form>
            </DropdownMenuItem>
          )}
          {canManage && (
            <DropdownMenuItem asChild>
              <Link href={editHref}>
                <Pencil className="h-4 w-4 text-zinc-500" />
                Edit data
              </Link>
            </DropdownMenuItem>
          )}
          {canManage && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onSelect={() => setDeleteOpen(true)}
                className="text-red-600 focus:bg-red-50 focus:text-red-700"
              >
                <Trash2 className="h-4 w-4" />
                Hapus warga
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus data warga?</AlertDialogTitle>
            <AlertDialogDescription>
              Data <span className="font-medium text-zinc-900">{name}</span>{" "}
              akan dihapus permanen dan tidak dapat dikembalikan.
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
    </>
  );
}

export function PenggunaRowActions({
  id,
  name,
  role,
  editHref,
  returnTo = "users",
  canDelete,
}: {
  id: number;
  name: string;
  role: string;
  editHref: string;
  returnTo?: "users" | "rt" | "rw";
  canDelete: boolean;
}) {
  const [deleteOpen, setDeleteOpen] = useState(false);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Aksi untuk ${name}`}
            className="text-zinc-500 hover:text-zinc-950"
          >
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem asChild>
            <Link href={editHref}>
              <Pencil className="h-4 w-4 text-zinc-500" />
              Edit akun
            </Link>
          </DropdownMenuItem>
          {canDelete && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onSelect={() => setDeleteOpen(true)}
                className="text-red-600 focus:bg-red-50 focus:text-red-700"
              >
                <Trash2 className="h-4 w-4" />
                Hapus akun
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus akun pengguna?</AlertDialogTitle>
            <AlertDialogDescription>
              Akun <span className="font-medium text-zinc-900">{name}</span>{" "}
              akan dihapus permanen dan tidak dapat digunakan lagi untuk masuk.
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
    </>
  );
}
