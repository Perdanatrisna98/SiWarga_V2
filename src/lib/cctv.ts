import type { RowDataPacket } from "mysql2";
import { pool } from "@/lib/db";
import type { Session } from "@/lib/session";

export type CctvStreamType = "embed" | "hls" | "mjpeg";
export type CctvCamera = {
  id: number;
  name: string;
  location: string;
  description: string | null;
  stream_url: string | null;
  record_url: string | null;
  stream_type: CctvStreamType;
  rw: string | null;
  rt: string | null;
  is_active: boolean;
  can_manage: boolean;
  can_record: boolean;
  active_recording_id: number | null;
};

type CctvRow = RowDataPacket & Omit<CctvCamera, "id" | "is_active" | "can_manage" | "can_record" | "active_recording_id"> & {
  id: number;
  is_active: number;
  record_url: string | null;
};

export async function listCctvCameras(session: Session) {
  const values: string[] = [];
  let where = "";
  if (session.role !== "admin") {
    const rw = session.rw?.padStart(3, "0");
    if (!rw) return [];
    if (session.role === "rt") {
      where = "WHERE (rw IS NULL OR rw = ?) AND (rt IS NULL OR rt = ?)";
      values.push(rw, session.rt?.padStart(3, "0") ?? "");
    } else if (session.role === "rw") {
      where = "WHERE rw = ?";
      values.push(rw);
    } else if (session.role === "warga") {
      where = "WHERE (rw IS NULL OR rw = ?) AND is_active = 1";
      values.push(rw);
    } else {
      return [];
    }
  }
  const [rows] = await pool.execute<CctvRow[]>(
    `SELECT id, name, location, description, stream_url, record_url, stream_type, rw, rt, is_active
       FROM cctv_cameras ${where}
      ORDER BY is_active DESC, name ASC, id ASC`,
    values,
  );
  let activeRows: (RowDataPacket & { id: number; camera_id: number })[] = [];
  if (session.role !== "warga") {
    const rw = session.rw?.padStart(3, "0") ?? "";
    const recordingScope = session.role === "admin"
      ? ""
      : session.role === "rw"
        ? " AND rw = ?"
        : " AND (rw IS NULL OR rw = ?)";
    const recordingValues = session.role === "admin" ? [] : [rw];
    const [found] = await pool.execute<(RowDataPacket & { id: number; camera_id: number })[]>(
      `SELECT id, camera_id FROM cctv_recordings
        WHERE status = 'recording'${recordingScope}`,
      recordingValues,
    );
    activeRows = found;
  }
  const activeByCamera = new Map(activeRows.map((row) => [Number(row.camera_id), Number(row.id)]));
  return rows.map((row) => ({
    name: row.name,
    location: row.location,
    description: row.description,
    stream_url: row.stream_url,
    record_url: session.role === "warga" ? null : row.record_url,
    stream_type: row.stream_type,
    rw: row.rw,
    id: Number(row.id),
    rt: row.rt,
    is_active: Boolean(row.is_active),
    can_manage: session.role === "admin" || (
      row.rw !== null && row.rw === session.rw?.padStart(3, "0") &&
      (session.role === "rw" || (session.role === "rt" && row.rt === session.rt?.padStart(3, "0")))
    ),
    can_record: Boolean(row.record_url || (row.stream_type !== "embed" && row.stream_url)),
    active_recording_id: activeByCamera.get(Number(row.id)) ?? null,
  }));
}
