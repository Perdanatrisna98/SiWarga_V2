import "server-only";
import { spawn, type ChildProcess } from "node:child_process";
import { mkdir, stat, unlink } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import ffmpegStatic from "ffmpeg-static";
import type { ResultSetHeader } from "mysql2";
import { pool } from "@/lib/db";

const RECORDING_DIR = path.join(process.cwd(), "data", "cctv-recordings");
type ActiveProcess = { child: ChildProcess; closed: Promise<void>; close: () => void; startedAt: number };
type RecorderGlobals = typeof globalThis & { __siwargaCctvRecorders?: Map<number, ActiveProcess> };
const globals = globalThis as RecorderGlobals;
const activeRecorders = globals.__siwargaCctvRecorders ?? new Map<number, ActiveProcess>();
globals.__siwargaCctvRecorders = activeRecorders;

export async function allocateCctvRecordingFile() {
  await mkdir(RECORDING_DIR, { recursive: true });
  const filename = `${randomUUID()}.mp4`;
  return { filename, filePath: path.join(RECORDING_DIR, filename) };
}

export async function startCctvRecorder(recordingId: number, sourceUrl: string, filePath: string) {
  const ffmpeg = process.env.FFMPEG_PATH?.trim() || ffmpegStatic || "ffmpeg";
  const isRtsp = /^rtsps?:/i.test(sourceUrl);
  const args = [
    "-hide_banner", "-loglevel", "error", "-y",
    ...(isRtsp ? ["-rtsp_transport", "tcp"] : []),
    "-i", sourceUrl,
    "-map", "0:v:0", "-map", "0:a?",
    "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-pix_fmt", "yuv420p",
    "-c:a", "aac", "-b:a", "128k",
    "-movflags", "+faststart", "-f", "mp4", filePath,
  ];
  const child = spawn(ffmpeg, args, { stdio: ["pipe", "ignore", "pipe"], windowsHide: true });
  let close!: () => void;
  const closed = new Promise<void>((resolve) => { close = resolve; });
  const entry: ActiveProcess = { child, closed, close, startedAt: Date.now() };
  activeRecorders.set(recordingId, entry);
  let finalized = false;
  let stderrTail = "";
  child.stderr?.on("data", (chunk: Buffer | string) => {
    const value = String(chunk).replaceAll(sourceUrl, "[URL kamera]");
    stderrTail = `${stderrTail}${value}`.slice(-500);
  });
  const finalize = async (code: number | null) => {
    if (finalized) return;
    finalized = true;
    activeRecorders.delete(recordingId);
    const output = await stat(filePath).catch(() => null);
    const ready = code === 0 && Boolean(output?.size);
    const duration = Math.max(0, Math.round((Date.now() - entry.startedAt) / 1000));
    if (!ready) await unlink(filePath).catch(() => undefined);
    await pool.execute<ResultSetHeader>(
      `UPDATE cctv_recordings
          SET status = ?, file_size = ?, duration_seconds = ?, ended_at = CURRENT_TIMESTAMP,
              failure_reason = ?
        WHERE id = ? AND status = 'recording'`,
      [ready ? "ready" : "failed", ready ? output?.size ?? 0 : 0, duration,
        ready ? null : (stderrTail.trim() || "Perekaman berhenti sebelum file selesai disimpan.").slice(-240), recordingId],
    ).catch((error) => console.error("Gagal memperbarui status rekaman CCTV:", error));
    close();
  };
  child.once("error", () => { void finalize(null); });
  child.once("close", (code) => { void finalize(code); });

  await new Promise<void>((resolve, reject) => {
    child.once("spawn", () => resolve());
    child.once("error", (error) => reject(error));
  });
}

export async function stopCctvRecorder(recordingId: number) {
  const entry = activeRecorders.get(recordingId);
  if (!entry) return false;
  try {
    if (entry.child.stdin?.writable) entry.child.stdin.write("q\n");
  } catch {
    entry.child.kill("SIGTERM");
  }
  const forceStop = setTimeout(() => {
    if (entry.child.exitCode === null && !entry.child.killed) entry.child.kill("SIGTERM");
  }, 8000);
  forceStop.unref();
  await Promise.race([entry.closed, new Promise((resolve) => setTimeout(resolve, 12000))]);
  clearTimeout(forceStop);
  return true;
}
