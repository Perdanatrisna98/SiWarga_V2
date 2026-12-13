import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { Readable } from "node:stream";
import path from "node:path";
import type { RowDataPacket } from "mysql2";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { pool } from "@/lib/db";

export const runtime = "nodejs";

type FileRow = RowDataPacket & { file_path: string; mime_type: string; camera_name: string; rw: string | null; rt: string | null };

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Sesi tidak valid." }, { status: 401 });
  if (session.role === "warga") return NextResponse.json({ error: "Akses riwayat tidak tersedia." }, { status: 403 });
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1) return NextResponse.json({ error: "Rekaman tidak ditemukan." }, { status: 404 });

  let scopeSql = "";
  const values: (string | number)[] = [id];
  if (session.role === "rt" || session.role === "rw") {
    const rw = session.rw?.padStart(3, "0");
    if (!rw) return NextResponse.json({ error: "Wilayah akun belum dikonfigurasi." }, { status: 403 });
    scopeSql = session.role === "rw" ? " AND rw = ?" : " AND (rw IS NULL OR rw = ?)";
    values.push(rw);
    if (session.role === "rt") {
      const rt = session.rt?.padStart(3, "0");
      if (!rt) return NextResponse.json({ error: "Wilayah akun belum dikonfigurasi." }, { status: 403 });
      scopeSql += " AND (rt IS NULL OR rt = ?)";
      values.push(rt);
    }
  }
  const [rows] = await pool.execute<FileRow[]>(
    `SELECT file_path, mime_type, camera_name, rw, rt FROM cctv_recordings WHERE id = ? AND status = 'ready'${scopeSql} LIMIT 1`,
    values,
  );
  const recording = rows[0];
  if (!recording || path.basename(recording.file_path) !== recording.file_path) {
    return NextResponse.json({ error: "Rekaman tidak ditemukan." }, { status: 404 });
  }
  const filename = path.basename(recording.file_path);
  const extension = path.extname(filename).slice(1).toLowerCase();
  const fullPath = path.join(process.cwd(), "data", "cctv-recordings", filename);
  let size: number;
  try {
    size = (await stat(fullPath)).size;
  } catch {
    return NextResponse.json({ error: "File rekaman tidak tersedia di penyimpanan." }, { status: 404 });
  }
  const range = request.headers.get("range");
  let start = 0;
  let end = size - 1;
  if (range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range);
    if (!match || (!match[1] && !match[2])) {
      return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
    }
    if (match[1]) {
      start = Number(match[1]);
      if (match[2]) end = Number(match[2]);
    } else {
      const suffixLength = Number(match[2]);
      start = Math.max(0, size - suffixLength);
    }
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start > end || start >= size) {
      return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
    }
    end = Math.min(end, size - 1);
  }
  const stream = createReadStream(fullPath, { start, end });
  const download = new URL(request.url).searchParams.get("download") === "1";
  const headers: Record<string, string> = {
    "Content-Type": recording.mime_type,
    "Content-Disposition": `${download ? "attachment" : "inline"}; filename="cctv-${id}.${extension}"`,
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
    "Accept-Ranges": "bytes",
    "Content-Length": String(end - start + 1),
  };
  if (range) headers["Content-Range"] = `bytes ${start}-${end}/${size}`;
  return new Response(Readable.toWeb(stream) as ReadableStream, {
    status: range ? 206 : 200,
    headers,
  });
}
