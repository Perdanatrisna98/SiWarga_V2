import { unlink } from "node:fs/promises";
import path from "node:path";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { pool } from "@/lib/db";

export const runtime = "nodejs";

type RecordingRow = RowDataPacket & { file_path: string; status: "recording" | "ready" | "failed" };

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Sesi tidak valid." }, { status: 401 });
  if (session.role !== "admin" && session.role !== "rw") {
    return NextResponse.json({ error: "Hanya admin dan RW yang dapat menghapus rekaman." }, { status: 403 });
  }

  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1) return NextResponse.json({ error: "Rekaman tidak valid." }, { status: 400 });
  let scopeSql = "";
  const values: (number | string)[] = [id];
  if (session.role === "rw") {
    const rw = session.rw?.padStart(3, "0");
    if (!rw) return NextResponse.json({ error: "Wilayah akun belum dikonfigurasi." }, { status: 403 });
    scopeSql = " AND rw = ?";
    values.push(rw);
  }

  const [rows] = await pool.execute<RecordingRow[]>(
    `SELECT file_path, status FROM cctv_recordings WHERE id = ?${scopeSql} LIMIT 1`,
    values,
  );
  const recording = rows[0];
  if (!recording) return NextResponse.json({ error: "Rekaman tidak ditemukan atau di luar wilayah Anda." }, { status: 404 });
  if (recording.status === "recording") return NextResponse.json({ error: "Hentikan rekaman sebelum menghapusnya." }, { status: 409 });
  if (!/^[a-f0-9-]{36}\.(?:mp4|webm)$/i.test(recording.file_path)) {
    return NextResponse.json({ error: "Lokasi file rekaman tidak valid." }, { status: 500 });
  }

  const [result] = await pool.execute<ResultSetHeader>(
    `DELETE FROM cctv_recordings WHERE id = ?${scopeSql} AND status IN ('ready', 'failed')`,
    values,
  );
  if (!result.affectedRows) return NextResponse.json({ error: "Rekaman sedang berubah. Muat ulang riwayat lalu coba lagi." }, { status: 409 });

  try {
    await unlink(path.join(process.cwd(), "data", "cctv-recordings", recording.file_path));
  } catch (error) {
    if (!(error && typeof error === "object" && "code" in error && error.code === "ENOENT")) {
      console.error("Gagal menghapus file rekaman CCTV:", error);
      return NextResponse.json({ ok: true, warning: "Catatan riwayat dihapus, tetapi file perlu dibersihkan dari penyimpanan server." });
    }
  }
  return NextResponse.json({ ok: true });
}
