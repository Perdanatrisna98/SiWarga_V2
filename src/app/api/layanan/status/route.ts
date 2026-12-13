import { NextResponse } from "next/server";
import type { RowDataPacket } from "mysql2";
import { getSession } from "@/lib/auth";
import { pool } from "@/lib/db";

export const dynamic = "force-dynamic";

type StatusRow = RowDataPacket & {
  id: number;
  status: "menunggu" | "diproses" | "disetujui" | "ditolak";
  officer_note: string | null;
  document_number: string | null;
  processed_name: string | null;
  processed_at: string | null;
  rt_approved_name: string | null;
  rt_approved_at: string | null;
  rw_approved_name: string | null;
  rw_approved_at: string | null;
  verification_token: string | null;
};

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Sesi tidak valid." }, { status: 401 });
  }
  if (session.role !== "warga") {
    return NextResponse.json({ error: "Akses tidak tersedia." }, { status: 403 });
  }

  const [rows] = await pool.execute<StatusRow[]>(
    `SELECT id, status, officer_note, document_number, processed_name,
            DATE_FORMAT(processed_at, '%Y-%m-%d %H:%i') AS processed_at,
            rt_approved_name,
            DATE_FORMAT(rt_approved_at, '%Y-%m-%d %H:%i:%s') AS rt_approved_at,
            rw_approved_name,
            DATE_FORMAT(rw_approved_at, '%Y-%m-%d %H:%i:%s') AS rw_approved_at,
            verification_token
       FROM pengajuan_surat
      WHERE applicant_user_id = ?
      ORDER BY created_at DESC
      LIMIT 200`,
    [session.id],
  );

  return NextResponse.json(
    rows.map((row) => ({ ...row, id: Number(row.id) })),
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
