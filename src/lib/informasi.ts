import type { RowDataPacket } from "mysql2";
import { pool } from "@/lib/db";
import type { Session } from "@/lib/session";

export type InformasiCategory = "pengumuman" | "kegiatan" | "galeri";
export type InformasiApprovalStatus = "not_required" | "pending" | "approved" | "rejected";
export type InformasiRecord = {
  id: number;
  category: InformasiCategory;
  title: string;
  body: string;
  event_at: string | null;
  image_path: string | null;
  rw: string | null;
  rt: string | null;
  is_published: boolean;
  is_important: boolean;
  approval_status: InformasiApprovalStatus;
  review_note: string | null;
  creator_id: number | null;
  can_approve: boolean;
  created_at: string;
  creator_name: string | null;
};

type InformasiRow = RowDataPacket & Omit<InformasiRecord, "id" | "is_published" | "is_important" | "can_approve"> & {
  id: number;
  is_published: number;
  is_important: number;
  creator_id: number | null;
};

export async function listInformasi(session: Session, manager: boolean) {
  const areaRw = session.rw?.padStart(3, "0") ?? null;
  const areaRt = session.rt?.padStart(3, "0") ?? null;
  let where = "";
  const values: (number | string | null)[] = [];

  if (session.role === "admin") {
    if (!manager) where = "WHERE i.is_published = 1";
  } else if (areaRw) {
    where = manager
      ? "WHERE (i.rw IS NULL OR i.rw = ?) AND (i.rt IS NULL OR ? IS NULL OR i.rt = ?)"
      : "WHERE i.is_published = 1 AND (i.rw IS NULL OR i.rw = ?) AND (i.rt IS NULL OR ? IS NULL OR i.rt = ?)";
    values.push(areaRw, areaRt, areaRt);
  } else {
    where = manager ? "WHERE i.rw IS NULL" : "WHERE i.is_published = 1 AND i.rw IS NULL";
  }

  const [rows] = await pool.execute<InformasiRow[]>(
    `SELECT i.id, i.category, i.title, i.body,
            DATE_FORMAT(i.event_at, '%Y-%m-%d %H:%i') AS event_at,
            i.image_path, i.rw, i.rt, i.is_published, i.is_important,
            i.approval_status, i.review_note, i.created_by AS creator_id,
            DATE_FORMAT(i.created_at, '%Y-%m-%d %H:%i') AS created_at,
            u.name AS creator_name
       FROM informasi_warga i
       LEFT JOIN users u ON u.id = i.created_by ${where}
      ORDER BY i.is_important DESC, i.id DESC
      LIMIT 100`,
    values,
  );

  return rows.map((row) => {
    const isImportant = Boolean(row.is_important);
    const creatorId = row.creator_id === null ? null : Number(row.creator_id);
    const canApprove = manager &&
      row.category === "pengumuman" && isImportant &&
      row.approval_status === "pending" &&
      (session.role === "admin" || (
        creatorId !== session.id &&
        row.rw === areaRw && row.rw !== null &&
        (session.role === "rw" || (session.role === "rt" && row.rt === areaRt))
      ));
    return {
      ...row,
      id: Number(row.id),
      is_published: Boolean(row.is_published),
      is_important: isImportant,
      creator_id: creatorId,
      can_approve: canApprove,
    };
  });
}
