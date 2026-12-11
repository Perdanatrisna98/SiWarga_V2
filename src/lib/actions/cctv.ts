"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { ResultSetHeader } from "mysql2";
import { requireSession } from "@/lib/auth";
import { pool } from "@/lib/db";
import type { CctvStreamType } from "@/lib/cctv";

const STREAM_TYPES: CctvStreamType[] = ["embed", "hls", "mjpeg"];

async function requireCctvManager() {
  const session = await requireSession();
  if (session.role === "warga") redirect("/dashboard/warga");
  if (session.role === "rt") redirect("/dashboard/rt/cctv/history");
  return session;
}

function route(role: string, notice: string) {
  return `/dashboard/${role}/cctv?notice=${notice}`;
}

function refresh(role: string) {
  revalidatePath(`/dashboard/${role}/cctv`);
}

function scopeValues(session: Awaited<ReturnType<typeof requireCctvManager>>, formData: FormData) {
  if (session.role === "admin") {
    const rawRw = String(formData.get("target_rw") ?? "").trim();
    const rawRt = String(formData.get("target_rt") ?? "").trim();
    if ((rawRw && !/^\d{1,3}$/.test(rawRw)) || (rawRt && !/^\d{1,3}$/.test(rawRt)) || (rawRt && !rawRw)) {
      return { rw: null, rt: null, error: true };
    }
    return { rw: rawRw ? rawRw.padStart(3, "0") : null, rt: rawRt ? rawRt.padStart(3, "0") : null, error: false };
  }
  const rw = session.rw?.padStart(3, "0") ?? null;
  const rt = session.role === "rt" ? session.rt?.padStart(3, "0") ?? null : null;
  return { rw, rt, error: false };
}

function ownerFilter(session: Awaited<ReturnType<typeof requireCctvManager>>) {
  if (session.role === "admin") return { sql: "id = ?", values: [] as string[] };
  const rw = session.rw?.padStart(3, "0") ?? null;
  const rt = session.role === "rt" ? session.rt?.padStart(3, "0") ?? null : null;
  if (!rw || (session.role === "rt" && !rt)) return null;
  return session.role === "rt"
    ? { sql: "id = ? AND rw = ? AND rt = ?", values: [rw, rt as string] }
    : { sql: "id = ? AND rw = ?", values: [rw] };
}

function readStream(formData: FormData) {
  const streamType = String(formData.get("stream_type") ?? "embed") as CctvStreamType;
  const streamUrl = String(formData.get("stream_url") ?? "").trim();
  if (!STREAM_TYPES.includes(streamType)) return { error: "Tipe stream tidak valid." };
  if (!streamUrl) return { streamType, streamUrl: null };
  try {
    const url = new URL(streamUrl);
    if (!(["http:", "https:"].includes(url.protocol)) || url.username || url.password) {
      return { error: "Gunakan URL web HTTP/HTTPS tanpa username atau password di URL." };
    }
  } catch {
    return { error: "URL stream tidak valid." };
  }
  return { streamType, streamUrl };
}

function readRecordingUrl(formData: FormData) {
  const value = String(formData.get("record_url") ?? "").trim();
  if (!value) return { recordUrl: null };
  if (value.length > 2000) return { error: "URL sumber rekaman terlalu panjang." };
  try {
    const url = new URL(value);
    if (!["http:", "https:", "rtsp:", "rtsps:"].includes(url.protocol) || url.username || url.password) {
      return { error: "Gunakan URL langsung HTTP, HTTPS, RTSP, atau RTSPS tanpa username/password di URL." };
    }
  } catch {
    return { error: "URL sumber rekaman tidak valid." };
  }
  return { recordUrl: value };
}

export async function createCctvCameraAction(formData: FormData) {
  const session = await requireCctvManager();
  const name = String(formData.get("name") ?? "").trim();
  const location = String(formData.get("location") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const stream = readStream(formData);
  const recording = readRecordingUrl(formData);
  const { rw, rt, error: scopeError } = scopeValues(session, formData);
  if (!name || name.length > 100 || !location || location.length > 160 || description.length > 500 || "error" in stream || "error" in recording || scopeError) {
    redirect(route(session.role, "invalid"));
  }
  if (session.role !== "admin" && (!rw || (session.role === "rt" && !rt))) {
    redirect(route(session.role, "missing-region"));
  }
  await pool.execute<ResultSetHeader>(
    `INSERT INTO cctv_cameras (name, location, description, stream_url, record_url, stream_type, rw, rt, is_active, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [name, location, description || null, stream.streamUrl, recording.recordUrl, stream.streamType, rw, rt,
      formData.get("is_active") === "on" ? 1 : 0, session.id],
  );
  refresh(session.role);
  redirect(route(session.role, "created"));
}

export async function updateCctvCameraAction(formData: FormData) {
  const session = await requireCctvManager();
  const id = Number(formData.get("id"));
  const name = String(formData.get("name") ?? "").trim();
  const location = String(formData.get("location") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const stream = readStream(formData);
  const recording = readRecordingUrl(formData);
  const filter = ownerFilter(session);
  const { rw, rt, error: scopeError } = scopeValues(session, formData);
  if (!Number.isInteger(id) || id < 1 || !filter || !name || name.length > 100 || !location || location.length > 160 || description.length > 500 || "error" in stream || "error" in recording || scopeError) {
    redirect(route(session.role, "invalid"));
  }
  const [result] = await pool.execute<ResultSetHeader>(
    `UPDATE cctv_cameras
        SET name = ?, location = ?, description = ?, stream_url = ?, record_url = ?, stream_type = ?, rw = ?, rt = ?, is_active = ?
      WHERE ${filter.sql}`,
    [name, location, description || null, stream.streamUrl, recording.recordUrl, stream.streamType, rw, rt,
      formData.get("is_active") === "on" ? 1 : 0, id, ...filter.values],
  );
  refresh(session.role);
  redirect(route(session.role, result.affectedRows ? "updated" : "not-found"));
}

export async function toggleCctvCameraAction(formData: FormData) {
  const session = await requireCctvManager();
  const id = Number(formData.get("id"));
  const active = formData.get("active") === "1" ? 1 : 0;
  const filter = ownerFilter(session);
  if (!Number.isInteger(id) || id < 1 || !filter) redirect(route(session.role, "invalid"));
  const [result] = await pool.execute<ResultSetHeader>(
    `UPDATE cctv_cameras SET is_active = ? WHERE ${filter.sql}`,
    [active, id, ...filter.values],
  );
  refresh(session.role);
  redirect(route(session.role, result.affectedRows ? "updated" : "not-found"));
}

export async function deleteCctvCameraAction(formData: FormData) {
  const session = await requireCctvManager();
  const id = Number(formData.get("id"));
  const filter = ownerFilter(session);
  if (!Number.isInteger(id) || id < 1 || !filter) redirect(route(session.role, "invalid"));
  const [result] = await pool.execute<ResultSetHeader>(
    `DELETE FROM cctv_cameras WHERE ${filter.sql}`,
    [id, ...filter.values],
  );
  refresh(session.role);
  redirect(route(session.role, result.affectedRows ? "deleted" : "not-found"));
}
