"use client";

import * as React from "react";
import { ArrowLeft, Check, Clock3, FileText, Plus, Send, X } from "lucide-react";
import { updatePengajuanSuratAction } from "@/lib/actions/layanan";
import {
  formatSuratDate,
  SURAT_STATUS_LABEL,
  SURAT_TYPE_LABEL,
} from "@/lib/layanan-types";
import type { PengajuanSurat, SuratStatus } from "@/lib/layanan-types";
import type { Role } from "@/lib/roles";
import { AnimatedTabPill } from "@/components/motion";
import { SignatureCanvas } from "@/components/signature-canvas";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

const STATUS_BADGE_VARIANT: Record<
  SuratStatus,
  "warning" | "default" | "success" | "destructive"
> = {
  menunggu: "warning",
  diproses: "default",
  disetujui: "success",
  ditolak: "destructive",
};

function CitizenLetterProgress({ application }: { application: PengajuanSurat }) {
  const rejectedAtRt = application.status === "ditolak" && !application.rt_approved_at;
  const rejectedAtRw = application.status === "ditolak" && !!application.rt_approved_at;
  const stages = [
    {
      title: "Diajukan",
      detail: "Pengajuan diterima",
      date: application.created_at,
      state: "done" as const,
      icon: "send" as const,
    },
    {
      title: rejectedAtRt ? "Ditolak RT" : "Pemeriksaan RT",
      detail: application.rt_approved_name
        ? `Disetujui oleh ${application.rt_approved_name}`
        : rejectedAtRt
          ? "Pengajuan tidak disetujui"
          : application.status === "menunggu"
            ? "Sedang menunggu"
            : "Belum diproses",
      date: application.rt_approved_at,
      state: rejectedAtRt ? "rejected" as const : application.rt_approved_at ? "done" as const : application.status === "menunggu" ? "active" as const : "waiting" as const,
      icon: rejectedAtRt ? "reject" as const : application.rt_approved_at ? "check" as const : application.status === "menunggu" ? "clock" as const : null,
    },
    {
      title: rejectedAtRw ? "Ditolak RW" : "Persetujuan RW",
      detail: application.rw_approved_name
        ? `Disetujui oleh ${application.rw_approved_name}`
        : rejectedAtRw
          ? "Pengajuan tidak disetujui"
          : application.status === "diproses"
            ? "Sedang menunggu"
            : "Belum diproses",
      date: application.rw_approved_at,
      state: rejectedAtRw ? "rejected" as const : application.rw_approved_at ? "done" as const : application.status === "diproses" ? "active" as const : "waiting" as const,
      icon: rejectedAtRw ? "reject" as const : application.rw_approved_at ? "check" as const : application.status === "diproses" ? "clock" as const : null,
    },
  ];
  const progressWidth = application.status === "disetujui"
    ? "66.6667%"
    : application.status === "diproses" || rejectedAtRw
      ? "33.3333%"
      : "0%";
  const progressColor = application.status === "ditolak" ? "bg-red-500" : application.status === "disetujui" ? "bg-emerald-500" : "bg-blue-600";

  return (
    <section aria-label="Status proses surat" className="border-t border-zinc-100 pt-6">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-zinc-950">Status proses</h3>
          <p className="mt-1 text-xs text-zinc-500">Tahapan pemeriksaan surat dari RT hingga RW.</p>
        </div>
        <span className={cn("text-xs font-medium", application.status === "ditolak" ? "text-red-700" : application.status === "disetujui" ? "text-emerald-700" : "text-blue-700")}>
          {application.status === "menunggu" ? "Menunggu pemeriksaan RT" : application.status === "diproses" ? "Menunggu persetujuan RW" : application.status === "disetujui" ? "Surat telah diterbitkan" : "Pengajuan tidak disetujui"}
        </span>
      </div>
      <div role="group" aria-label={`Status surat: ${application.status}`} className="relative mt-6 grid grid-cols-3">
        <span aria-hidden="true" className="absolute left-[16.6667%] top-[17px] h-[3px] w-[66.6667%] rounded-full bg-zinc-200" />
        <span aria-hidden="true" className={cn("absolute left-[16.6667%] top-[17px] h-[3px] rounded-full transition-[width] duration-300 motion-reduce:transition-none", progressColor)} style={{ width: progressWidth }} />
        {stages.map((stage) => (
          <div key={stage.title} className="relative z-[1] flex min-w-0 flex-col items-center px-1 text-center">
            <span className={cn("mb-2.5 grid h-9 w-9 place-items-center rounded-full border-[3px] border-white transition-[background-color,color,box-shadow] duration-300 motion-reduce:transition-none", stage.state === "done" ? "bg-emerald-500 text-white shadow-[0_0_0_1px_#10b981]" : stage.state === "active" ? "bg-blue-600 text-white shadow-[0_0_0_4px_#eff6ff]" : stage.state === "rejected" ? "bg-red-500 text-white shadow-[0_0_0_4px_#fef2f2]" : "bg-zinc-100 text-zinc-400 shadow-[0_0_0_1px_#e4e4e7]")}>
              {stage.icon === "send" ? <Send className="h-4 w-4" /> : stage.icon === "check" ? <Check className="h-4 w-4" /> : stage.icon === "clock" ? <Clock3 className="h-4 w-4" /> : stage.icon === "reject" ? <X className="h-4 w-4" /> : <span className="h-1.5 w-1.5 rounded-full bg-current" />}
            </span>
            <p className={cn("mb-1 text-xs font-semibold leading-5 sm:text-[13px]", stage.state === "done" ? "text-emerald-700" : stage.state === "active" ? "text-blue-700" : stage.state === "rejected" ? "text-red-700" : "text-zinc-400")}>{stage.title}</p>
            <span className="max-w-[130px] text-[11px] leading-[1.5] text-zinc-500">{stage.detail}</span>
            {stage.date && <span className="mt-1.5 text-[10px] leading-4 text-zinc-400">{formatSuratDate(stage.date)}</span>}
          </div>
        ))}
      </div>
    </section>
  );
}

function CitizenApplicationCard({
  application,
}: {
  application: PengajuanSurat;
}) {
  return (
    <article className="overflow-hidden rounded-2xl border border-zinc-200 bg-white">
      <header className="border-b border-zinc-200 bg-white p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white/90 px-3 py-1.5 text-xs font-medium text-blue-800">
            <FileText className="h-3.5 w-3.5" />
            {SURAT_TYPE_LABEL[application.type]}
          </span>
          <Badge variant={STATUS_BADGE_VARIANT[application.status]}>
            {SURAT_STATUS_LABEL[application.status]}
          </Badge>
        </div>
        <h2 className="mt-5 break-words text-xl font-semibold tracking-tight text-zinc-950 sm:text-2xl">
          {application.title}
        </h2>
        <p className="mt-2 text-xs text-zinc-500">
          Diajukan pada {formatSuratDate(application.created_at)}
        </p>
        {application.document_number && (
          <div className="mt-5 inline-flex max-w-full flex-wrap items-center gap-x-2 gap-y-1 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs">
            <span className="text-zinc-500">Nomor surat</span>
            <span className="break-all font-mono font-semibold text-zinc-900">{application.document_number}</span>
          </div>
        )}
      </header>

      <div className="space-y-7 p-5 sm:p-7">
        <CitizenLetterProgress application={application} />

        <section className="grid gap-4 border-t border-zinc-100 pt-6 sm:grid-cols-2">
          <div className="rounded-xl bg-zinc-50 p-4 sm:col-span-2">
            <h3 className="text-xs font-semibold text-zinc-600">Keperluan surat</h3>
            <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-zinc-800">{application.purpose}</p>
            {application.description && <p className="mt-3 whitespace-pre-wrap break-words border-t border-zinc-200 pt-3 text-xs leading-5 text-zinc-600">{application.description}</p>}
          </div>
          <div className="rounded-xl border border-zinc-200 p-4">
            <p className="text-xs text-zinc-500">Wilayah</p>
            <p className="mt-1 text-sm font-medium text-zinc-900">RT {application.rt} <span className="px-1 text-zinc-300">/</span> RW {application.rw}</p>
          </div>
          <div className="rounded-xl border border-zinc-200 p-4">
            <p className="text-xs text-zinc-500">Pemohon</p>
            <p className="mt-1 text-sm font-medium text-zinc-900">{application.applicant_name}</p>
          </div>
        </section>

        {application.officer_note && (
          <section className={cn("rounded-xl border p-4", application.status === "ditolak" ? "border-red-200 bg-red-50/70" : "border-emerald-200 bg-emerald-50/70")}>
            <p className={cn("text-xs font-semibold", application.status === "ditolak" ? "text-red-800" : "text-emerald-800")}>Catatan pengurus</p>
            <p className={cn("mt-2 whitespace-pre-wrap break-words text-sm leading-5", application.status === "ditolak" ? "text-red-900" : "text-emerald-900")}>{application.officer_note}</p>
          </section>
        )}

        {application.status === "disetujui" && application.verification_token && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
            <div><p className="text-sm font-semibold text-emerald-950">Surat digital siap digunakan</p><p className="mt-1 text-xs text-emerald-800">Buka dokumen resmi untuk melihat tanda tangan dan mencetaknya.</p></div>
            <Button asChild size="sm" className="bg-emerald-700 hover:bg-emerald-800">
              <a href={`/surat/${application.verification_token}`}><FileText className="h-4 w-4" />Buka surat dan cetak</a>
            </Button>
          </div>
        )}
        {application.status === "disetujui" && !application.verification_token && (
          <p className="text-xs text-zinc-500">Surat ini belum memiliki QR verifikasi digital.</p>
        )}
      </div>
    </article>
  );
}

function StaffApplicationCard({
  application,
  role,
  userId,
}: {
  application: PengajuanSurat;
  role: Role;
  userId: number;
}) {
  const stageReady =
    role === "rt"
      ? !application.rt_approved_at &&
        application.status !== "ditolak" &&
        application.status !== "disetujui"
      : role === "rw"
        ? !!application.rt_approved_at &&
          !application.rw_approved_at &&
          application.status !== "ditolak" &&
          application.status !== "disetujui"
        : false;
  const stageTitle = role === "rt" ? "RT" : role === "rw" ? "RW" : "Admin";
  const adminView = role === "admin";

  return (
    <Card className="overflow-hidden border-zinc-200">
      <div className="border-b border-zinc-200 bg-white px-5 py-5 text-zinc-950 sm:px-7 sm:py-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-medium text-blue-800">
            <FileText className="h-4 w-4" />
            {SURAT_TYPE_LABEL[application.type]}
            <span className="text-zinc-300">/</span>
            <span className="text-zinc-500">#{application.id}</span>
          </div>
          <Badge variant={STATUS_BADGE_VARIANT[application.status]}>
            {SURAT_STATUS_LABEL[application.status]}
          </Badge>
        </div>
        <h2 className="mt-4 max-w-2xl break-words text-xl font-semibold tracking-tight text-zinc-950 sm:text-2xl">
          {application.title}
        </h2>
        <p className="mt-2 text-xs text-zinc-500">
          {adminView
            ? `Diajukan ${formatSuratDate(application.created_at)}`
            : `Masuk ${formatSuratDate(application.created_at)} · pemeriksaan ${stageTitle}`}
        </p>
      </div>

      <CardContent className="p-0">
        <div className="grid grid-cols-1">
          <div className="space-y-6 p-5 sm:p-7">
            <section>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-400">Ringkasan permohonan</p>
              <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-zinc-800">{application.purpose}</p>
              {application.description && (
                <div className="mt-4 border-l-2 border-blue-300 pl-3">
                  <p className="text-[11px] font-medium text-zinc-500">Keterangan tambahan</p>
                  <p className="mt-1 whitespace-pre-wrap break-words text-xs leading-5 text-zinc-600">{application.description}</p>
                </div>
              )}
            </section>

            <section className="border-t border-zinc-100 pt-5">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-400">Identitas pemohon</p>
              <dl className="mt-3 grid gap-x-6 gap-y-4 sm:grid-cols-2">
                <div><dt className="text-xs text-zinc-500">Nama</dt><dd className="mt-1 text-sm font-medium text-zinc-900">{application.applicant_name}</dd></div>
                <div><dt className="text-xs text-zinc-500">Wilayah</dt><dd className="mt-1 font-mono text-sm text-zinc-900">RT {application.rt} / RW {application.rw}</dd></div>
                <div><dt className="text-xs text-zinc-500">NIK</dt><dd className="mt-1 font-mono text-sm text-zinc-900">{application.nik}</dd></div>
                <div><dt className="text-xs text-zinc-500">Alamat</dt><dd className="mt-1 break-words text-sm text-zinc-900">{application.address}</dd></div>
                {application.document_number && <div className="sm:col-span-2"><dt className="text-xs text-zinc-500">Nomor surat</dt><dd className="mt-1 break-all font-mono text-sm text-zinc-900">{application.document_number}</dd></div>}
              </dl>
            </section>

            <section className="border-t border-zinc-100 pt-5">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-400">Riwayat persetujuan</p>
              <ol className="mt-4 space-y-4">
                {([ ["RT", application.rt_approved_name, application.rt_approved_at], ["RW", application.rw_approved_name, application.rw_approved_at] ] as const).map(([label, signer, signedAt], index) => (
                  <li key={label} className="relative flex gap-3">
                    {index === 0 && <span aria-hidden="true" className="absolute bottom-[-18px] left-[11px] top-6 w-px bg-zinc-200" />}
                    <span className={cn("relative z-10 grid h-6 w-6 shrink-0 place-items-center rounded-full", signer ? "bg-emerald-100 text-emerald-700" : "bg-zinc-100 text-zinc-400")}>{signer ? <Check className="h-3.5 w-3.5" /> : <span className="h-1.5 w-1.5 rounded-full bg-current" />}</span>
                    <div className="min-w-0"><p className="text-xs font-semibold text-zinc-800">Persetujuan {label}</p><p className="mt-1 text-xs text-zinc-600">{signer || "Belum disetujui"}</p>{signedAt && <p className="mt-1 text-[11px] text-zinc-400">{formatSuratDate(signedAt)}</p>}</div>
                  </li>
                ))}
              </ol>
            </section>

            {application.officer_note && (
              <div className="rounded-lg border-l-2 border-amber-400 bg-amber-50/70 px-4 py-3">
                <p className="text-xs font-semibold text-amber-900">Catatan terakhir</p>
                <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-5 text-amber-950">{application.officer_note}</p>
                {application.processed_name && <p className="mt-2 text-[11px] text-amber-800">{application.processed_name}{application.processed_at ? ` · ${formatSuratDate(application.processed_at)}` : ""}</p>}
              </div>
            )}
          </div>

          <aside className="border-t border-zinc-200 bg-zinc-50/80 p-5 sm:p-7">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-400">{adminView ? "Ringkasan admin" : "Tindakan pengurus"}</p>
            {stageReady ? (
              <form action={updatePengajuanSuratAction} className="mt-4 space-y-4">
                <input type="hidden" name="id" value={application.id} />
                <div>
                  <p className="text-sm font-semibold text-zinc-950">Keputusan {stageTitle}</p>
                  <p className="mt-1 text-xs leading-5 text-zinc-500">
                    {role === "rw"
                      ? "Periksa data dan tanda tangan sebelum menyimpan persetujuan. Persetujuan RW menerbitkan nomor surat dan QR verifikasi."
                      : "Periksa data dan tanda tangan sebelum menyimpan persetujuan."}
                  </p>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor={`note-${application.id}`} className="text-xs">Catatan untuk pemohon</Label>
                  <textarea id={`note-${application.id}`} name="officer_note" maxLength={3000} rows={3} defaultValue={application.officer_note ?? ""} placeholder="Tambahkan catatan bila diperlukan..." className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" />
                </div>
                <SignatureCanvas name="signature_data" label={stageTitle} savedKey={`siwarga.surat.signature.${role}.${userId}`} />
                <div className="grid gap-2">
                  <Button name="decision" value="approve" type="submit" className="w-full"><Check className="h-4 w-4" />Setujui sebagai {stageTitle}</Button>
                  <div className="grid grid-cols-2 gap-2">
                    <Button name="decision" value="note" type="submit" variant="outline" size="sm">Simpan catatan</Button>
                    <Button name="decision" value="reject" type="submit" variant="outline" size="sm" className="border-red-200 text-red-700 hover:bg-red-50">Tolak</Button>
                  </div>
                </div>
              </form>
            ) : (
              <div className="mt-4 rounded-xl border border-zinc-200 bg-white p-4">
                <p className="text-sm font-semibold text-zinc-900">{SURAT_STATUS_LABEL[application.status]}</p>
                <p className="mt-1 text-xs leading-5 text-zinc-500">{adminView ? "Halaman admin menampilkan status dan riwayat surat." : `Tidak ada tindakan yang menunggu dari tahap ${stageTitle}.`}</p>
                {application.status === "disetujui" && application.verification_token && <Button asChild variant="outline" size="sm" className="mt-4 w-full"><a href={`/surat/${application.verification_token}`}><FileText className="h-4 w-4" />Buka surat digital</a></Button>}
              </div>
            )}
          </aside>
        </div>
      </CardContent>
    </Card>
  );
}

export function SuratApplicationsTabs({
  applications,
  role,
  staff,
  userId,
  newApplicationForm,
}: {
  applications: PengajuanSurat[];
  role: Role;
  staff: boolean;
  userId: number;
  newApplicationForm: React.ReactNode;
}) {
  const [currentApplications, setCurrentApplications] = React.useState(applications);
  const [statusTab, setStatusTab] = React.useState<"semua" | SuratStatus>(
    "semua",
  );
  const [selectedId, setSelectedId] = React.useState<number | null>(
    applications[0]?.id ?? null,
  );
  const [showNew, setShowNew] = React.useState(false);
  const [mobileDetail, setMobileDetail] = React.useState(false);

  React.useEffect(() => {
    setCurrentApplications(applications);
  }, [applications]);

  React.useEffect(() => {
    if (role !== "warga") return;

    let active = true;
    let requestInFlight = false;
    const refreshStatuses = async () => {
      if (document.visibilityState !== "visible" || requestInFlight) return;
      requestInFlight = true;
      try {
        const response = await fetch("/api/layanan/status", { cache: "no-store" });
        if (!response.ok) return;
        const updates = await response.json() as Array<Pick<
          PengajuanSurat,
          | "id"
          | "status"
          | "officer_note"
          | "document_number"
          | "processed_name"
          | "processed_at"
          | "rt_approved_name"
          | "rt_approved_at"
          | "rw_approved_name"
          | "rw_approved_at"
          | "verification_token"
        >>;
        if (!active) return;
        const updatesById = new Map(updates.map((application) => [Number(application.id), application]));
        setCurrentApplications((current) => current.map((application) => {
          const update = updatesById.get(application.id);
          return update ? { ...application, ...update } : application;
        }));
      } catch {
        // A later polling cycle will retry if the connection is unavailable.
      } finally {
        requestInFlight = false;
      }
    };

    const interval = window.setInterval(refreshStatuses, 12000);
    document.addEventListener("visibilitychange", refreshStatuses);

    return () => {
      active = false;
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", refreshStatuses);
    };
  }, [role]);

  const tabs: { id: "semua" | SuratStatus; label: string }[] = [
    { id: "semua", label: "Semua" },
    { id: "menunggu", label: "Menunggu" },
    { id: "diproses", label: "Diproses" },
    { id: "disetujui", label: "Disetujui" },
    { id: "ditolak", label: "Ditolak" },
  ];

  const filtered = React.useMemo(() => {
    if (statusTab === "semua") return currentApplications;
    return currentApplications.filter((a) => a.status === statusTab);
  }, [currentApplications, statusTab]);

  const selected = currentApplications.find((application) => application.id === selectedId);

  function selectTab(id: "semua" | SuratStatus) {
    setStatusTab(id);
    setShowNew(false);
    const next = id === "semua" ? currentApplications : currentApplications.filter((a) => a.status === id);
    if (!next.some((application) => application.id === selectedId)) {
      setSelectedId(next[0]?.id ?? null);
    }
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
      <div className="grid min-h-[640px] grid-cols-1 lg:grid-cols-[minmax(270px,350px)_minmax(0,1fr)]">
        <aside className={cn("min-w-0 flex-col border-zinc-200 lg:flex lg:border-r", mobileDetail ? "hidden" : "flex")}>
          <div className="border-b border-zinc-200 px-4 pb-3 pt-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-zinc-950">{staff ? "Pengajuan masuk" : "Pengajuan surat"}</h2>
              <p className="mt-1 text-xs text-zinc-500">{currentApplications.length} surat</p>
              </div>
              {!staff && (
                <Button size="sm" onClick={() => { setShowNew(true); setMobileDetail(true); }}>
                  <Plus className="h-4 w-4" /> Ajukan surat
                </Button>
              )}
            </div>
            <div role="tablist" aria-label="Filter status surat" className="mt-4 grid grid-cols-3 gap-1 rounded-xl bg-zinc-100 p-1">
              {tabs.map((tab) => {
                const active = statusTab === tab.id;
                const count = tab.id === "semua" ? currentApplications.length : currentApplications.filter((a) => a.status === tab.id).length;
                return (
                  <button key={tab.id} type="button" role="tab" aria-selected={active}
                    onClick={() => selectTab(tab.id)}
                    className={cn("relative inline-flex min-w-0 items-center justify-center gap-1 rounded-lg px-1.5 py-2 text-[11px] font-medium", active ? "text-zinc-950" : "text-zinc-500 hover:text-zinc-800")}>
                    {active && <AnimatedTabPill layoutId="active-tab-pill" />}
                    <span className="relative z-10 truncate">{tab.label}</span>
                    <span className="relative z-10 font-mono text-[10px] tabular-nums text-zinc-400">{count}</span>
                  </button>
                );
              })}
            </div>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {filtered.length ? filtered.map((application) => (
              <button key={application.id} type="button" aria-current={!showNew && selectedId === application.id ? "true" : undefined}
                onClick={() => { setSelectedId(application.id); setShowNew(false); setMobileDetail(true); }}
                className={cn("grid w-full grid-cols-[10px_minmax(0,1fr)_auto] gap-3 border-b border-zinc-100 px-4 py-4 text-left transition-colors hover:bg-zinc-50", !showNew && selectedId === application.id && "bg-blue-50/70") }>
                <span className={cn("mt-1.5 h-2.5 w-2.5 rounded-full", application.status === "menunggu" ? "bg-amber-500" : application.status === "diproses" ? "bg-blue-600" : application.status === "disetujui" ? "bg-emerald-600" : "bg-red-500")} />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-zinc-900">{application.title}</span>
                  <span className="mt-1 block truncate text-xs text-zinc-500">{staff ? application.applicant_name : SURAT_TYPE_LABEL[application.type]}</span>
                  <span className="mt-1 block text-[11px] text-zinc-400">{SURAT_STATUS_LABEL[application.status]} · {formatSuratDate(application.created_at)}</span>
                </span>
                <span className="pt-0.5 font-mono text-[10px] text-zinc-400">#{application.id}</span>
              </button>
            )) : (
              <div className="px-5 py-12 text-center">
                <FileText className="mx-auto h-7 w-7 text-zinc-300" />
                <p className="mt-3 text-sm font-medium text-zinc-800">Belum ada pengajuan</p>
                <p className="mt-1 text-xs leading-5 text-zinc-500">{staff ? "Surat yang sesuai filter akan tampil di sini." : "Ajukan surat baru atau pilih status lain."}</p>
              </div>
            )}
          </div>
        </aside>
        <section className={cn("min-w-0 p-4 sm:p-6 lg:p-8", mobileDetail ? "block" : "hidden lg:block")}>
          <button type="button" onClick={() => setMobileDetail(false)} className="mb-5 inline-flex items-center gap-2 text-xs font-medium text-primary lg:hidden">
            <ArrowLeft className="h-4 w-4" /> Kembali ke daftar
          </button>
          {showNew ? newApplicationForm : selected ? (
            <div className="mx-auto max-w-3xl">
              {staff ? <StaffApplicationCard application={selected} role={role} userId={userId} /> : <CitizenApplicationCard application={selected} />}
            </div>
          ) : (
            <div className="grid min-h-[500px] place-items-center text-center">
              <div><FileText className="mx-auto h-9 w-9 text-zinc-300" /><h3 className="mt-3 text-sm font-semibold text-zinc-900">Pilih pengajuan surat</h3><p className="mt-1 max-w-sm text-xs leading-5 text-zinc-500">Detail, catatan, dan tahap persetujuan surat akan terlihat di sini.</p></div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
