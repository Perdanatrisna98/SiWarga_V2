"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronRight,
  Clock3,
  FileText,
  LoaderCircle,
  Megaphone,
  Plus,
  UserRoundPlus,
} from "lucide-react";
import {
  escalateLaporanAction,
  updateLaporanFollowUpAction,
} from "@/lib/actions/laporan";
import {
  formatLaporanDate,
  LAPORAN_STATUS_LABEL,
  type LaporanRecord,
  type LaporanStatus,
} from "@/lib/laporan-types";
import type { Role } from "@/lib/roles";
import { CitizenReportForms } from "@/components/citizen-report-forms";
import { AnimatedCollapse } from "@/components/motion";
import { QueryToast } from "@/components/query-toast";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

type Props = {
  role: Role;
  name: string;
  regionLabel: string;
  reports: LaporanRecord[];
  notice?: string;
};

type Filter = "semua" | LaporanStatus | "ditutup";
type PanelMode = "detail" | "new";

const FILTERS: { id: Filter; label: string }[] = [
  { id: "semua", label: "Semua" },
  { id: "menunggu", label: "Menunggu" },
  { id: "diproses", label: "Diproses" },
  { id: "ditutup", label: "Selesai" },
];

const STATUS_TONE: Record<LaporanStatus, string> = {
  menunggu: "bg-amber-500",
  diproses: "bg-blue-600",
  selesai: "bg-emerald-600",
  ditolak: "bg-red-600",
};

const NOTICE: Record<
  string,
  { text: string; tone: "success" | "error" | "warning" | "info" }
> = {
  created: { text: "Laporan berhasil dikirim kepada pengurus wilayah.", tone: "success" },
  "followed-up": { text: "Tindak lanjut laporan berhasil disimpan.", tone: "success" },
  escalated: { text: "Kasus berhasil dieskalasikan ke tingkat berikutnya.", tone: "success" },
  "already-escalated": { text: "Laporan ini sudah berada di tingkat eskalasi berikutnya.", tone: "warning" },
  closed: { text: "Laporan yang sudah selesai atau ditolak tidak dapat dieskalasikan.", tone: "warning" },
  error: { text: "Laporan gagal dieskalasikan. Silakan coba lagi.", tone: "error" },
  "follow-up-error": { text: "Status laporan gagal disimpan. Silakan coba lagi.", tone: "error" },
  "profile-required": { text: "Lengkapi data profil warga sebelum mengirim laporan.", tone: "warning" },
  "missing-region": { text: "Wilayah akun belum diatur. Hubungi admin.", tone: "warning" },
  "not-found": { text: "Laporan tidak ditemukan di wilayah tugas Anda.", tone: "error" },
  invalid: { text: "Periksa kembali isian. Pastikan semua data wajib sudah benar.", tone: "warning" },
};

function isClosed(status: LaporanStatus) {
  return status === "selesai" || status === "ditolak";
}

function statusLabel(report: LaporanRecord) {
  if (report.type === "tamu") {
    return {
      menunggu: "Menunggu konfirmasi",
      diproses: "Konfirmasi diproses",
      selesai: "Selesai diproses",
      ditolak: "Tidak dapat diproses",
    }[report.status];
  }
  return LAPORAN_STATUS_LABEL[report.status];
}

function statusLabelFor(report: LaporanRecord, status: LaporanStatus) {
  return statusLabel({ ...report, status });
}

function ReportListItem({
  report,
  selected,
  onSelect,
  reducedMotion,
  index,
}: {
  report: LaporanRecord;
  selected: boolean;
  onSelect: () => void;
  reducedMotion: boolean | null;
  index: number;
}) {
  const guest = report.type === "tamu";
  return (
    <motion.button
      type="button"
      layout={!reducedMotion}
      initial={reducedMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, delay: Math.min(index * 0.035, 0.2) }}
      onClick={onSelect}
      aria-current={selected ? "true" : undefined}
      className={`relative grid w-full grid-cols-[10px_minmax(0,1fr)_auto] items-start gap-3 border-b border-slate-100 px-4 py-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600 ${selected ? "bg-blue-50/80" : "bg-white hover:bg-slate-50"}`}
    >
      {selected && (
        <motion.span
          layoutId="selected-report-indicator"
          className="absolute inset-y-0 left-0 w-[3px] rounded-r bg-blue-700"
        />
      )}
      <span className={`mt-1.5 h-2.5 w-2.5 rounded-full ${STATUS_TONE[report.status]} ${report.status === "menunggu" && !reducedMotion ? "animate-pulse motion-reduce:animate-none" : ""}`} />
      <span className="min-w-0">
        <span className="block break-words text-sm font-semibold leading-5 text-slate-900">
          {report.title}
        </span>
        <span className="mt-1 block truncate text-xs text-slate-500">
          {guest ? "Tamu" : "Laporan"} · {statusLabel(report)}
          {report.escalated_to && (
            <span className="font-medium text-red-700">
              {` · Eskalasi ${report.escalated_to.toUpperCase()}`}
            </span>
          )}
        </span>
      </span>
      <time className="pt-0.5 text-[11px] text-slate-500">
        {formatLaporanDate(report.created_at).split(",")[0]}
      </time>
    </motion.button>
  );
}

function ProgressIcon({ name }: { name: "send" | "clock" | "check" | "reject" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="17"
      height="17"
      fill="none"
      stroke="currentColor"
      strokeWidth={name === "check" ? 2.5 : name === "clock" ? 1.9 : name === "reject" ? 2.4 : 2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {name === "send" && (
        <>
          <path d="m22 2-7 20-4-9-9-4Z" />
          <path d="M22 2 11 13" />
        </>
      )}
      {name === "clock" && (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </>
      )}
      {name === "check" && <path d="m5 12 4 4L19 6" />}
      {name === "reject" && <path d="m7 7 10 10M17 7 7 17" />}
    </svg>
  );
}

function ProgressSteps({ report }: { report: LaporanRecord }) {
  const reduceMotion = useReducedMotion();
  const rejected = report.status === "ditolak";
  const completed = report.status === "selesai";
  const processing = report.status === "diproses";
  const progressWidth = processing ? "33.333%" : completed || rejected ? "66.6667%" : "0%";
  const progressColor = completed ? "#15966b" : rejected ? "#d94b55" : "#6d45c7";
  const stages = [
    {
      title: "Dikirim",
      date: formatLaporanDate(report.created_at).replace(",", " ·"),
      state: rejected ? "done" : processing || completed ? "done" : "active",
      icon: "send" as const,
    },
    {
      title: "Diproses",
      date: completed ? "Tahap telah dilewati" : processing ? "Sedang ditangani" : "Menunggu proses",
      state: completed ? "done" : processing ? "active" : "waiting",
      icon: completed ? "check" as const : processing ? "clock" as const : null,
    },
    {
      title: rejected ? "Ditolak" : "Selesai",
      date: rejected ? "Permohonan ditolak" : completed ? "Permohonan selesai" : "Menunggu proses",
      state: rejected ? "rejected" : completed ? "done" : "waiting",
      icon: rejected ? "reject" as const : completed ? "check" as const : null,
    },
  ];

  return (
    <div
      role="group"
      aria-label={`Status laporan: ${statusLabel(report)}`}
      className="relative my-6 grid grid-cols-3 px-[3px]"
    >
      <span className="absolute left-[16.6667%] top-[17px] h-[3px] w-[66.6667%] rounded-full bg-[#e8eaf0]" />
      <motion.span
        initial={reduceMotion ? false : { width: "0%" }}
        animate={{ width: progressWidth, backgroundColor: progressColor }}
        transition={{ width: { duration: 0.25 }, backgroundColor: { duration: 0.25 } }}
        style={{ left: "16.6667%", top: 17, height: 3 }}
        className="absolute rounded-full"
      />

      {stages.map((stage, index) => {
        const markerColor = stage.state === "done"
          ? "#15966b"
          : stage.state === "active"
            ? "#6d45c7"
            : stage.state === "rejected"
              ? "#d94b55"
              : "#eef0f4";
        const markerText = stage.state === "waiting" ? "#969baa" : "#ffffff";
        const markerShadow = stage.state === "active"
          ? "0 0 0 4px #f2edfb"
          : stage.state === "rejected"
            ? "0 0 0 4px #fff0f1"
            : stage.state === "done"
              ? "0 0 0 1px #15966b"
              : "0 0 0 1px #e5e7ed";

        return (
          <div key={stage.title} className="relative z-[1] flex min-w-0 flex-col items-center text-center">
            {!(rejected && index === 1) && (
              <motion.span
                animate={{
                  backgroundColor: markerColor,
                  color: markerText,
                  boxShadow: markerShadow,
                }}
                transition={{ duration: 0.2 }}
                className="mb-[10px] grid h-9 w-9 place-items-center rounded-full border-[3px] border-white bg-[#eef0f4] text-[#969baa] shadow-[0_0_0_1px_#e5e7ed] max-[560px]:mb-[9px] max-[560px]:h-[33px] max-[560px]:w-[33px]"
              >
                <AnimatePresence initial={false} mode="wait">
                  {stage.icon && (
                    <motion.span
                      key={stage.icon}
                      initial={reduceMotion ? false : { opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={reduceMotion ? undefined : { opacity: 0, scale: 0.8 }}
                      transition={{ duration: 0.14 }}
                      className="grid place-items-center"
                    >
                      <ProgressIcon name={stage.icon} />
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.span>
            )}
            {!(rejected && index === 1) && (
              <>
                <motion.p
                  animate={{ color: stage.state === "done" ? "#15966b" : stage.state === "active" ? "#6d45c7" : stage.state === "rejected" ? "#d94b55" : "#9297a5" }}
                  transition={{ duration: 0.2 }}
                  className="mb-[5px] text-[13px] font-semibold leading-5 max-[560px]:text-[11px]"
                >
                  {stage.title}
                </motion.p>
                <span className="text-[11px] leading-[1.5] text-[#a0a4af] max-[560px]:max-w-[100px] max-[560px]:text-[10px]">
                  {stage.date}
                </span>
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}

function EscalationHistory({ report }: { report: LaporanRecord }) {
  const [open, setOpen] = useState(false);
  const reduceMotion = useReducedMotion();
  const panelId = `escalation-history-${report.id}`;

  return (
    <section className="mt-6 max-w-3xl rounded-xl border border-red-200 bg-red-50/50 p-4">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
        className="flex w-full items-center gap-2 text-left text-sm font-semibold text-red-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
      >
        <motion.span
          animate={{ rotate: open ? 90 : 0 }}
          transition={reduceMotion ? { duration: 0 } : { duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="inline-flex"
        >
          <ChevronRight className="h-4 w-4" />
        </motion.span>
        Riwayat eskalasi · {report.escalation_history.length} tahap
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={panelId}
            key="history-content"
            initial={reduceMotion ? false : { height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={reduceMotion ? undefined : { height: 0, opacity: 0 }}
            transition={reduceMotion ? { duration: 0 } : { height: { duration: 0.38, ease: [0.22, 1, 0.36, 1] }, opacity: { duration: 0.22 } }}
            className="overflow-hidden"
          >
            <ol className="mt-4 space-y-4 border-l border-red-200 pl-4 pt-1">
              {report.escalation_history.map((item, index) => (
                <li key={`${report.id}-${index}`} className="relative text-sm text-slate-700">
                  <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full bg-red-500" />
                  <p className="font-semibold text-slate-900">
                    {item.from_role.toUpperCase()} → {item.to_role.toUpperCase()} · {formatLaporanDate(item.created_at)}
                  </p>
                  <p className="mt-1 whitespace-pre-wrap">{item.note}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    Dikirim oleh {item.actor_name} · Eskalasi {item.status === "selesai" ? "selesai" : item.status === "ditolak" ? "ditolak" : "sedang diproses"}
                  </p>
                </li>
              ))}
            </ol>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

function DetailPanel({
  report,
  role,
  onBack,
  reducedMotion,
}: {
  report: LaporanRecord;
  role: Role;
  onBack: () => void;
  reducedMotion: boolean | null;
}) {
  const router = useRouter();
  const guest = report.type === "tamu";
  const canManage = role !== "warga" && !(role === "rt" && report.escalated_to !== null);
  const canEscalate = role === "rt" && report.escalated_to === null && !isClosed(report.status);
  const initialEditStatus = report.status === "menunggu" ? "diproses" : report.status;
  const [displayStatus, setDisplayStatus] = useState(report.status);
  const [selectedStatus, setSelectedStatus] = useState<LaporanStatus>(initialEditStatus);
  const [followUpNote, setFollowUpNote] = useState(report.follow_up_note ?? "");
  const [displayFollowUpNote, setDisplayFollowUpNote] = useState(report.follow_up_note);
  const [displayFollowedUpName, setDisplayFollowedUpName] = useState(report.followed_up_name);
  const [displayFollowedUpAt, setDisplayFollowedUpAt] = useState(report.followed_up_at);
  const [isSaving, setIsSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [isEscalationOpen, setIsEscalationOpen] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{ tone: "success" | "error"; text: string } | null>(null);

  async function saveFollowUp(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;
    setIsSaving(true);
    setSaveMessage(null);

    try {
      const result = await updateLaporanFollowUpAction({
        id: report.id,
        status: selectedStatus as "diproses" | "selesai" | "ditolak",
        note: followUpNote,
      });

      if (!result.ok) {
        setDisplayStatus(report.status);
        setSelectedStatus(report.status === "menunggu" ? "diproses" : report.status);
        setSaveMessage({ tone: "error", text: result.message });
        return;
      }

      setDisplayStatus(result.status);
      setSelectedStatus(result.status);
      setDisplayFollowUpNote(result.followUpNote);
      setFollowUpNote(result.followUpNote);
      setDisplayFollowedUpName(result.followedUpName);
      setDisplayFollowedUpAt(result.followedUpAt);
      setIsDirty(false);
      setSaveMessage({ tone: "success", text: "Tindak lanjut berhasil disimpan." });
      router.refresh();
    } catch {
      setDisplayStatus(report.status);
      setSelectedStatus(report.status === "menunggu" ? "diproses" : report.status);
      setSaveMessage({ tone: "error", text: "Koneksi terganggu. Perubahan status dikembalikan; silakan coba lagi." });
    } finally {
      setIsSaving(false);
    }
  }

  const details = guest
    ? [
        ["Pelapor", report.reporter_name],
        ["Wilayah", `RT ${report.rt} / RW ${report.rw}`],
        ["Nama tamu", report.guest_name ?? "-"],
        ["Jumlah tamu", report.guest_count?.toString() ?? "-"],
        ["Waktu kunjungan", formatLaporanDate(report.visit_at)],
        ["Tujuan/alamat", report.destination ?? "-"],
        ...(report.guest_phone ? [["Kontak tamu", report.guest_phone]] : []),
        ...(report.vehicle_plate ? [["Kendaraan", report.vehicle_plate]] : []),
      ]
    : [
        ["Pelapor", report.reporter_name],
        ["Wilayah", `RT ${report.rt} / RW ${report.rw}`],
        ["Kategori", report.category ?? "Lainnya"],
        ["Dikirim", formatLaporanDate(report.created_at)],
      ];

  return (
    <motion.div
      key={report.id}
      initial={reducedMotion ? false : { opacity: 0, x: -18 }}
      animate={{ opacity: 1, x: 0 }}
      exit={reducedMotion ? undefined : { opacity: 0, x: 14 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      className="min-w-0"
    >
      <button
        type="button"
        onClick={onBack}
        className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-blue-700 hover:text-blue-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 lg:hidden"
      >
        <ArrowLeft className="h-4 w-4" /> Kembali ke daftar
      </button>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm font-medium text-slate-600">
          {guest ? <UserRoundPlus className="h-4 w-4" /> : <Megaphone className="h-4 w-4" />}
          {guest ? "Tamu wajib lapor" : "Laporan warga"} · #{report.id}
        </div>
        <time className="text-xs text-slate-500">
          {formatLaporanDate(report.created_at)}
        </time>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-2">
        <Badge variant={guest ? "secondary" : "default"}>
          {guest ? "Laporan tamu" : "Laporan warga"}
        </Badge>
        <Badge variant={displayStatus === "selesai" ? "success" : displayStatus === "ditolak" ? "destructive" : displayStatus === "menunggu" ? "warning" : "default"}>
          {statusLabelFor(report, displayStatus)}
        </Badge>
        {report.escalated_to && (
          <Badge variant="destructive">Eskalasi ke {report.escalated_to.toUpperCase()}</Badge>
        )}
      </div>

      <h2 className="mt-3 break-words text-2xl font-semibold tracking-tight text-slate-950">
        {report.title}
      </h2>
      <ProgressSteps report={{ ...report, status: displayStatus }} />
      <p className="max-w-3xl whitespace-pre-wrap break-words text-sm leading-7 text-slate-600">
        {report.description}
      </p>

      <dl className="mt-6 grid max-w-3xl grid-cols-1 border-t border-slate-200 sm:grid-cols-2">
        {details.map(([label, value]) => (
          <div key={label} className="border-b border-slate-200 py-3 pr-4">
            <dt className="text-xs text-slate-500">{label}</dt>
            <dd className="mt-1 break-words text-sm font-medium text-slate-900">{value}</dd>
          </div>
        ))}
      </dl>

      {displayFollowUpNote && (
        <section className="mt-6 max-w-3xl">
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">Catatan tindak lanjut</h3>
          <div className="border-l-[3px] border-emerald-500 py-1 pl-4">
            <p className="whitespace-pre-wrap text-sm leading-6 text-slate-700">{displayFollowUpNote}</p>
            <p className="mt-2 text-xs text-emerald-700">
              {displayFollowedUpName ?? "Pengurus"}
              {displayFollowedUpAt ? ` · ${formatLaporanDate(displayFollowedUpAt)}` : ""}
            </p>
          </div>
        </section>
      )}

      {role !== "warga" && report.escalation_history.length > 0 && (
        <EscalationHistory report={report} />
      )}

      {canManage && (
        <section className="mt-7 max-w-3xl border-t border-slate-200 pt-5">
          <h3 className="mb-4 text-sm font-semibold text-slate-900">Tindak lanjut</h3>
          <form onSubmit={saveFollowUp} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-[minmax(170px,220px)_1fr]">
              <div className="space-y-2">
                <div className="flex min-h-5 items-center justify-between gap-2">
                  <Label htmlFor={`status-${report.id}`}>Status</Label>
                  <AnimatePresence mode="wait" initial={false}>
                    {isSaving ? (
                      <motion.span
                        key="saving-status"
                        initial={{ opacity: 0, y: -2 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className="inline-flex items-center gap-1 text-[11px] text-slate-500"
                        role="status"
                      >
                        <LoaderCircle className="h-3 w-3 animate-spin text-blue-600" /> Menyimpan
                      </motion.span>
                    ) : isDirty ? (
                      <motion.span
                        key="unsaved-status"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="text-[11px] text-amber-700"
                      >
                        Belum disimpan
                      </motion.span>
                    ) : null}
                  </AnimatePresence>
                </div>
                <select
                  id={`status-${report.id}`}
                  name="status"
                  value={selectedStatus}
                  disabled={isSaving}
                  onChange={(event) => {
                    const nextStatus = event.target.value as LaporanStatus;
                    setSelectedStatus(nextStatus);
                    setDisplayStatus(nextStatus);
                    setIsDirty(true);
                    setSaveMessage(null);
                  }}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                >
                  <option value="diproses">{guest ? "Konfirmasi diproses" : "Diproses"}</option>
                  <option value="selesai">{guest ? "Selesai diproses" : "Selesai"}</option>
                  <option value="ditolak">{guest ? "Tidak dapat diproses" : "Ditolak"}</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor={`note-${report.id}`}>Catatan untuk warga</Label>
                <textarea
                  id={`note-${report.id}`}
                  name="follow_up_note"
                  required
                  minLength={3}
                  maxLength={2000}
                  rows={3}
                  value={followUpNote}
                  onChange={(event) => {
                    setFollowUpNote(event.target.value);
                    setIsDirty(true);
                    setSaveMessage(null);
                  }}
                  placeholder="Jelaskan tindak lanjut yang dilakukan..."
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <Button type="submit" size="sm" disabled={isSaving || !isDirty}>
                {isSaving ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                {isSaving ? "Menyimpan..." : "Simpan tindak lanjut"}
              </Button>
            </div>
            <p
              aria-live="polite"
              role={saveMessage?.tone === "error" ? "alert" : "status"}
              className={`min-h-5 text-right text-xs ${saveMessage?.tone === "error" ? "text-red-600" : "text-emerald-700"}`}
            >
              {saveMessage?.text ?? ""}
            </p>
          </form>
        </section>
      )}

      {canEscalate && (
        <section className="mt-5 max-w-3xl border-t border-slate-200 pt-3">
          <Button
            type="button"
            variant="ghost"
            aria-expanded={isEscalationOpen}
            aria-controls={`escalate-panel-${report.id}`}
            onClick={() => setIsEscalationOpen((open) => !open)}
            className="h-auto w-full justify-between rounded-lg px-3 py-3 text-left text-slate-700 hover:bg-slate-50 hover:text-slate-950"
          >
            <span className="flex min-w-0 items-center gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-blue-50 text-blue-700">
                <ArrowRight className="h-4 w-4" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold">Eskalasi ke RW</span>
                <span className="mt-0.5 block text-xs font-normal text-slate-500">
                  Teruskan laporan yang memerlukan penanganan lebih lanjut.
                </span>
              </span>
            </span>
            <motion.span
              animate={{ rotate: isEscalationOpen ? 180 : 0 }}
              transition={{ duration: 0.2 }}
              className="shrink-0"
            >
              <ChevronDown className="h-4 w-4" />
            </motion.span>
          </Button>
          <AnimatedCollapse open={isEscalationOpen}>
            <form id={`escalate-panel-${report.id}`} action={escalateLaporanAction} className="space-y-3 px-3 pb-3 pt-2">
              <input type="hidden" name="id" value={report.id} />
              <div className="space-y-2">
                <Label htmlFor={`escalate-${report.id}`}>Alasan eskalasi</Label>
                <textarea
                  id={`escalate-${report.id}`}
                  name="escalation_note"
                  required
                  minLength={10}
                  maxLength={2000}
                  rows={3}
                  placeholder="Jelaskan kondisi dan bantuan yang diperlukan (minimal 10 karakter)."
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                />
              </div>
              <div className="flex justify-end">
                <Button type="submit" variant="destructive" size="sm">
                  <ArrowRight className="h-4 w-4" /> Teruskan ke RW
                </Button>
              </div>
            </form>
          </AnimatedCollapse>
        </section>
      )}
    </motion.div>
  );
}

export function LaporanWorkspace({ role, name, regionLabel, reports, notice }: Props) {
  const isCitizen = role === "warga";
  const reduceMotion = useReducedMotion();
  const [filter, setFilter] = useState<Filter>("semua");
  const [selectedId, setSelectedId] = useState<number | null>(reports[0]?.id ?? null);
  const [mode, setMode] = useState<PanelMode>("detail");
  const [mobileView, setMobileView] = useState<"list" | "detail">("list");
  const noticeData = notice ? NOTICE[notice] : null;

  const sortedReports = useMemo(() => {
    const ordered = [...reports];
    if (isCitizen) {
      ordered.sort((a, b) => b.id - a.id);
    } else {
      const priority: Record<LaporanStatus, number> = {
        menunggu: 0,
        diproses: 1,
        selesai: 2,
        ditolak: 2,
      };
      ordered.sort((a, b) => priority[a.status] - priority[b.status] || b.id - a.id);
    }
    return ordered;
  }, [reports, isCitizen]);

  const filteredReports = sortedReports.filter((report) => {
    if (filter === "semua") return true;
    if (filter === "ditutup") return isClosed(report.status);
    return report.status === filter;
  });
  const selectedReport = filteredReports.find((report) => report.id === selectedId) ?? filteredReports[0] ?? null;
  const currentMode = isCitizen ? mode : "detail";

  function selectFilter(next: Filter) {
    setFilter(next);
    const first = sortedReports.find((report) => {
      if (next === "semua") return true;
      if (next === "ditutup") return isClosed(report.status);
      return report.status === next;
    });
    setSelectedId(first?.id ?? null);
    setMode("detail");
  }

  function openNewReport() {
    setMode("new");
    setMobileView("detail");
  }

  function returnToList() {
    setMobileView("list");
    if (mode === "new") setMode("detail");
  }

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, x: -16 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-6"
    >
      {noticeData && <QueryToast message={noticeData.text} tone={noticeData.tone} />}

      <motion.header
        initial={reduceMotion ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5"
      >
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="default">{isCitizen ? "Layanan warga" : "Laporan & eskalasi"}</Badge>
            <Badge variant="outline" className="text-slate-600">{regionLabel}</Badge>
          </div>
          <h1 className="mt-3 text-2xl font-semibold tracking-tight text-slate-950">
            {isCitizen ? "Layanan warga" : "Tindak lanjut & eskalasi"}
          </h1>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-600">
            {isCitizen
              ? "Sampaikan kendala lingkungan atau laporkan kunjungan tamu kepada pengurus."
              : `Tinjau laporan warga dan catat tindak lanjut untuk wilayah ${regionLabel}.`}
          </p>
        </div>
        {!isCitizen && (
          <Badge variant="secondary" className="px-3 py-1.5">Petugas: {name}</Badge>
        )}
      </motion.header>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="grid min-h-[620px] grid-cols-1 lg:grid-cols-[minmax(300px,360px)_minmax(0,1fr)]">
          <aside className={`${mobileView === "detail" ? "hidden" : "flex"} min-w-0 flex-col border-b border-slate-200 bg-white lg:flex lg:border-b-0 lg:border-r`}>
            <div className="flex items-center justify-between gap-3 px-5 pb-3 pt-5">
              <div>
                <h2 className="text-base font-semibold text-slate-950">{isCitizen ? "Laporan saya" : "Laporan masuk"}</h2>
                <p className="mt-1 text-xs text-slate-500">
                  {isCitizen ? "Riwayat laporan dan tamu Anda" : "Urut dari yang paling perlu ditindaklanjuti"}
                </p>
              </div>
              {isCitizen && (
                <Button type="button" size="sm" onClick={openNewReport}>
                  <Plus className="h-4 w-4" /> Laporan baru
                </Button>
              )}
            </div>

            <div role="tablist" aria-label="Filter status laporan" className="relative grid grid-cols-4 gap-0.5 border-b border-slate-200 px-2 pt-1">
              {FILTERS.map((item) => {
                const count = sortedReports.filter((report) => {
                  if (item.id === "semua") return true;
                  if (item.id === "ditutup") return isClosed(report.status);
                  return report.status === item.id;
                }).length;
                const active = filter === item.id;
                return (
                  <button
                    type="button"
                    role="tab"
                    aria-selected={active}
                    key={item.id}
                    onClick={() => selectFilter(item.id)}
                    className={`relative min-w-0 whitespace-nowrap px-1 py-3 text-center text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600 sm:px-1.5 sm:text-xs ${active ? "text-slate-950" : "text-slate-500 hover:text-slate-800"}`}
                  >
                    {item.label}<span className="ml-1.5 text-[10px] font-normal text-slate-500">{count}</span>
                    {active && <motion.span layoutId="report-filter-line" className="absolute inset-x-1 bottom-0 h-0.5 rounded-full bg-blue-700" />}
                  </button>
                );
              })}
            </div>

            <div className="min-h-0 flex-1">
              {filteredReports.length ? (
                filteredReports.map((report, index) => (
                  <ReportListItem
                    key={report.id}
                    report={report}
                    selected={currentMode === "detail" && report.id === (selectedReport?.id ?? selectedId)}
                    onSelect={() => {
                      setSelectedId(report.id);
                      setMode("detail");
                      setMobileView("detail");
                    }}
                    reducedMotion={reduceMotion}
                    index={index}
                  />
                ))
              ) : (
                <div className="px-5 py-12 text-center text-sm text-slate-500">Belum ada laporan pada filter ini.</div>
              )}
            </div>
          </aside>

          <div className={`${mobileView === "list" ? "hidden" : "block"} min-w-0 p-5 sm:p-7 lg:block lg:p-8`}>
            <AnimatePresence mode="wait" initial={false}>
              {currentMode === "new" ? (
                <motion.div
                  key="new-report"
                  initial={reduceMotion ? false : { opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={reduceMotion ? undefined : { opacity: 0, x: -8 }}
                  transition={{ duration: 0.22 }}
                >
                  <button
                    type="button"
                    onClick={returnToList}
                    className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-blue-700 hover:text-blue-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 lg:hidden"
                  >
                    <ArrowLeft className="h-4 w-4" /> Kembali ke daftar
                  </button>
                  <div className="mb-6">
                    <p className="flex items-center gap-2 text-sm font-medium text-slate-600"><FileText className="h-4 w-4" /> Laporan baru</p>
                    <h2 className="mt-2 text-xl font-semibold tracking-tight text-slate-950">Buat laporan atau lapor tamu</h2>
                    <p className="mt-1 text-sm text-slate-500">Pilih jenis layanan, lalu isi formulir.</p>
                  </div>
                  <CitizenReportForms />
                </motion.div>
              ) : selectedReport ? (
                <DetailPanel
                  key={`report-${selectedReport.id}`}
                  report={selectedReport}
                  role={role}
                  onBack={returnToList}
                  reducedMotion={reduceMotion}
                />
              ) : (
                <motion.div key="empty-detail" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid min-h-80 place-items-center text-center">
                  <div>
                    <Clock3 className="mx-auto h-9 w-9 text-slate-300" />
                    <h2 className="mt-3 text-sm font-semibold text-slate-900">Belum ada laporan</h2>
                    <p className="mt-1 max-w-sm text-xs leading-5 text-slate-500">
                      {isCitizen ? "Laporan dan informasi tamu yang Anda kirim akan tercatat di sini." : "Belum ada laporan warga yang perlu ditindaklanjuti di wilayah ini."}
                    </p>
                    {isCitizen && (
                      <Button type="button" size="sm" className="mt-4" onClick={openNewReport}><Plus className="h-4 w-4" /> Buat laporan</Button>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </section>
    </motion.div>
  );
}
