import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { FadeIn } from "@/components/motion";
import { PenggunaForm } from "@/components/pengguna-form";
import { PenggunaAkunForm } from "@/components/pengguna-akun-form";
import { requireUserManager } from "@/lib/pengguna-access";
import { isRole } from "@/lib/roles";

export const metadata: Metadata = {
  title: "Tambah Pengguna",
};

export async function TambahPengurusPage({
  params,
  searchParams,
  fixedRole,
}: {
  params: Promise<{ role: string }>;
  searchParams: Promise<{ role?: string | string[] }>;
  fixedRole?: "rt" | "rw";
}) {
  const { role } = await params;
  await requireUserManager(role);
  const selectedRole = (await searchParams).role;
  const defaultRole = fixedRole ?? (isRole(selectedRole) && ["rt", "rw"].includes(selectedRole) ? selectedRole : "rt");

  return (
    <div className="space-y-6">
      <FadeIn>
        <Link
          href={`/dashboard/${role}/${defaultRole}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition-colors hover:text-blue-600"
        >
          <Icon name="chevronLeft" className="h-4 w-4" />
          Kembali ke Data {defaultRole.toUpperCase()}
        </Link>

        <div className="mt-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-blue-600">
            Manajemen Pengguna
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Tambah Pengurus
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Buat akun pengurus {defaultRole.toUpperCase()} dan tentukan wilayah aksesnya. Kolom
            bertanda <span className="text-rose-500">*</span> wajib diisi.
          </p>
        </div>
      </FadeIn>

      <PenggunaForm
        mode="create"
        defaultRole={defaultRole}
        cancelHref={`/dashboard/${role}/${defaultRole}`}
      />
    </div>
  );
}

export default async function TambahPenggunaPage({
  params,
}: {
  params: Promise<{ role: string }>;
}) {
  const { role } = await params;
  await requireUserManager(role);

  return (
    <div className="space-y-6">
      <FadeIn>
        <Link href={`/dashboard/${role}/pengguna`} className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition-colors hover:text-blue-600">
          <Icon name="chevronLeft" className="h-4 w-4" /> Kembali ke Data User
        </Link>
        <div className="mt-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-blue-600">Data User</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Tambah Pengguna</h1>
          <p className="mt-1 text-sm text-slate-500">Isi nama, email, password, dan role. Akun RT/RW akan muncul di daftar masing-masing untuk dilengkapi nanti.</p>
        </div>
      </FadeIn>
      <PenggunaAkunForm cancelHref={`/dashboard/${role}/pengguna`} />
    </div>
  );
}
