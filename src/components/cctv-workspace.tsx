"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Cctv,
  History,
  MapPin,
  Maximize2,
  Pencil,
  Plus,
  Power,
  Trash2,
} from "lucide-react";
import type { CctvCamera, CctvStreamType } from "@/lib/cctv";
import {
  createCctvCameraAction,
  deleteCctvCameraAction,
  toggleCctvCameraAction,
  updateCctvCameraAction,
} from "@/lib/actions/cctv";
import { CctvRecordControl } from "@/components/cctv-record-control";
import {
  AnimatedCollapse,
  FadeIn,
  PulseDot,
  Stagger,
  StaggerItem,
} from "@/components/motion";
import { QueryToast } from "@/components/query-toast";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type Props = {
  cameras: CctvCamera[];
  recordableCameraIds: number[];
  canRecord: boolean;
  scopeLabel: string;
  isAdmin: boolean;
  manager: boolean;
  showHistory: boolean;
  historyHref: string;
  notice?: string;
};

const STREAM_LABEL: Record<CctvStreamType, string> = {
  embed: "Web / Embed",
  hls: "HLS (.m3u8)",
  mjpeg: "MJPEG",
};

const NOTICES: Record<
  string,
  { text: string; tone: "success" | "error" | "warning" }
> = {
  created: { text: "Kamera berhasil ditambahkan.", tone: "success" },
  updated: { text: "Pengaturan kamera berhasil diperbarui.", tone: "success" },
  deleted: { text: "Kamera berhasil dihapus.", tone: "success" },
  invalid: {
    text: "Periksa kembali nama, lokasi, dan URL stream. URL tidak boleh memuat username atau password.",
    tone: "warning",
  },
  "missing-region": {
    text: "Wilayah akun pengurus belum dikonfigurasi.",
    tone: "warning",
  },
  "not-found": {
    text: "Kamera tidak ditemukan atau di luar wilayah Anda.",
    tone: "error",
  },
};

function CameraForm({
  camera,
  scopeLabel,
  isAdmin,
  onClose,
}: {
  camera?: CctvCamera;
  scopeLabel: string;
  isAdmin: boolean;
  onClose?: () => void;
}) {
  return (
    <form
      action={camera ? updateCctvCameraAction : createCctvCameraAction}
      className="grid gap-4 sm:grid-cols-2"
    >
      {camera && <input type="hidden" name="id" value={camera.id} />}
      <div className="space-y-1.5">
        <Label htmlFor="cctv-name">Nama kamera</Label>
        <Input
          id="cctv-name"
          name="name"
          required
          maxLength={100}
          defaultValue={camera?.name}
          placeholder="Contoh: Gerbang Utama"
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="cctv-location">Lokasi</Label>
        <Input
          id="cctv-location"
          name="location"
          required
          maxLength={160}
          defaultValue={camera?.location}
          placeholder="Contoh: Pintu masuk RW 01"
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="cctv-type">Jenis stream</Label>
        <select
          id="cctv-type"
          name="stream_type"
          defaultValue={camera?.stream_type ?? "mjpeg"}
          className="h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-900 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
        >
          <option value="mjpeg">IP Webcam / MJPEG</option>
          <option value="embed">Web / Embed URL</option>
          <option value="hls">HLS (.m3u8)</option>
        </select>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="cctv-url">
          URL stream <span className="font-normal text-zinc-400">(opsional)</span>
        </Label>
        <Input
          id="cctv-url"
          name="stream_url"
          type="url"
          defaultValue={camera?.stream_url ?? ""}
          placeholder="http://192.168.1.10:8080/video"
        />
      </div>

      <div className="space-y-1.5 sm:col-span-2">
        <Label htmlFor="cctv-record-url">
          URL sumber rekaman langsung{" "}
          <span className="font-normal text-zinc-400">
            (opsional, untuk RTSP atau stream khusus perekam)
          </span>
        </Label>
        <Input
          id="cctv-record-url"
          name="record_url"
          type="text"
          defaultValue={camera?.record_url ?? ""}
          placeholder="rtsp://192.168.1.10:554/stream1"
        />
        <p className="text-xs text-zinc-500">
          Jika diisi, URL ini menjadi sumber rekaman. Jika kosong, MJPEG/HLS
          memakai URL stream. Jangan masukkan username/password ke URL.
        </p>
      </div>

      <div className="space-y-1.5 sm:col-span-2">
        <Label htmlFor="cctv-desc">Keterangan</Label>
        <textarea
          id="cctv-desc"
          name="description"
          maxLength={500}
          rows={2}
          defaultValue={camera?.description ?? ""}
          placeholder="Catatan posisi atau area pantauan"
          className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
        />
      </div>

      {isAdmin && (
        <div className="grid gap-4 rounded-xl border border-zinc-200 bg-zinc-50 p-4 sm:col-span-2 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="cctv-rw">
              RW tujuan{" "}
              <span className="font-normal text-zinc-400">
                (kosong = semua RW)
              </span>
            </Label>
            <Input
              id="cctv-rw"
              name="target_rw"
              inputMode="numeric"
              maxLength={3}
              defaultValue={camera?.rw?.replace(/^0+/, "") ?? ""}
              placeholder="Contoh: 1"
              className="font-mono tabular-nums"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cctv-rt">
              RT tujuan{" "}
              <span className="font-normal text-zinc-400">(opsional)</span>
            </Label>
            <Input
              id="cctv-rt"
              name="target_rt"
              inputMode="numeric"
              maxLength={3}
              defaultValue={camera?.rt?.replace(/^0+/, "") ?? ""}
              placeholder="Contoh: 2"
              className="font-mono tabular-nums"
            />
          </div>
          <p className="text-xs text-zinc-500 sm:col-span-2">
            Jika RW diisi tanpa RT, kamera tampil untuk seluruh RT di RW
            tersebut. RT harus disertai RW.
          </p>
        </div>
      )}

      <label className="flex items-center gap-2 text-xs font-medium text-zinc-700">
        <input
          name="is_active"
          type="checkbox"
          defaultChecked={camera?.is_active ?? true}
          className="h-4 w-4 rounded border-zinc-300 text-primary"
        />
        Kamera aktif
      </label>

      <div className="flex items-center justify-end gap-2 sm:col-span-2">
        {onClose && (
          <Button type="button" variant="outline" onClick={onClose}>
            Batal
          </Button>
        )}
        <Button type="submit">
          {camera ? "Simpan perubahan" : "Simpan kamera"}
        </Button>
      </div>

      <p className="text-xs leading-relaxed text-zinc-500 sm:col-span-2">
        Cakupan kamera: {scopeLabel}. Server SIWARGA harus bisa menjangkau IP
        kamera/NVR di jaringan.
      </p>
    </form>
  );
}

function StreamView({
  camera,
  onZoom,
  zoomed = false,
}: {
  camera: CctvCamera;
  onZoom: (camera: CctvCamera) => void;
  zoomed?: boolean;
}) {
  const [unavailable, setUnavailable] = useState(false);

  if (!camera.is_active) {
    return (
      <div className="grid aspect-video place-items-center bg-slate-50 px-5 text-slate-600">
        <div className="text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl border border-slate-200 bg-white text-slate-400 shadow-sm">
            <Cctv className="h-6 w-6" />
          </span>
          <p className="mt-3 text-sm font-semibold text-slate-700">Kamera nonaktif</p>
          <p className="mt-1 text-xs text-slate-500">Aktifkan kamera untuk menampilkan siaran.</p>
        </div>
      </div>
    );
  }

  if (!camera.stream_url) {
    return (
      <div className="grid aspect-video place-items-center bg-zinc-950 text-zinc-400">
        <div className="text-center">
          <Cctv className="mx-auto h-9 w-9" />
          <p className="mt-2 text-sm font-medium">Stream belum tersedia</p>
        </div>
      </div>
    );
  }

  if (unavailable) {
    return (
      <div className="grid aspect-video place-items-center bg-zinc-950 px-5 text-center text-zinc-300">
        <div>
          <Cctv className="mx-auto h-9 w-9 text-zinc-500" />
          <p className="mt-2 text-sm font-medium">
            Stream tidak dapat dijangkau
          </p>
          <p className="mt-1 text-xs text-zinc-400">
            Pastikan server kamera dan jaringan aktif.
          </p>
        </div>
      </div>
    );
  }

  if (camera.stream_type === "mjpeg") {
    return (
      <div className="relative aspect-video w-full overflow-hidden bg-zinc-950">
        {zoomed ? (
          <div className="grid h-full w-full place-items-center text-sm font-medium text-zinc-400">
            Tayangan dibuka dalam layar penuh
          </div>
        ) : (
          <button
            type="button"
            onClick={() => onZoom(camera)}
            aria-label={`Perbesar tayangan ${camera.name}`}
            className="group absolute inset-0 block h-full w-full cursor-zoom-in"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={camera.stream_url}
              alt={`Tayangan ${camera.name}`}
              onError={() => setUnavailable(true)}
              className="h-full w-full object-contain"
            />
            <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-lg bg-zinc-950/75 px-2.5 py-1.5 text-xs font-medium text-white opacity-0 transition-opacity group-hover:opacity-100">
              <Maximize2 className="h-3.5 w-3.5" />
              Perbesar
            </span>
          </button>
        )}
      </div>
    );
  }

  if (camera.stream_type === "hls") {
    return (
      <div className="relative aspect-video w-full overflow-hidden bg-zinc-950">
        <video
          src={camera.stream_url}
          controls
          autoPlay
          muted
          playsInline
          onError={() => setUnavailable(true)}
          className="h-full w-full object-contain"
        >
          Browser ini belum mendukung pemutaran HLS secara langsung.
        </video>
        <button
          type="button"
          onClick={() => onZoom(camera)}
          aria-label={`Perbesar tayangan ${camera.name}`}
          className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-lg bg-zinc-950/75 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-zinc-950"
        >
          <Maximize2 className="h-3.5 w-3.5" />
          Perbesar
        </button>
      </div>
    );
  }

  return (
    <div className="relative aspect-video w-full overflow-hidden bg-zinc-950">
      <iframe
        src={camera.stream_url}
        title={`Tayangan ${camera.name}`}
        loading="lazy"
        referrerPolicy="no-referrer"
        sandbox="allow-scripts allow-forms"
        allow="autoplay; fullscreen; picture-in-picture"
        allowFullScreen
        scrolling="no"
        className="pointer-events-none h-full w-full overflow-hidden border-0"
      />
      <button
        type="button"
        onClick={() => onZoom(camera)}
        aria-label={`Perbesar tayangan ${camera.name}`}
        className="group absolute inset-0 grid h-full w-full cursor-zoom-in place-items-center bg-transparent"
      >
        <span className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-950/75 px-3 py-1.5 text-xs font-medium text-white opacity-0 transition-opacity group-hover:opacity-100">
          <Maximize2 className="h-3.5 w-3.5" />
          Klik untuk perbesar
        </span>
      </button>
    </div>
  );
}

function CameraCard({
  camera,
  recordable,
  manager,
  zoomed,
  onZoom,
  onEdit,
}: {
  camera: CctvCamera;
  recordable: boolean;
  manager: boolean;
  zoomed: boolean;
  onZoom: (camera: CctvCamera) => void;
  onEdit: (camera: CctvCamera) => void;
}) {
  return (
    <Card className="overflow-hidden transition-colors hover:border-blue-200">
      <div className="relative">
        <StreamView camera={camera} onZoom={onZoom} zoomed={zoomed} />
        {camera.is_active && camera.stream_url && (
          <span className="pointer-events-none absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-md bg-zinc-950/75 px-2 py-1 text-[11px] font-medium text-white backdrop-blur-xs">
            <PulseDot className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Live
          </span>
        )}
      </div>

      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="truncate text-base font-semibold text-zinc-950">
              {camera.name}
            </h2>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-zinc-500">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
              <span className="truncate">{camera.location}</span>
            </p>
          </div>
          {manager && (
            <Badge variant={camera.is_active ? "success" : "secondary"}>
              {camera.is_active ? "Aktif" : "Nonaktif"}
            </Badge>
          )}
        </div>

        {camera.description && (
          <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-zinc-600">
            {camera.description}
          </p>
        )}

        {recordable &&
          camera.is_active &&
          (camera.stream_url || camera.record_url) &&
          (zoomed ? (
            <p className="mt-4 border-t border-zinc-100 pt-4 text-xs text-zinc-500">
              Tutup tayangan layar penuh sebelum mengelola rekaman kamera.
            </p>
          ) : camera.can_record ? (
            <CctvRecordControl
              cameraId={camera.id}
              activeRecordingId={camera.active_recording_id}
            />
          ) : (
            <p className="mt-4 border-t border-zinc-100 pt-4 text-xs text-zinc-500">
              Isi URL sumber rekaman langsung di pengaturan kamera sebelum
              merekam.
            </p>
          ))}

        {camera.can_manage && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-3.5">
            <div className="text-xs text-zinc-500">
              <span className="font-medium text-zinc-700">
                {STREAM_LABEL[camera.stream_type]}
              </span>
              <span className="mx-1.5">·</span>
              <span className="font-mono tabular-nums">
                {camera.rw
                  ? `RW ${camera.rw}${camera.rt ? ` / RT ${camera.rt}` : ""}`
                  : "Semua wilayah"}
              </span>
            </div>

            <div className="flex items-center gap-1">
              <form action={toggleCctvCameraAction}>
                <input type="hidden" name="id" value={camera.id} />
                <input
                  type="hidden"
                  name="active"
                  value={camera.is_active ? "0" : "1"}
                />
                <Button
                  type="submit"
                  variant="ghost"
                  size="sm"
                  className="h-8 gap-1 px-2 text-xs text-zinc-600"
                >
                  <Power className="h-3.5 w-3.5" />
                  {camera.is_active ? "Nonaktifkan" : "Aktifkan"}
                </Button>
              </form>

              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => onEdit(camera)}
                title="Edit kamera"
              >
                <Pencil className="h-4 w-4 text-zinc-500" />
              </Button>

              <form action={deleteCctvCameraAction}>
                <input type="hidden" name="id" value={camera.id} />
                <Button
                  type="submit"
                  variant="ghost"
                  size="icon-sm"
                  onClick={(event) => {
                    if (!window.confirm(`Hapus kamera ${camera.name}?`)) {
                      event.preventDefault();
                    }
                  }}
                  title="Hapus kamera"
                  className="text-zinc-500 hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </form>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function CctvWorkspace({
  cameras,
  recordableCameraIds,
  canRecord: _canRecord,
  scopeLabel,
  isAdmin,
  manager,
  showHistory,
  historyHref,
  notice,
}: Props) {
  void _canRecord;
  const [showCreate, setShowCreate] = useState(Boolean(notice === "invalid"));
  const [editingCamera, setEditingCamera] = useState<CctvCamera | null>(null);
  const [previewCamera, setPreviewCamera] = useState<CctvCamera | null>(null);
  const [previewDimensions, setPreviewDimensions] = useState<{ width: number; height: number } | null>(null);

  const noticeData = notice ? NOTICES[notice] : null;

  return (
    <div className="space-y-6">
      {noticeData && (
        <QueryToast message={noticeData.text} tone={noticeData.tone} />
      )}

      <FadeIn>
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-zinc-200 pb-5">
          <div>
            <div className="flex items-center gap-2">
              <Badge variant="default">Pemantauan lingkungan</Badge>
              <Badge variant="outline" className="text-zinc-600">
                {scopeLabel}
              </Badge>
            </div>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-zinc-950">
              {manager ? "Kelola CCTV" : "CCTV lingkungan"}
            </h1>
            <p className="mt-1 text-sm text-zinc-500">
              {manager
                ? `Atur kamera dan sumber stream ${scopeLabel}.`
                : `Lihat kamera aktif di ${scopeLabel}.`}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {showHistory && (
              <Button asChild variant="outline">
                <Link href={historyHref}>
                  <History className="h-4 w-4" />
                  Riwayat rekaman
                </Link>
              </Button>
            )}
            {manager && (
              <Button
                type="button"
                onClick={() => setShowCreate((value) => !value)}
              >
                <Plus className="h-4 w-4" />
                {showCreate ? "Tutup form" : "Tambah kamera"}
              </Button>
            )}
          </div>
        </div>
      </FadeIn>

      <AnimatedCollapse open={showCreate && manager}>
        <Card>
          <CardContent className="p-5 sm:p-6">
            <div className="mb-5">
              <h2 className="text-base font-semibold text-zinc-950">
                Tambah kamera CCTV
              </h2>
              <p className="mt-1 text-xs text-zinc-500">
                Isi identitas kamera dan URL stream yang bisa diakses browser.
              </p>
            </div>
            <CameraForm
              scopeLabel={scopeLabel}
              isAdmin={isAdmin}
              onClose={() => setShowCreate(false)}
            />
          </CardContent>
        </Card>
      </AnimatedCollapse>

      {cameras.length ? (
        <Stagger className="grid items-start gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {cameras.map((camera) => (
            <StaggerItem key={camera.id}>
              <CameraCard
                camera={camera}
                recordable={recordableCameraIds.includes(camera.id)}
                manager={manager}
                zoomed={previewCamera?.id === camera.id}
                onZoom={(camera) => {
                  setPreviewDimensions(null);
                  setPreviewCamera(camera);
                }}
                onEdit={setEditingCamera}
              />
            </StaggerItem>
          ))}
        </Stagger>
      ) : (
        <Card className="border-dashed">
          <CardContent className="px-6 py-16 text-center">
            <Cctv className="mx-auto h-10 w-10 text-zinc-300" />
            <h2 className="mt-3 text-sm font-semibold text-zinc-900">
              {manager ? "Belum ada kamera terdaftar" : "Belum ada kamera aktif"}
            </h2>
            <p className="mt-1 text-xs text-zinc-500">
              {manager
                ? "Tambahkan kamera untuk mulai mengatur lokasi dan stream CCTV."
                : "Pengurus belum membagikan kamera CCTV untuk wilayah Anda."}
            </p>
          </CardContent>
        </Card>
      )}

      <Dialog
        open={Boolean(previewCamera)}
        onOpenChange={(open) => {
          if (!open) setPreviewCamera(null);
        }}
      >
        <DialogContent
          className={cn(
            "max-h-[calc(100dvh-1rem)] overflow-auto border-zinc-800 bg-zinc-950 p-3 text-white sm:p-4",
            previewDimensions
              ? "w-fit max-w-[calc(100vw-1rem)]"
              : previewCamera?.stream_type === "embed"
                ? "w-[calc(100vw-1rem)] max-w-none"
                : "w-[calc(100vw-2rem)] max-w-5xl",
          )}
          style={previewDimensions ? {
            width: `min(${previewDimensions.width + 32}px, calc(100vw - 1rem))`,
          } : undefined}
        >
          <DialogHeader>
            <DialogTitle className="text-white">
              {previewCamera?.name}
            </DialogTitle>
            <p className="text-xs text-zinc-400">{previewCamera?.location}</p>
          </DialogHeader>
          {previewCamera && (
            <div className="flex max-h-[calc(100dvh-7rem)] max-w-full items-center justify-center overflow-hidden rounded-xl bg-black">
              {previewCamera.stream_type === "mjpeg" ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={previewCamera.stream_url ?? ""}
                  alt={`Tayangan CCTV ${previewCamera.name} layar penuh`}
                  onLoad={(event) => setPreviewDimensions({
                    width: event.currentTarget.naturalWidth,
                    height: event.currentTarget.naturalHeight,
                  })}
                  className="block h-auto w-auto max-h-[calc(100dvh-7rem)] max-w-full object-contain"
                />
              ) : previewCamera.stream_type === "hls" ? (
                <video
                  src={previewCamera.stream_url ?? ""}
                  controls
                  autoPlay
                  muted
                  playsInline
                  onLoadedMetadata={(event) => setPreviewDimensions({
                    width: event.currentTarget.videoWidth,
                    height: event.currentTarget.videoHeight,
                  })}
                  className="block h-auto w-auto max-h-[calc(100dvh-7rem)] max-w-full object-contain"
                />
              ) : (
                <iframe
                  src={previewCamera.stream_url ?? ""}
                  title={`Tayangan CCTV ${previewCamera.name} layar penuh`}
                  referrerPolicy="no-referrer"
                  sandbox="allow-scripts allow-forms"
                  allow="autoplay; fullscreen; picture-in-picture"
                  allowFullScreen
                  scrolling="no"
                  className="aspect-video max-h-[calc(100dvh-7rem)] w-full border-0"
                />
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(manager && editingCamera)}
        onOpenChange={(open) => {
          if (!open) setEditingCamera(null);
        }}
      >
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Pengaturan kamera: {editingCamera?.name}</DialogTitle>
          </DialogHeader>
          {editingCamera && (
            <CameraForm
              camera={editingCamera}
              scopeLabel={scopeLabel}
              isAdmin={isAdmin}
              onClose={() => setEditingCamera(null)}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
