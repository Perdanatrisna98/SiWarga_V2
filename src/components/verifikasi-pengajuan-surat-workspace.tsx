import { Check, Clock, FileText } from "lucide-react";
import { updatePengajuanSuratAction } from "@/lib/actions/layanan";
import {
  formatSuratDate,
  SURAT_TYPE_LABEL,
  type PengajuanSurat,
} from "@/lib/layanan";
import type { Role } from "@/lib/roles";
import {
  FadeIn,
  NumberTicker,
  Stagger,
  StaggerItem,
} from "@/components/motion";
import { QueryToast } from "@/components/query-toast";
import { SignatureCanvas } from "@/components/signature-canvas";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";

type Props = {
  role: Extract<Role, "rt" | "rw">;
  name: string;
  regionLabel: string;
  applications: PengajuanSurat[];
  notice?: string;
  userId: number;
};

const NOTICE: Record<
  string,
  { text: string; tone: "success" | "error" | "warning" }
> = {
  updated: {
    text: "Keputusan verifikasi berhasil disimpan.",
    tone: "success",
  },
  "approval-order": {
    text: "Pengajuan harus disetujui RT lalu RW.",
    tone: "warning",
  },
  "already-approved": {
    text: "Pengajuan ini sudah diputuskan pada tahap verifikasi Anda.",
    tone: "warning",
  },
  "already-final": {
    text: "Pengajuan ini sudah selesai diproses.",
    tone: "warning",
  },
  "missing-region": {
    text: "Wilayah akun belum diatur. Hubungi admin.",
    tone: "warning",
  },
  "not-found": {
    text: "Pengajuan tidak ditemukan di wilayah tugas Anda.",
    tone: "error",
  },
  invalid: { text: "Periksa kembali isian verifikasi.", tone: "warning" },
  "signature-required": {
    text: "Gambar atau pilih tanda tangan sebelum menyetujui surat.",
    tone: "warning",
  },
};

function VerificationCard({
  application,
  role,
  userId,
}: {
  application: PengajuanSurat;
  role: Props["role"];
  userId: number;
}) {
  const approver = role === "rt" ? "RT" : "RW";

  return (
    <Card className="flex h-full flex-col">
      <CardContent className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <Badge variant="default" className="gap-1.5">
            <FileText className="h-3.5 w-3.5" />
            {SURAT_TYPE_LABEL[application.type]}
          </Badge>
          <Badge variant="warning" className="gap-1.5">
            <Clock className="h-3.5 w-3.5" />
            Menunggu {approver}
          </Badge>
        </div>

        <h2 className="mt-4 text-lg font-semibold leading-snug text-zinc-950">
          {application.title}
        </h2>
        <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-zinc-600">
          {application.purpose}
        </p>
        {application.description && (
          <p className="mt-3 whitespace-pre-wrap break-words rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-xs leading-5 text-zinc-600">
            {application.description}
          </p>
        )}

        <dl className="mt-4 grid gap-3 rounded-lg border border-zinc-200 bg-zinc-50 p-4 text-xs sm:grid-cols-2">
          <div>
            <dt className="text-zinc-500">Pemohon</dt>
            <dd className="mt-1 font-medium text-zinc-950">
              {application.applicant_name}
            </dd>
          </div>
          <div>
            <dt className="text-zinc-500">Wilayah</dt>
            <dd className="mt-1 font-mono font-medium tabular-nums text-zinc-950">
              RT {application.rt} / RW {application.rw}
            </dd>
          </div>
          <div>
            <dt className="text-zinc-500">NIK</dt>
            <dd className="mt-1 font-mono font-medium tabular-nums text-zinc-950">
              {application.nik}
            </dd>
          </div>
          <div>
            <dt className="text-zinc-500">Alamat</dt>
            <dd className="mt-1 break-words font-medium text-zinc-950">
              {application.address}
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-zinc-500">Tanggal pengajuan</dt>
            <dd className="mt-1 font-mono font-medium tabular-nums text-zinc-950">
              {formatSuratDate(application.created_at)}
            </dd>
          </div>
        </dl>

        <div className="mt-4 flex items-center gap-2 text-xs text-zinc-500">
          <span className="font-medium text-emerald-700">
            RT{" "}
            {application.rt_approved_name
              ? `✓ ${application.rt_approved_name}`
              : "menunggu"}
          </span>
          <span aria-hidden="true">→</span>
          <span
            className={
              application.rw_approved_name
                ? "font-medium text-emerald-700"
                : "font-medium text-zinc-400"
            }
          >
            RW{" "}
            {application.rw_approved_name
              ? `✓ ${application.rw_approved_name}`
              : "menunggu"}
          </span>
        </div>

        <form
          action={updatePengajuanSuratAction}
          className="mt-5 space-y-3 border-t border-zinc-200 pt-4"
        >
          <input type="hidden" name="id" value={application.id} />
          {role === "rw" && (
            <p className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs text-blue-800">
              Nomor surat akan dibuat otomatis sesuai jenis surat dan wilayah.
            </p>
          )}
          <div className="space-y-1.5">
            <Label htmlFor={`officer-note-${application.id}`}>
              Catatan verifikasi (opsional)
            </Label>
            <textarea
              id={`officer-note-${application.id}`}
              name="officer_note"
              maxLength={3000}
              rows={2}
              defaultValue={application.officer_note ?? ""}
              placeholder="Catatan untuk pemohon…"
              className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <SignatureCanvas
            name="signature_data"
            label={approver}
            savedKey={`siwarga.surat.signature.${role}.${userId}`}
          />
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              name="decision"
              value="reject"
              type="submit"
              variant="outline"
              size="sm"
              className="border-red-200 text-red-700 hover:bg-red-50"
            >
              Tolak pengajuan
            </Button>
            <Button name="decision" value="approve" type="submit" size="sm">
              <Check className="h-4 w-4" />
              {role === "rw"
                ? "Setujui & terbitkan"
                : `Setujui sebagai ${approver}`}
            </Button>
          </div>
          {role === "rw" && (
            <p className="text-right text-[11px] leading-5 text-zinc-500">
              Persetujuan RW menerbitkan surat final beserta tanda tangan dan
              QR.
            </p>
          )}
        </form>
      </CardContent>
    </Card>
  );
}

export function VerifikasiPengajuanSuratWorkspace({
  role,
  name,
  regionLabel,
  applications,
  notice,
  userId,
}: Props) {
  const noticeData = notice ? NOTICE[notice] : null;
  const stage = role === "rt" ? "Pemeriksaan awal" : "Persetujuan wilayah RW";

  return (
    <div className="space-y-6">
      {noticeData && (
        <QueryToast message={noticeData.text} tone={noticeData.tone} />
      )}

      <FadeIn>
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-zinc-200 pb-5">
          <div>
            <div className="flex items-center gap-2">
              <Badge variant="default">Verifikasi surat</Badge>
              <Badge variant="outline" className="text-zinc-600">
                {regionLabel}
              </Badge>
            </div>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-zinc-950">
              Verifikasi pengajuan surat
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-zinc-500">
              Tinjau data pemohon dan putuskan pengajuan yang menunggu tahap
              Anda.
            </p>
          </div>
          <div className="rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-xs text-zinc-600">
            <span className="text-zinc-500">Petugas</span>
            <p className="mt-0.5 font-semibold text-zinc-950">
              {name} · {stage}
            </p>
          </div>
        </div>
      </FadeIn>

      <Card>
        <CardContent className="grid gap-4 p-5 sm:grid-cols-[1fr_auto] sm:items-center sm:p-6">
          <div>
            <h2 className="text-sm font-semibold text-zinc-950">
              Urutan verifikasi
            </h2>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs font-medium">
              <Badge variant={role === "rt" ? "default" : "success"}>RT</Badge>
              <span aria-hidden="true" className="text-zinc-300">
                →
              </span>
              <Badge variant={role === "rw" ? "default" : "secondary"}>
                RW &amp; penerbitan
              </Badge>
            </div>
          </div>
          <div className="rounded-xl border border-zinc-200 bg-zinc-50 px-5 py-3 text-right">
            <div className="text-2xl font-semibold text-zinc-950">
              <NumberTicker value={applications.length} />
            </div>
            <p className="text-xs text-zinc-500">Menunggu verifikasi Anda</p>
          </div>
        </CardContent>
      </Card>

      <section className="space-y-4">
        <div>
          <h2 className="text-base font-semibold text-zinc-950">
            Antrean verifikasi
          </h2>
          <p className="mt-0.5 text-xs text-zinc-500">
            Daftar otomatis dibatasi pada wilayah dan tahap tugas Anda.
          </p>
        </div>

        {applications.length ? (
          <Stagger className="grid items-stretch gap-4 xl:grid-cols-2">
            {applications.map((application) => (
              <StaggerItem key={application.id}>
                <VerificationCard
                  application={application}
                  role={role}
                  userId={userId}
                />
              </StaggerItem>
            ))}
          </Stagger>
        ) : (
          <Card className="border-dashed">
            <CardContent className="px-6 py-14 text-center">
              <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-emerald-50 text-emerald-700">
                <Check className="h-6 w-6" />
              </span>
              <h3 className="mt-4 text-sm font-semibold text-zinc-950">
                Tidak ada pengajuan yang menunggu
              </h3>
              <p className="mx-auto mt-1 max-w-md text-xs leading-5 text-zinc-500">
                Pengajuan baru akan muncul di sini setelah warga mengirimkannya
                atau tahap sebelumnya menyetujui.
              </p>
            </CardContent>
          </Card>
        )}
      </section>
    </div>
  );
}
