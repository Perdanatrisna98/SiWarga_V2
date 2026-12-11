"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { requireSession } from "@/lib/auth";
import { pool } from "@/lib/db";
import { deleteInformationImage, saveInformationImage } from "@/lib/informasi-uploads";
import type { InformasiCategory } from "@/lib/informasi";

const CATEGORIES: InformasiCategory[] = ["pengumuman", "kegiatan", "galeri"];

async function requireManager() {
  const session = await requireSession();
  if (session.role === "warga") redirect("/dashboard/warga");
  return session;
}

function refreshInformation(sessionRole: string) {
  revalidatePath(`/dashboard/${sessionRole}/informasi`);
  revalidatePath("/dashboard/warga/informasi");
}

function approvalFilter(session: Awaited<ReturnType<typeof requireManager>>) {
  if (session.role === "admin") return { sql: "id = ?", values: [] as string[] };
  const rw = session.rw?.padStart(3, "0");
  if (!rw) return null;
  if (session.role === "rt") {
    const rt = session.rt?.padStart(3, "0");
    if (!rt) return null;
    return { sql: "id = ? AND rw = ? AND rt = ?", values: [rw, rt] };
  }
  return { sql: "id = ? AND rw = ?", values: [rw] };
}

export async function createInformationAction(formData: FormData) {
  const session = await requireManager();
  const category = String(formData.get("category") ?? "") as InformasiCategory;
  const title = String(formData.get("title") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  const eventRaw = String(formData.get("event_at") ?? "").trim();
  const published = formData.get("is_published") === "on" ? 1 : 0;
  const important = formData.get("is_important") === "on" ? 1 : 0;
  const requiresApproval = category === "pengumuman" && important === 1;

  if (!CATEGORIES.includes(category)) redirect(`/dashboard/${session.role}/informasi?notice=invalid`);
  if (!title || title.length > 160 || !body || body.length > 5000) {
    redirect(`/dashboard/${session.role}/informasi?notice=invalid`);
  }
  if (category === "kegiatan" && !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(eventRaw)) {
    redirect(`/dashboard/${session.role}/informasi?notice=event-date-required`);
  }
  if (eventRaw && !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(eventRaw)) {
    redirect(`/dashboard/${session.role}/informasi?notice=invalid`);
  }

  const upload = await saveInformationImage(formData.get("image"));
  if ("error" in upload) redirect(`/dashboard/${session.role}/informasi?notice=image-error`);
  if (category === "galeri" && !upload.path) {
    redirect(`/dashboard/${session.role}/informasi?notice=photo-required`);
  }

  const rw = session.role === "admin" ? null : session.rw?.padStart(3, "0") ?? null;
  const rt = session.role === "rt" ? session.rt?.padStart(3, "0") ?? null : null;
  if (session.role !== "admin" && (!rw || (session.role === "rt" && !rt))) {
    await deleteInformationImage(upload.path);
    redirect(`/dashboard/${session.role}/informasi?notice=missing-region`);
  }

  try {
    await pool.execute<ResultSetHeader>(
      `INSERT INTO informasi_warga
        (category, title, body, event_at, image_path, rw, rt, is_published, is_important, approval_status, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [category, title, body, eventRaw ? `${eventRaw.replace("T", " ")}:00` : null,
        upload.path, rw, rt, requiresApproval ? 0 : published, important,
        requiresApproval ? "pending" : "not_required", session.id],
    );
  } catch (error) {
    await deleteInformationImage(upload.path);
    console.error("Gagal membuat informasi warga:", error);
    redirect(`/dashboard/${session.role}/informasi?notice=save-error`);
  }

  refreshInformation(session.role);
  redirect(`/dashboard/${session.role}/informasi?notice=${requiresApproval ? "approval-required" : "created"}`);
}

function ownerFilter(session: Awaited<ReturnType<typeof requireManager>>) {
  if (session.role === "admin") return { sql: "id = ?", values: [] as string[] };
  const rw = session.rw?.padStart(3, "0");
  if (!rw) return null;
  if (session.role === "rt") {
    const rt = session.rt?.padStart(3, "0");
    if (!rt) return null;
    return { sql: "id = ? AND rw = ? AND rt = ?", values: [rw, rt] };
  }
  return { sql: "id = ? AND rw = ?", values: [rw] };
}

export async function setInformationPublishedAction(formData: FormData) {
  const session = await requireManager();
  const id = Number(formData.get("id"));
  const published = formData.get("published") === "1" ? 1 : 0;
  const filter = ownerFilter(session);
  if (!Number.isInteger(id) || id < 1 || !filter) redirect(`/dashboard/${session.role}/informasi?notice=invalid`);

  const [rows] = await pool.execute<(RowDataPacket & {
    category: InformasiCategory;
    is_important: number;
    approval_status: string;
  })[]>(
    `SELECT category, is_important, approval_status FROM informasi_warga WHERE ${filter.sql} LIMIT 1`,
    [id, ...filter.values],
  );
  const existing = rows[0];
  if (!existing) redirect(`/dashboard/${session.role}/informasi?notice=not-found`);
  if (published && existing.category === "pengumuman" && existing.is_important && existing.approval_status !== "approved") {
    redirect(`/dashboard/${session.role}/informasi?notice=approval-required`);
  }

  const [result] = await pool.execute<ResultSetHeader>(
    `UPDATE informasi_warga SET is_published = ? WHERE ${filter.sql}`,
    [published, id, ...filter.values],
  );
  refreshInformation(session.role);
  redirect(`/dashboard/${session.role}/informasi?notice=${result.affectedRows ? "updated" : "not-found"}`);
}

type ImageRow = RowDataPacket & { image_path: string | null };

type EditableRow = RowDataPacket & {
  category: InformasiCategory;
  image_path: string | null;
  is_published: number;
};

export async function updateInformationAction(formData: FormData) {
  const session = await requireManager();
  const id = Number(formData.get("id"));
  const title = String(formData.get("title") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  const eventRaw = String(formData.get("event_at") ?? "").trim();
  const important = formData.get("is_important") === "on" ? 1 : 0;
  const filter = ownerFilter(session);
  if (!Number.isInteger(id) || id < 1 || !filter || !title || title.length > 160 || !body || body.length > 5000) {
    redirect(`/dashboard/${session.role}/informasi?notice=invalid`);
  }

  const [rows] = await pool.execute<EditableRow[]>(
    `SELECT category, image_path, is_published FROM informasi_warga WHERE ${filter.sql} LIMIT 1`,
    [id, ...filter.values],
  );
  const existing = rows[0];
  if (!existing) redirect(`/dashboard/${session.role}/informasi?notice=not-found`);
  if (existing.category === "kegiatan" && !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(eventRaw)) {
    redirect(`/dashboard/${session.role}/informasi?notice=event-date-required`);
  }
  if (eventRaw && !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(eventRaw)) {
    redirect(`/dashboard/${session.role}/informasi?notice=invalid`);
  }

  const upload = await saveInformationImage(formData.get("image"));
  if ("error" in upload) redirect(`/dashboard/${session.role}/informasi?notice=image-error`);
  const requiresApproval = existing.category === "pengumuman" && important === 1;
  try {
    const [result] = await pool.execute<ResultSetHeader>(
      `UPDATE informasi_warga
          SET title = ?, body = ?, event_at = ?, is_important = ?, image_path = COALESCE(?, image_path),
              is_published = ?, approval_status = ?, reviewed_by = NULL, reviewed_at = NULL, review_note = NULL
        WHERE ${filter.sql}`,
      [title, body, eventRaw ? `${eventRaw.replace("T", " ")}:00` : null,
        important, upload.path, requiresApproval ? 0 : existing.is_published,
        requiresApproval ? "pending" : "not_required", id, ...filter.values],
    );
    if (result.affectedRows && upload.path) await deleteInformationImage(existing.image_path);
  } catch (error) {
    await deleteInformationImage(upload.path);
    console.error("Gagal memperbarui informasi warga:", error);
    redirect(`/dashboard/${session.role}/informasi?notice=save-error`);
  }

  refreshInformation(session.role);
  redirect(`/dashboard/${session.role}/informasi?notice=${requiresApproval ? "approval-required" : "updated"}`);
}

type ApprovalRow = RowDataPacket & {
  category: InformasiCategory;
  is_important: number;
  approval_status: string;
  created_by: number | null;
};

async function getPendingApproval(session: Awaited<ReturnType<typeof requireManager>>, id: number) {
  const filter = approvalFilter(session);
  if (!Number.isInteger(id) || id < 1 || !filter) return null;
  const [rows] = await pool.execute<ApprovalRow[]>(
    `SELECT category, is_important, approval_status, created_by
       FROM informasi_warga WHERE ${filter.sql} LIMIT 1`,
    [id, ...filter.values],
  );
  const item = rows[0];
  if (!item || item.category !== "pengumuman" || !item.is_important || item.approval_status !== "pending") return null;
  if (session.role !== "admin" && item.created_by === session.id) return null;
  return filter;
}

export async function approveInformationAction(formData: FormData) {
  const session = await requireManager();
  const id = Number(formData.get("id"));
  const filter = await getPendingApproval(session, id);
  if (!filter) redirect(`/dashboard/${session.role}/informasi?notice=not-found`);

  const [result] = await pool.execute<ResultSetHeader>(
    `UPDATE informasi_warga
        SET approval_status = 'approved', is_published = 1,
            reviewed_by = ?, reviewed_at = CURRENT_TIMESTAMP, review_note = NULL
      WHERE ${filter.sql} AND approval_status = 'pending' AND is_important = 1 AND category = 'pengumuman'`,
    [session.id, id, ...filter.values],
  );
  if (!result.affectedRows) redirect(`/dashboard/${session.role}/informasi?notice=not-found`);
  refreshInformation(session.role);
  redirect(`/dashboard/${session.role}/informasi?notice=approved`);
}

export async function rejectInformationAction(formData: FormData) {
  const session = await requireManager();
  const id = Number(formData.get("id"));
  const note = String(formData.get("review_note") ?? "").trim();
  if (note.length < 3 || note.length > 500) redirect(`/dashboard/${session.role}/informasi?notice=review-note-required`);
  const filter = await getPendingApproval(session, id);
  if (!filter) redirect(`/dashboard/${session.role}/informasi?notice=not-found`);

  const [result] = await pool.execute<ResultSetHeader>(
    `UPDATE informasi_warga
        SET approval_status = 'rejected', is_published = 0,
            reviewed_by = ?, reviewed_at = CURRENT_TIMESTAMP, review_note = ?
      WHERE ${filter.sql} AND approval_status = 'pending' AND is_important = 1 AND category = 'pengumuman'`,
    [session.id, note, id, ...filter.values],
  );
  if (!result.affectedRows) redirect(`/dashboard/${session.role}/informasi?notice=not-found`);
  refreshInformation(session.role);
  redirect(`/dashboard/${session.role}/informasi?notice=rejected`);
}

export async function deleteInformationAction(formData: FormData) {
  const session = await requireManager();
  const id = Number(formData.get("id"));
  const filter = ownerFilter(session);
  if (!Number.isInteger(id) || id < 1 || !filter) redirect(`/dashboard/${session.role}/informasi?notice=invalid`);

  const [rows] = await pool.execute<ImageRow[]>(
    `SELECT image_path FROM informasi_warga WHERE ${filter.sql} LIMIT 1`,
    [id, ...filter.values],
  );
  if (!rows[0]) redirect(`/dashboard/${session.role}/informasi?notice=not-found`);

  const [result] = await pool.execute<ResultSetHeader>(
    `DELETE FROM informasi_warga WHERE ${filter.sql}`,
    [id, ...filter.values],
  );
  if (result.affectedRows) await deleteInformationImage(rows[0].image_path);
  refreshInformation(session.role);
  redirect(`/dashboard/${session.role}/informasi?notice=deleted`);
}
