import { revalidatePath } from "next/cache";

export function revalidateIuranPaths() {
  revalidatePath("/dashboard", "layout");
  revalidatePath("/dashboard/admin/iuran");
  revalidatePath("/dashboard/rt/iuran");
  revalidatePath("/dashboard/rw/iuran");
  revalidatePath("/dashboard/admin/iuran/jenis");
  revalidatePath("/dashboard/rt/iuran/jenis");
  revalidatePath("/dashboard/rw/iuran/jenis");
  revalidatePath("/dashboard/admin/keuangan");
  revalidatePath("/dashboard/rt/keuangan");
  revalidatePath("/dashboard/rw/keuangan");
  revalidatePath("/dashboard/warga/iuran");
  revalidatePath("/dashboard/admin");
  revalidatePath("/dashboard/rt");
  revalidatePath("/dashboard/rw");
  revalidatePath("/dashboard/warga");
}
