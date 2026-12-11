"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { requireSession } from "@/lib/auth";
import { pool } from "@/lib/db";
import type { LaporanStatus, LaporanType } from "@/lib/laporan-types";

const LAPORAN_CATEGORIES = ["keamanan", "kebersihan", "fasilitas", "ketertiban", "lainnya"];
const FOLLOW_UP_STATUSES = ["diproses", "selesai", "ditolak"] as const;

function route(role: string, notice: string) {
  return `/dashboard/${role}/laporan?notice=${notice}`;
}

function refreshLaporan() {
  revalidatePath("/dashboard/warga/laporan");
  revalidatePath("/dashboard/rt/laporan");
  revalidatePath("/dashboard/rw/laporan");
  revalidatePath("/dashboard/admin/laporan");
}

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

async function requireCitizen() {
  const session = await requireSession();
  if (session.role !== "warga") redirect(`/dashboard/${session.role}/laporan`);
  return session;
}

async function requireFollowUpOfficer() {
  const session = await requireSession();
  if (session.role !== "rt" && session.role !== "rw" && session.role !== "admin") {
    redirect(`/dashboard/${session.role}/laporan`);
  }
  if (session.role !== "admin" && (!session.rw || (session.role === "rt" && !session.rt))) {
    redirect(route(session.role, "missing-region"));
  }
  return session;
}

type ResidentRow = RowDataPacket & {
  id: number;
  name: string;
  rw: string;
  rt: string;
  status: string;
};

export async function createLaporanAction(formData: FormData) {
  const session = await requireCitizen();
  const type = text(formData, "type") as LaporanType;
  const [residentRows] = await pool.execute<ResidentRow[]>(
    "SELECT id, name, rw, rt, status FROM warga WHERE user_id = ? LIMIT 1",
    [session.id],
  );
  const resident = residentRows[0];
  if (!resident || resident.status !== "aktif") redirect(route("warga", "profile-required"));

  let category: string | null = null;
  let title: string;
  let description: string;
  let guestName: string | null = null;
  let guestPhone: string | null = null;
  let guestCount: number | null = null;
  let visitAt: string | null = null;
  let destination: string | null = null;
  let vehiclePlate: string | null = null;

  if (type === "laporan") {
    category = text(formData, "category");
    title = text(formData, "title").replace(/\s+/g, " ");
    description = text(formData, "description");
    if (!LAPORAN_CATEGORIES.includes(category)) redirect(route("warga", "invalid"));
    if (title.length < 4 || title.length > 160 || description.length < 10 || description.length > 3000) {
      redirect(route("warga", "invalid"));
    }
  } else if (type === "tamu") {
    guestName = text(formData, "guest_name").replace(/\s+/g, " ");
    guestPhone = text(formData, "guest_phone") || null;
    guestCount = Number(text(formData, "guest_count"));
    visitAt = text(formData, "visit_at");
    destination = text(formData, "destination").replace(/\s+/g, " ");
    vehiclePlate = text(formData, "vehicle_plate").toUpperCase() || null;
    description = text(formData, "description");
    title = `Tamu wajib lapor: ${guestName}`;
    if (
      guestName.length < 3 || guestName.length > 100 ||
      (guestPhone && guestPhone.length > 20) ||
      !Number.isInteger(guestCount) || guestCount < 1 || guestCount > 30 ||
      !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(visitAt) || Number.isNaN(Date.parse(visitAt)) ||
      destination.length < 3 || destination.length > 160 ||
      (vehiclePlate && vehiclePlate.length > 20) ||
      description.length < 5 || description.length > 1000
    ) redirect(route("warga", "invalid"));
    category = "tamu";
  } else {
    redirect(route("warga", "invalid"));
  }

  await pool.execute<ResultSetHeader>(
    `INSERT INTO laporan_warga
       (type, category, title, description, guest_name, guest_phone, guest_count,
        visit_at, destination, vehicle_plate, reporter_user_id, reporter_name, rw, rt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      type,
      category,
      title,
      description,
      guestName,
      guestPhone,
      guestCount,
      visitAt ? `${visitAt.replace("T", " ")}:00` : null,
      destination,
      vehiclePlate,
      session.id,
      resident.name,
      resident.rw.padStart(3, "0"),
      resident.rt.padStart(3, "0"),
    ],
  );

  refreshLaporan();
  redirect(route("warga", "created"));
}

type ReportIdRow = RowDataPacket & { id: number; type: LaporanType; escalated_to: "rw" | "admin" | null };

type FollowUpStatus = (typeof FOLLOW_UP_STATUSES)[number];
type FollowUpActionResult =
  | { ok: true; status: FollowUpStatus; followUpNote: string; followedUpName: string; followedUpAt: string }
  | { ok: false; message: string };

export async function updateLaporanFollowUpAction(input: {
  id: number;
  status: FollowUpStatus;
  note: string;
}): Promise<FollowUpActionResult> {
  const session = await requireFollowUpOfficer();
  const id = Number(input?.id);
  const status = String(input?.status) as FollowUpStatus;
  const note = String(input?.note ?? "").trim();
  if (!Number.isInteger(id) || id < 1 || !FOLLOW_UP_STATUSES.includes(status) || note.length < 3 || note.length > 2000) {
    return { ok: false, message: "Periksa status dan catatan tindak lanjut (minimal 3 karakter)." };
  }

  const rw = session.role === "admin" ? null : session.rw!.padStart(3, "0");
  const rt = session.role === "rt" ? session.rt!.padStart(3, "0") : null;
  const scope = rt ? "id = ? AND rw = ? AND rt = ?" : rw ? "id = ? AND rw = ?" : "id = ?";
  const escalationGuard = rt
    ? "(SELECT to_role FROM laporan_eskalasi WHERE laporan_id = laporan_warga.id ORDER BY id DESC LIMIT 1) IS NULL"
    : "1 = 1";
  const scopeSql = `${scope} AND ${escalationGuard}`;
  const scopeValues: (number | string)[] = rt ? [id, rw!, rt] : rw ? [id, rw] : [id];
  let updateOutcome: "updated" | "not-found" | "follow-up-error" = "follow-up-error";
  let updatedNote = note;
  let followedUpAt = "";
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute<ReportIdRow[]>(
      `SELECT id, type,
              (SELECT to_role FROM laporan_eskalasi
                WHERE laporan_id = laporan_warga.id ORDER BY id DESC LIMIT 1) AS escalated_to
         FROM laporan_warga WHERE ${scopeSql} LIMIT 1 FOR UPDATE`,
      scopeValues,
    );
    if (!rows[0]) {
      await connection.rollback();
      updateOutcome = "not-found";
    } else {
      const escalationMessages: Record<(typeof FOLLOW_UP_STATUSES)[number], string> = {
        diproses: "Eskalasi Anda sedang diproses oleh pengurus.",
        selesai: "Eskalasi Anda telah selesai ditangani. Terima kasih atas laporan Anda.",
        ditolak: "Mohon maaf, permintaan eskalasi Anda belum dapat kami tindak lanjuti.",
      };
      const guestMessages: Record<(typeof FOLLOW_UP_STATUSES)[number], string> = {
        diproses: "Informasi tamu wajib lapor Anda sedang diproses oleh pengurus.",
        selesai: "Informasi tamu wajib lapor telah selesai diproses. Terima kasih telah memberi tahu pengurus.",
        ditolak: "Mohon maaf, informasi tamu wajib lapor Anda tidak dapat kami proses.",
      };
      const automaticMessages = [...Object.values(escalationMessages), ...Object.values(guestMessages)];
      const noteWithoutOldStatus = note
        .split("\n\n")
        .filter((part) => !automaticMessages.includes(part.trim()))
        .join("\n\n");
      const automaticMessage = rows[0].type === "tamu"
        ? guestMessages[status]
        : rows[0].escalated_to
          ? escalationMessages[status]
          : null;
      const residentNote = automaticMessage
        ? [noteWithoutOldStatus, automaticMessage].filter(Boolean).join("\n\n")
        : note;
      updatedNote = residentNote;
      await connection.execute<ResultSetHeader>(
        `UPDATE laporan_warga
            SET status = ?, follow_up_note = ?, followed_up_by = ?, followed_up_name = ?, followed_up_at = CURRENT_TIMESTAMP
          WHERE ${scopeSql}`,
        [status, residentNote, session.id, session.name, ...scopeValues],
      );
      await connection.execute<ResultSetHeader>(
        `UPDATE laporan_eskalasi
            SET status = ?
          WHERE id = (SELECT latest.id FROM (SELECT id FROM laporan_eskalasi WHERE laporan_id = ? ORDER BY id DESC LIMIT 1) latest)`,
        [status === "diproses" ? "diproses" : status === "ditolak" ? "ditolak" : "selesai", id],
      );
      const [updatedAtRows] = await connection.execute<(RowDataPacket & { followed_up_at: string })[]>(
        "SELECT DATE_FORMAT(CURRENT_TIMESTAMP, '%Y-%m-%d %H:%i') AS followed_up_at",
      );
      followedUpAt = updatedAtRows[0]?.followed_up_at ?? "";
      await connection.commit();
      updateOutcome = "updated";
    }
  } catch (error) {
    await connection.rollback();
    console.error("Gagal menyimpan tindak lanjut laporan:", error);
  } finally {
    connection.release();
  }
  if (updateOutcome === "not-found") {
    return { ok: false, message: "Laporan tidak ditemukan atau sudah diteruskan ke pengurus berikutnya." };
  }
  if (updateOutcome !== "updated") {
    return { ok: false, message: "Status gagal disimpan. Periksa koneksi lalu coba lagi." };
  }

  refreshLaporan();
  return {
    ok: true,
    status,
    followUpNote: updatedNote,
    followedUpName: session.name,
    followedUpAt,
  };
}

type EscalationTargetRow = RowDataPacket & {
  id: number;
  status: LaporanStatus;
  escalated_to: "rw" | "admin" | null;
};

export async function escalateLaporanAction(formData: FormData) {
  const session = await requireFollowUpOfficer();
  if (session.role !== "rt") redirect(`/dashboard/${session.role}`);

  const id = Number(text(formData, "id"));
  const note = text(formData, "escalation_note");
  if (!Number.isInteger(id) || id < 1 || note.length < 10 || note.length > 2000) {
    redirect(route(session.role, "invalid"));
  }

  const rw = session.rw!.padStart(3, "0");
  const rt = session.role === "rt" ? session.rt!.padStart(3, "0") : null;
  const scopeSql = rt ? "id = ? AND rw = ? AND rt = ?" : "id = ? AND rw = ?";
  const scopeValues: (number | string)[] = rt ? [id, rw, rt] : [id, rw];
  const toRole = "rw";

  let outcome: "escalated" | "not-found" | "already-escalated" | "closed" | "error" = "error";
  let connection: Awaited<ReturnType<typeof pool.getConnection>> | null = null;
  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();
    const [rows] = await connection.execute<EscalationTargetRow[]>(
      `SELECT laporan_warga.id, laporan_warga.status,
              (SELECT to_role FROM laporan_eskalasi
                WHERE laporan_id = laporan_warga.id ORDER BY id DESC LIMIT 1) AS escalated_to
         FROM laporan_warga
        WHERE ${scopeSql}
        FOR UPDATE`,
      scopeValues,
    );
    const report = rows[0];
    if (!report) {
      outcome = "not-found";
      await connection.rollback();
    } else if (report.status === "selesai" || report.status === "ditolak") {
      outcome = "closed";
      await connection.rollback();
    } else if (report.escalated_to !== null) {
      outcome = "already-escalated";
      await connection.rollback();
    } else {
      await connection.execute<ResultSetHeader>(
        `INSERT INTO laporan_eskalasi
           (laporan_id, from_role, to_role, status, note, actor_user_id, actor_name)
         VALUES (?, ?, ?, 'diproses', ?, ?, ?)`,
        [report.id, session.role, toRole, note, session.id, session.name],
      );
      await connection.execute<ResultSetHeader>(
        `UPDATE laporan_warga
            SET status = CASE WHEN status = 'menunggu' THEN 'diproses' ELSE status END
          WHERE id = ?`,
        [report.id],
      );
      await connection.commit();
      outcome = "escalated";
    }
  } catch (error) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error("Gagal membatalkan transaksi eskalasi laporan:", rollbackError);
      }
    }
    console.error("Gagal mengeskalasi laporan:", error);
    outcome = "error";
  } finally {
    connection?.release();
  }

  if (outcome !== "escalated") redirect(route(session.role, outcome));
  refreshLaporan();
  redirect(route(session.role, "escalated"));
}
