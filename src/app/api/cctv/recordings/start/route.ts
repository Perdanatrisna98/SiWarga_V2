import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { pool } from "@/lib/db";
import { allocateCctvRecordingFile, startCctvRecorder } from "@/lib/cctv-recorder";

export const runtime = "nodejs";

type CameraRow = RowDataPacket & {
  id: number;
  name: string;
  stream_url: string | null;
  record_url: string | null;
  stream_type: "embed" | "hls" | "mjpeg";
  rw: string | null;
  rt: string | null;
  is_active: number;
};

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Sesi tidak valid." }, { status: 401 });
  if (session.role !== "admin" && session.role !== "rw") {
    return NextResponse.json({ error: "Hanya admin dan RW yang dapat memulai rekaman." }, { status: 403 });
  }

  const body = await request.json().catch(() => null) as { camera_id?: unknown } | null;
  const cameraId = Number(body?.camera_id);
  if (!Number.isInteger(cameraId) || cameraId < 1) return NextResponse.json({ error: "Kamera tidak valid." }, { status: 400 });

  const [cameras] = await pool.execute<CameraRow[]>(
    "SELECT id, name, stream_url, record_url, stream_type, rw, rt, is_active FROM cctv_cameras WHERE id = ? LIMIT 1",
    [cameraId],
  );
  const camera = cameras[0];
  const inScope = camera && (session.role === "admin" || (session.rw && camera.rw === session.rw.padStart(3, "0")));
  if (!camera || !inScope || !camera.is_active) return NextResponse.json({ error: "Kamera tidak ditemukan, tidak aktif, atau di luar RW Anda." }, { status: 404 });

  const sourceUrl = camera.record_url || (camera.stream_type === "embed" ? null : camera.stream_url);
  if (!sourceUrl) return NextResponse.json({ error: "Isi URL sumber rekaman langsung dari kamera/NVR terlebih dahulu." }, { status: 400 });
  let source: URL;
  try {
    source = new URL(sourceUrl);
  } catch {
    return NextResponse.json({ error: "URL sumber rekaman tidak valid." }, { status: 400 });
  }
  if (!["http:", "https:", "rtsp:", "rtsps:"].includes(source.protocol) || source.username || source.password) {
    return NextResponse.json({ error: "Sumber rekaman harus URL HTTP, HTTPS, RTSP, atau RTSPS tanpa kredensial pada URL." }, { status: 400 });
  }

  const [active] = await pool.execute<(RowDataPacket & { id: number })[]>(
    "SELECT id FROM cctv_recordings WHERE camera_id = ? AND status = 'recording' LIMIT 1",
    [cameraId],
  );
  if (active[0]) return NextResponse.json({ error: "Kamera ini sedang direkam.", recording_id: Number(active[0].id) }, { status: 409 });

  const { filename, filePath } = await allocateCctvRecordingFile();
  const [insert] = await pool.execute<ResultSetHeader>(
    `INSERT INTO cctv_recordings
      (camera_id, camera_name, file_path, mime_type, file_size, duration_seconds, status, started_at, rw, rt, recorded_by)
     VALUES (?, ?, ?, 'video/mp4', 0, 0, 'recording', CURRENT_TIMESTAMP, ?, ?, ?)`,
    [camera.id, camera.name, filename, camera.rw, camera.rt, session.id],
  );
  const recordingId = Number(insert.insertId);

  try {
    await startCctvRecorder(recordingId, source.href, filePath);
  } catch (error) {
    const errorCode = error && typeof error === "object" && "code" in error && typeof error.code === "string"
      ? error.code
      : null;
    const failureReason = errorCode ? `FFmpeg gagal dijalankan (${errorCode}).` : "FFmpeg gagal dijalankan.";
    await pool.execute(
      `UPDATE cctv_recordings SET status = 'failed', ended_at = CURRENT_TIMESTAMP,
              failure_reason = ? WHERE id = ?`,
      [failureReason, recordingId],
    );
    console.error("Gagal memulai perekam CCTV:", error);
    const message = errorCode === "ENOENT"
      ? "Binary FFmpeg tidak ditemukan. Restart server SIWARGA agar memakai konfigurasi perekam terbaru."
      : `FFmpeg gagal dimulai${errorCode ? ` (${errorCode})` : ""}. Restart server SIWARGA lalu coba lagi.`;
    return NextResponse.json({ error: message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, recording_id: recordingId });
}
