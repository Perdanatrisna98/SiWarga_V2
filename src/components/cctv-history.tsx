import Link from "next/link";
import { Cctv, ChevronLeft, Download } from "lucide-react";
import type { CctvRecording } from "@/lib/cctv-recordings";
import { CctvRecordControl } from "@/components/cctv-record-control";
import { CctvRecordingDeleteButton } from "@/components/cctv-recording-delete-button";
import { FadeIn, Stagger, StaggerItem } from "@/components/motion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

function formatFileSize(bytes: number) {
  return bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function formatDuration(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export function CctvHistory({
  recordings,
  canRecord,
  backHref,
  backLabel = "Kembali ke CCTV",
}: {
  recordings: CctvRecording[];
  canRecord: boolean;
  backHref: string;
  backLabel?: string;
}) {
  return (
    <div className="space-y-6">
      <FadeIn>
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-zinc-200 pb-5">
          <div>
            <Badge variant="default">CCTV lingkungan</Badge>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-zinc-950">
              Riwayat rekaman
            </h1>
            <p className="mt-1 text-sm text-zinc-500">
              <span className="font-mono tabular-nums">
                {recordings.length}
              </span>{" "}
              rekaman terbaru yang dapat Anda akses.
            </p>
          </div>
          <Button asChild variant="outline">
            <Link href={backHref}>
              <ChevronLeft className="h-4 w-4" />
              {backLabel}
            </Link>
          </Button>
        </div>
      </FadeIn>

      {recordings.length ? (
        <Stagger className="grid items-start gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {recordings.map((recording) => (
            <StaggerItem key={recording.id}>
              <Card className="overflow-hidden">
                {recording.status === "ready" ? (
                  <video
                    src={`/api/cctv/recordings/${recording.id}/file`}
                    controls
                    preload="metadata"
                    className="aspect-video w-full bg-zinc-950"
                  />
                ) : (
                  <div className="grid aspect-video place-items-center bg-zinc-950 px-5 text-center text-white">
                    <div>
                      <p className="text-sm font-medium">
                        {recording.status === "recording"
                          ? "Sedang direkam oleh server"
                          : "Rekaman gagal"}
                      </p>
                      {recording.status === "failed" &&
                        recording.failure_reason && (
                          <p className="mt-2 text-xs text-zinc-400">
                            {recording.failure_reason}
                          </p>
                        )}
                    </div>
                  </div>
                )}

                <CardContent className="p-4">
                  <h2 className="font-semibold text-zinc-950">
                    {recording.camera_name}
                  </h2>
                  <p className="mt-1 font-mono text-xs tabular-nums text-zinc-500">
                    {recording.recorded_at} ·{" "}
                    {recording.rw ? `RW ${recording.rw}` : "Semua RW"}
                    {recording.rt ? ` / RT ${recording.rt}` : ""}
                  </p>
                  {recording.status === "ready" && (
                    <p className="mt-2 font-mono text-xs font-medium tabular-nums text-zinc-600">
                      Durasi {formatDuration(recording.duration_seconds)} ·{" "}
                      {formatFileSize(recording.file_size)}
                    </p>
                  )}
                  {recording.status === "recording" &&
                    canRecord &&
                    recording.camera_id !== null && (
                      <CctvRecordControl
                        cameraId={recording.camera_id}
                        activeRecordingId={recording.id}
                      />
                    )}
                  {recording.status === "ready" && (
                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      <Button asChild size="sm" variant="outline">
                        <a href={`/api/cctv/recordings/${recording.id}/file?download=1`}>
                          <Download className="h-4 w-4" />
                          Download
                        </a>
                      </Button>
                      {canRecord && (
                        <CctvRecordingDeleteButton
                          recordingId={recording.id}
                          cameraName={recording.camera_name}
                        />
                      )}
                    </div>
                  )}
                  {canRecord && recording.status === "failed" && (
                    <CctvRecordingDeleteButton
                      recordingId={recording.id}
                      cameraName={recording.camera_name}
                    />
                  )}
                </CardContent>
              </Card>
            </StaggerItem>
          ))}
        </Stagger>
      ) : (
        <Card className="border-dashed">
          <CardContent className="px-6 py-14 text-center">
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-zinc-100 text-zinc-400">
              <Cctv className="h-6 w-6" />
            </span>
            <h2 className="mt-4 text-sm font-semibold text-zinc-900">
              Belum ada hasil rekaman
            </h2>
            <p className="mt-1 text-xs text-zinc-500">
              Rekaman kamera akan muncul di sini setelah disimpan.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
