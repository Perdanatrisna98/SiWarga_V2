"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { randomBytes, randomInt } from "node:crypto";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { requireSession } from "@/lib/auth";
import { pool } from "@/lib/db";
import { createSuratSignature, SURAT_TYPES, type PengajuanSurat, type SuratType } from "@/lib/layanan";

function route(role: string, notice: string) {
  return `/dashboard/${role}/layanan?notice=${notice}`;
}

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function refreshLayanan() {
  for (const role of ["admin", "warga", "rt", "rw"]) revalidatePath(`/dashboard/${role}/layanan`);
}

async function requireCitizen() {
  const session = await requireSession();
  if (session.role !== "warga") redirect(`/dashboard/${session.role}/layanan`);
  return session;
}

async function requireStaff() {
  const session = await requireSession();
  if (session.role !== "rt" && session.role !== "rw") {
    redirect(`/dashboard/${session.role}/layanan`);
  }
  if (!session.rw || (session.role === "rt" && !session.rt)) {
    redirect(route(session.role, "missing-region"));
  }
  return session;
}

type ResidentRow = RowDataPacket & {
  name: string;
  nik: string;
  phone: string | null;
  address: string;
  rw: string;
  rt: string;
  status: string;
};

export async function createPengajuanSuratAction(formData: FormData) {
  const session = await requireCitizen();
  const type = text(formData, "type") as SuratType;
  const purpose = text(formData, "purpose");
  const description = text(formData, "description") || null;
  const [rows] = await pool.execute<ResidentRow[]>(
    "SELECT name, nik, phone, address, rw, rt, status FROM warga WHERE user_id = ? LIMIT 1",
    [session.id],
  );
  const resident = rows[0];
  if (!resident || resident.status !== "aktif") redirect(route("warga", "profile-required"));
  if (!SURAT_TYPES.includes(type) || purpose.length < 5 || purpose.length > 500 || (description && description.length > 3000)) {
    redirect(route("warga", "invalid"));
  }

  const title = text(formData, "title").replace(/\s+/g, " ");
  if (title.length < 4 || title.length > 160) redirect(route("warga", "invalid"));

  await pool.execute<ResultSetHeader>(
    `INSERT INTO pengajuan_surat
      (type, title, purpose, description, applicant_user_id, applicant_name, nik,
       phone, address, rw, rt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [type, title, purpose, description, session.id, resident.name, resident.nik,
      resident.phone, resident.address, resident.rw.padStart(3, "0"), resident.rt.padStart(3, "0")],
  );
  refreshLayanan();
  redirect(route("warga", "created"));
}

type SuratIdRow = RowDataPacket & { id: number };

type Scope = { sql: string; values: (string | number)[] };
function scopeFor(session: Awaited<ReturnType<typeof requireStaff>>): Scope {
  const rw = session.rw!.padStart(3, "0");
  if (session.role === "rt") return { sql: "id = ? AND rw = ? AND rt = ?", values: [rw, session.rt!.padStart(3, "0")] };
  return { sql: "id = ? AND rw = ?", values: [rw] };
}

const SURAT_NUMBER_PREFIX: Record<SuratType, string> = {
  pengantar: "SP",
  domisili: "SKD",
  usaha: "SKU",
  tidak_mampu: "SKTM",
  lainnya: "SKL",
};

async function generateDocumentNumber(application: PengajuanSurat) {
  const prefix = SURAT_NUMBER_PREFIX[application.type];
  const year = new Intl.DateTimeFormat("en", { year: "numeric", timeZone: "Asia/Jakarta" }).format(new Date());
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const number = `${prefix}/${randomInt(100000, 1000000)}/RT-${application.rt}/RW-${application.rw}/${year}`;
    const [existing] = await pool.execute<RowDataPacket[]>(
      "SELECT id FROM pengajuan_surat WHERE document_number = ? LIMIT 1",
      [number],
    );
    if (!existing.length) return number;
  }
  throw new Error("Gagal membuat nomor surat unik.");
}

async function generateVerificationToken() {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const token = randomBytes(32).toString("hex");
    const [existing] = await pool.execute<RowDataPacket[]>(
      "SELECT id FROM pengajuan_surat WHERE verification_token = ? LIMIT 1",
      [token],
    );
    if (!existing.length) return token;
  }
  throw new Error("Gagal membuat kode verifikasi surat yang unik.");
}

export async function updatePengajuanSuratAction(formData: FormData) {
  const session = await requireStaff();
  const id = Number(text(formData, "id"));
  const decision = text(formData, "decision");
  const note = text(formData, "officer_note") || null;
  const scope = scopeFor(session);
  if (!Number.isInteger(id) || id < 1 || !["note", "approve", "reject"].includes(decision) || (note && note.length > 3000)) {
    redirect(route(session.role, "invalid"));
  }
  const [rows] = await pool.execute<(PengajuanSurat & RowDataPacket)[]>(
    `SELECT id, type, title, purpose, description, applicant_user_id, applicant_name, nik,
            phone, address, rw, rt, status, officer_note, document_number, processed_name,
            processed_at, created_at, rt_approved_name,
            DATE_FORMAT(rt_approved_at, '%Y-%m-%d %H:%i:%s') AS rt_approved_at, rw_approved_name,
            DATE_FORMAT(rw_approved_at, '%Y-%m-%d %H:%i:%s') AS rw_approved_at, admin_approved_name,
            DATE_FORMAT(admin_approved_at, '%Y-%m-%d %H:%i:%s') AS admin_approved_at, verification_token,
            rt_signature_data, rw_signature_data, signature_hash, signature_created_at
       FROM pengajuan_surat WHERE ${scope.sql} LIMIT 1`,
    [id, ...scope.values],
  );
  const application = rows[0];
  if (!application) redirect(route(session.role, "not-found"));
  if (application.status === "ditolak" || application.status === "disetujui") redirect(route(session.role, "already-final"));

  if (decision === "note") {
    await pool.execute<ResultSetHeader>(
      `UPDATE pengajuan_surat SET status = 'diproses', officer_note = ?, processed_by = ?, processed_name = ?,
              processed_at = CURRENT_TIMESTAMP WHERE ${scope.sql}`,
      [note, session.id, session.name, id, ...scope.values],
    );
  } else if (decision === "reject") {
    if (session.role === "rt" && application.rt_approved_at) redirect(route(session.role, "already-approved"));
    if (session.role === "rw" && !application.rt_approved_at) redirect(route(session.role, "approval-order"));
    await pool.execute<ResultSetHeader>(
      `UPDATE pengajuan_surat SET status = 'ditolak', officer_note = ?, processed_by = ?, processed_name = ?,
              processed_at = CURRENT_TIMESTAMP WHERE ${scope.sql}`,
      [note, session.id, session.name, id, ...scope.values],
    );
  } else {
    if (session.role === "rw" && !application.rt_approved_at) redirect(route(session.role, "approval-order"));
    if (session.role === "rt" && application.rt_approved_at) redirect(route(session.role, "already-approved"));
    if (session.role === "rw" && application.rw_approved_at) redirect(route(session.role, "already-approved"));
    const signatureData = text(formData, "signature_data");
    if (!/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(signatureData) || signatureData.length > 500_000) redirect(route(session.role, "signature-required"));
    const stageColumn = session.role;
    const final = session.role === "rw";
    const savedDocumentNumber = final
      ? application.document_number || await generateDocumentNumber(application)
      : application.document_number;
    const [updated] = await pool.execute<ResultSetHeader>(
      `UPDATE pengajuan_surat SET status = ?, officer_note = ?, document_number = ?,
              ${stageColumn}_approved_by = ?, ${stageColumn}_approved_name = ?, ${stageColumn}_approved_at = CURRENT_TIMESTAMP,
              ${stageColumn}_signature_data = ?,
              processed_by = ?, processed_name = ?, processed_at = CURRENT_TIMESTAMP
        WHERE ${scope.sql} AND ${stageColumn}_approved_at IS NULL`,
      [final ? "disetujui" : "diproses", note, savedDocumentNumber, session.id, session.name, signatureData, session.id, session.name, id, ...scope.values],
    );
    if (updated.affectedRows !== 1) redirect(route(session.role, "already-approved"));

    if (final) {
      const token = await generateVerificationToken();
      const signedAt = new Date().toISOString();
      await pool.execute<ResultSetHeader>(
        "UPDATE pengajuan_surat SET verification_token = ?, signature_created_at = ? WHERE id = ? AND verification_token IS NULL",
        [token, signedAt, id],
      );
      const [signedRows] = await pool.execute<(PengajuanSurat & RowDataPacket)[]>(
        `SELECT id, type, title, purpose, description, document_number, applicant_name, nik, address, rw, rt,
                rt_approved_name, DATE_FORMAT(rt_approved_at, '%Y-%m-%d %H:%i:%s') AS rt_approved_at,
                rw_approved_name, DATE_FORMAT(rw_approved_at, '%Y-%m-%d %H:%i:%s') AS rw_approved_at,
                admin_approved_name, DATE_FORMAT(admin_approved_at, '%Y-%m-%d %H:%i:%s') AS admin_approved_at,
                rt_signature_data, rw_signature_data, signature_created_at FROM pengajuan_surat WHERE id = ?`, [id],
      );
      const sealed = signedRows[0];
      if (sealed) {
        const signature_hash = createSuratSignature(sealed);
        await pool.execute("UPDATE pengajuan_surat SET signature_hash = ? WHERE id = ?", [signature_hash, id]);
      }
    }
  }
  refreshLayanan();
  redirect(route(session.role, "updated"));
}
