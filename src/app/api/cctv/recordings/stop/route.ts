import type { RowDataPacket } from "mysql2";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { pool } from "@/lib/db";
import { stopCctvRecorder } from "@/lib/cctv-recorder";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Sesi tidak valid." }, { status: 401 });
  if (session.role !== "admin" && session.role !== "rw") {
    return NextResponse.json({ error: "Hanya admin dan RW yang dapat menghentikan rekaman." }, { status: 403 });
  }
  const body = await request.json().catch(() => null) as { recording_id?: unknown } | null;
  const recordingId = Number(body?.recording_id);
  if (!Number.isInteger(recordingId) || recordingId < 1) return NextResponse.json({ error: "Rekaman tidak valid." }, { status: 400 });

  let scopeSql = "";
  const values: (number | string)[] = [recordingId];
  if (session.role === "rw") {
    const rw = session.rw?.padStart(3, "0");
    if (!rw) return NextResponse.json({ error: "Wilayah akun belum dikonfigurasi." }, { status: 403 });
    scopeSql = " AND rw = ?";
    values.push(rw);
  }
  const [rows] = await pool.execute<(RowDataPacket & { status: string })[]>(
    `SELECT status FROM cctv_recordings WHERE id = ?${scopeSql} LIMIT 1`,
    values,
  );
  if (!rows[0]) return NextResponse.json({ error: "Rekaman tidak ditemukan atau di luar wilayah Anda." }, { status: 404 });
  if (rows[0].status !== "recording") return NextResponse.json({ ok: true, status: rows[0].status });

  const stopped = await stopCctvRecorder(recordingId);
  if (!stopped) {
    await pool.execute(
      `UPDATE cctv_recordings SET status = 'failed', ended_at = CURRENT_TIMESTAMP,
              failure_reason = 'Proses rekaman tidak lagi berjalan.' WHERE id = ? AND status = 'recording'`,
      [recordingId],
    );
  }
  const [updated] = await pool.execute<(RowDataPacket & { status: string })[]>(
    "SELECT status FROM cctv_recordings WHERE id = ? LIMIT 1",
    [recordingId],
  );
  return NextResponse.json({ ok: true, status: updated[0]?.status ?? "failed" });
}
