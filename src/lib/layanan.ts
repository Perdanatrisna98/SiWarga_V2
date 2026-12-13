import "server-only";
import type { RowDataPacket } from "mysql2";
import { pool } from "@/lib/db";
import type { Session } from "@/lib/session";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import type { PengajuanSurat } from "@/lib/layanan-types";

export {
  formatSuratDate,
  SURAT_STATUS_LABEL,
  SURAT_TYPE_LABEL,
  SURAT_TYPES,
} from "@/lib/layanan-types";
export type {
  PengajuanSurat,
  SuratStatus,
  SuratType,
} from "@/lib/layanan-types";

type SuratRow = RowDataPacket & Omit<PengajuanSurat, "id" | "applicant_user_id"> & {
  id: number;
  applicant_user_id: number | null;
};

function mapRow(row: SuratRow): PengajuanSurat {
  return {
    ...row,
    id: Number(row.id),
    applicant_user_id: row.applicant_user_id === null ? null : Number(row.applicant_user_id),
  };
}

export async function listPengajuanSurat(session: Session): Promise<PengajuanSurat[]> {
  let where: string;
  const values: string[] = [];
  const rw = session.rw?.padStart(3, "0");

  if (session.role === "warga") {
    where = "WHERE applicant_user_id = ?";
    values.push(String(session.id));
  } else if (session.role === "rt" && rw && session.rt) {
    where = "WHERE rw = ? AND rt = ?";
    values.push(rw, session.rt.padStart(3, "0"));
  } else if (session.role === "rw" && rw) {
    where = "WHERE rw = ?";
    values.push(rw);
  } else if (session.role === "admin") {
    where = "WHERE 1 = 1";
  } else {
    return [];
  }

  const [rows] = await pool.execute<SuratRow[]>(
    `SELECT id, type, title, purpose, description, applicant_user_id,
            applicant_name, nik, phone, address, rw, rt, status, officer_note,
            document_number, processed_name,
            DATE_FORMAT(processed_at, '%Y-%m-%d %H:%i') AS processed_at,
            rt_approved_name,
            DATE_FORMAT(rt_approved_at, '%Y-%m-%d %H:%i:%s') AS rt_approved_at,
            rt_signature_data,
            rw_approved_name,
            DATE_FORMAT(rw_approved_at, '%Y-%m-%d %H:%i:%s') AS rw_approved_at,
            rw_signature_data,
            admin_approved_name,
            DATE_FORMAT(admin_approved_at, '%Y-%m-%d %H:%i:%s') AS admin_approved_at,
            verification_token, signature_hash, signature_created_at,
            DATE_FORMAT(created_at, '%Y-%m-%d %H:%i') AS created_at
       FROM pengajuan_surat ${where}
      ORDER BY CASE status WHEN 'menunggu' THEN 0 WHEN 'diproses' THEN 1 ELSE 2 END,
               created_at DESC
      LIMIT 200`,
    values,
  );
  return rows.map(mapRow);
}

export async function listVerifikasiPengajuanSurat(session: Session): Promise<PengajuanSurat[]> {
  if (!["rt", "rw"].includes(session.role)) return [];

  const conditions: string[] = ["status NOT IN ('disetujui', 'ditolak')"];
  const values: string[] = [];
  const rw = session.rw?.padStart(3, "0");

  if (session.role === "rt" && rw && session.rt) {
    conditions.push("rw = ?", "rt = ?", "rt_approved_at IS NULL");
    values.push(rw, session.rt.padStart(3, "0"));
  } else if (session.role === "rw" && rw) {
    conditions.push("rw = ?", "rt_approved_at IS NOT NULL", "rw_approved_at IS NULL");
    values.push(rw);
  } else {
    return [];
  }

  const [rows] = await pool.execute<SuratRow[]>(
    `SELECT id, type, title, purpose, description, applicant_user_id,
            applicant_name, nik, phone, address, rw, rt, status, officer_note,
            document_number, processed_name,
            DATE_FORMAT(processed_at, '%Y-%m-%d %H:%i') AS processed_at,
            rt_approved_name,
            DATE_FORMAT(rt_approved_at, '%Y-%m-%d %H:%i:%s') AS rt_approved_at,
            rt_signature_data,
            rw_approved_name,
            DATE_FORMAT(rw_approved_at, '%Y-%m-%d %H:%i:%s') AS rw_approved_at,
            rw_signature_data,
            admin_approved_name,
            DATE_FORMAT(admin_approved_at, '%Y-%m-%d %H:%i:%s') AS admin_approved_at,
            verification_token, signature_hash, signature_created_at,
            DATE_FORMAT(created_at, '%Y-%m-%d %H:%i') AS created_at
       FROM pengajuan_surat
      WHERE ${conditions.join(" AND ")}
      ORDER BY created_at ASC
      LIMIT 200`,
    values,
  );
  return rows.map(mapRow);
}

type SignaturePayload = Pick<PengajuanSurat,
  "id" | "type" | "title" | "purpose" | "description" | "document_number" | "applicant_name" | "nik" | "address" | "rw" | "rt" |
  "rt_approved_name" | "rt_approved_at" | "rw_approved_name" | "rw_approved_at" |
  "rt_signature_data" | "rw_signature_data" |
  "admin_approved_name" | "admin_approved_at" | "signature_created_at"
>;

function signatureSecret() {
  return process.env.SURAT_SIGNING_SECRET || process.env.AUTH_SECRET || "siwarga-dev-secret-change-me-in-production";
}

function signatureMessage(surat: SignaturePayload, includeSignatureImages = true) {
  return JSON.stringify([
    surat.id, surat.type, surat.title, surat.purpose, surat.description, surat.document_number, surat.applicant_name, surat.nik,
    surat.address, surat.rw, surat.rt,
    surat.rt_approved_name, surat.rt_approved_at,
    surat.rw_approved_name, surat.rw_approved_at,
    ...(includeSignatureImages ? [
      surat.rt_signature_data ? createHash("sha256").update(surat.rt_signature_data).digest("hex") : null,
      surat.rw_signature_data ? createHash("sha256").update(surat.rw_signature_data).digest("hex") : null,
    ] : []),
    surat.admin_approved_name, surat.admin_approved_at,
    surat.signature_created_at,
  ]);
}

export function createSuratSignature(surat: SignaturePayload) {
  return createHmac("sha256", signatureSecret()).update(signatureMessage(surat)).digest("hex");
}

export function verifySuratSignature(surat: SignaturePayload, signature: string | null) {
  if (!signature || !/^[a-f0-9]{64}$/i.test(signature)) return false;
  const actual = Buffer.from(signature, "hex");
  const matches = (message: string) => {
    const expected = Buffer.from(createHmac("sha256", signatureSecret()).update(message).digest("hex"), "hex");
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  };
  return matches(signatureMessage(surat)) ||
    (!surat.rt_signature_data && !surat.rw_signature_data && matches(signatureMessage(surat, false)));
}

