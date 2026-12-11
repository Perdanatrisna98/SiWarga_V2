import type { RowDataPacket } from "mysql2";
import { pool } from "@/lib/db";
import type { Session } from "@/lib/session";

export type CctvRecording = {
  id: number;
  camera_id: number | null;
  camera_name: string;
  mime_type: string;
  file_size: number;
  duration_seconds: number;
  status: "recording" | "ready" | "failed";
  failure_reason: string | null;
  rw: string | null;
  rt: string | null;
  recorded_at: string;
};

type RecordingRow = RowDataPacket & CctvRecording;

function scopeWhere(session: Session) {
  if (session.role === "admin") return { sql: "", values: [] as string[] };
  const rw = session.rw?.padStart(3, "0");
  if (!rw) return null;
  if (session.role === "rt") {
    const rt = session.rt?.padStart(3, "0");
    if (!rt) return null;
    return { sql: "WHERE (rw IS NULL OR rw = ?) AND (rt IS NULL OR rt = ?)", values: [rw, rt] };
  }
  if (session.role === "rw") return { sql: "WHERE rw = ?", values: [rw] };
  return null;
}

export async function listCctvRecordings(session: Session): Promise<CctvRecording[]> {
  if (session.role === "warga") return [];
  const scope = scopeWhere(session);
  if (!scope) return [];
  const [rows] = await pool.execute<RecordingRow[]>(
    `SELECT id, camera_id, camera_name, mime_type, file_size, duration_seconds, status, failure_reason, rw, rt,
            DATE_FORMAT(recorded_at, '%Y-%m-%d %H:%i:%s') AS recorded_at
       FROM cctv_recordings ${scope.sql}
      ORDER BY recorded_at DESC, id DESC LIMIT 100`,
    scope.values,
  );
  return rows.map((row) => ({ ...row, id: Number(row.id), camera_id: row.camera_id === null ? null : Number(row.camera_id), file_size: Number(row.file_size), duration_seconds: Number(row.duration_seconds) }));
}
