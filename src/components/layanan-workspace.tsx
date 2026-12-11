import { FileText } from "lucide-react";
import { createPengajuanSuratAction } from "@/lib/actions/layanan";
import {
  SURAT_TYPE_LABEL,
  type PengajuanSurat,
  type SuratType,
} from "@/lib/layanan-types";
import type { Role } from "@/lib/roles";
import { FadeIn } from "@/components/motion";
import { QueryToast } from "@/components/query-toast";
import { SuratApplicationsTabs } from "@/components/surat-applications-tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Props = {
  role: Role;
  name: string;
  regionLabel: string;
  applications: PengajuanSurat[];
  notice?: string;
  userId: number;
};

const NOTICE: Record<
  string,
  { text: string; tone: "success" | "error" | "warning" | "info" }
> = {
  created: {
    text: "Pengajuan surat berhasil dikirim kepada pengurus.",
    tone: "success",
  },
  updated: {
    text: "Status pengajuan surat berhasil diperbarui.",
    tone: "success",
  },
  "profile-required": {
    text: "Lengkapi data profil warga sebelum mengajukan surat.",
    tone: "warning",
  },
  "approval-order": {
    text: "Persetujuan harus mengikuti urutan RT lalu RW.",
    tone: "warning",
  },
  "signature-required": {
    text: "Gambar atau pilih tanda tangan sebelum menyetujui surat.",
    tone: "warning",
  },
  "already-approved": {
    text: "Surat sudah ditandatangani pada tahap jabatan Anda.",
    tone: "warning",
  },
  "already-final": {
    text: "Proses surat ini sudah selesai.",
    tone: "warning",
  },
  "missing-region": {
    text: "Wilayah akun pengurus belum diatur. Hubungi admin.",
    tone: "warning",
  },
  "not-found": {
    text: "Pengajuan tidak ditemukan di wilayah tugas Anda.",
    tone: "error",
  },
  invalid: {
    text: "Periksa kembali isian formulir.",
    tone: "warning",
  },
};

export function LayananWorkspace({
  role,
  name,
  regionLabel,
  applications,
  notice,
  userId,
}: Props) {
  const citizen = role === "warga";
  const staff = !citizen;
  const noticeData = notice ? NOTICE[notice] : null;
  const newApplicationForm = (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6 border-b border-zinc-200 pb-5">
        <Badge variant="default">Pengajuan baru</Badge>
        <h2 className="mt-3 text-xl font-semibold tracking-tight text-zinc-950">Ajukan surat baru</h2>
        <p className="mt-1 text-sm text-zinc-500">Data diri mengikuti profil. Pengajuan diperiksa RT lalu RW.</p>
      </div>
      <form action={createPengajuanSuratAction} className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="type">Jenis surat</Label>
          <select id="type" name="type" required defaultValue="pengantar" className="h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-900 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20">
            {(Object.entries(SURAT_TYPE_LABEL) as [SuratType, string][]).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="title">Judul pengajuan</Label>
          <Input id="title" name="title" required minLength={4} maxLength={160} placeholder="Contoh: Pengantar pembuatan SKCK" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="purpose">Keperluan</Label>
          <textarea id="purpose" name="purpose" required minLength={5} maxLength={500} rows={3} placeholder="Surat ini diperlukan untuk..." className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="description">Keterangan tambahan (opsional)</Label>
          <textarea id="description" name="description" maxLength={3000} rows={3} placeholder="Informasi tambahan untuk pengurus" className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 sm:col-span-2">
          <p className="text-xs text-zinc-500">Pastikan judul dan keperluan surat sudah benar.</p>
          <Button type="submit"><FileText className="h-4 w-4" />Kirim pengajuan</Button>
        </div>
      </form>
    </div>
  );

  return (
    <div className="space-y-6">
      {noticeData && (
        <QueryToast message={noticeData.text} tone={noticeData.tone} />
      )}

      <FadeIn>
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-zinc-200 pb-5">
          <div>
            <div className="flex items-center gap-2">
              <Badge variant="default">Layanan surat digital</Badge>
              <Badge variant="outline" className="text-zinc-600">
                {regionLabel}
              </Badge>
            </div>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-zinc-950">
              Layanan surat digital
            </h1>
            <p className="mt-1 max-w-xl text-sm text-zinc-500">
              {citizen
                ? "Ajukan surat dan pantau proses persetujuannya secara digital."
                : `Tinjau dan proses pengajuan surat warga di wilayah ${regionLabel}.`}
            </p>
          </div>
          {staff && (
            <Badge variant="secondary" className="px-3 py-1.5">
              Petugas: {name}
            </Badge>
          )}
        </div>
      </FadeIn>

      <section>
        <SuratApplicationsTabs
          applications={applications}
          role={role}
          staff={staff}
          userId={userId}
          newApplicationForm={citizen ? newApplicationForm : null}
        />
      </section>
    </div>
  );
}
