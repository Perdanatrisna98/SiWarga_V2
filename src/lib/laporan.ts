import type { RowDataPacket } from "mysql2";
import { pool } from "@/lib/db";
import type { Session } from "@/lib/session";
import type {
  LaporanEscalation,
  LaporanRecord,
} from "@/lib/laporan-types";
export {
  formatLaporanDate,
  LAPORAN_STATUS_LABEL,
} from "@/lib/laporan-types";
export type {
  EscalationRole,
  LaporanEscalation,
  LaporanRecord,
  LaporanStatus,
  LaporanType,
} from "@/lib/laporan-types";

type LaporanRow = RowDataPacket & Omit<LaporanRecord, "id" | "guest_count" | "reporter_user_id"> & {
  id: number;
  guest_count: number | null;
  reporter_user_id: number | null;
};

type EscalationRow = RowDataPacket & LaporanEscalation & { laporan_id: number };

export async function listLaporan(session: Session): Promise<LaporanRecord[]> {
  let where: string;
  const values: (number | string)[] = [];
  const rw = session.rw?.padStart(3, "0");

  if (session.role === "warga") {
    where = "WHERE reporter_user_id = ?";
    values.push(session.id);
  } else if (session.role === "rt" && rw && session.rt) {
    where = "WHERE rw = ? AND rt = ?";
    values.push(rw, session.rt.padStart(3, "0"));
  } else if (session.role === "rw" && rw) {
    where = "WHERE rw = ?";
    values.push(rw);
  } else if (session.role === "admin") {
    where = "";
  } else {
    return [];
  }

  const [rows] = await pool.execute<LaporanRow[]>(
    `SELECT id, type, category, title, description, guest_name, guest_phone,
            guest_count, DATE_FORMAT(visit_at, '%Y-%m-%d %H:%i') AS visit_at,
            destination, vehicle_plate, reporter_user_id, reporter_name, rw, rt,
            laporan_warga.status, follow_up_note, followed_up_name,
            DATE_FORMAT(followed_up_at, '%Y-%m-%d %H:%i') AS followed_up_at,
            DATE_FORMAT(created_at, '%Y-%m-%d %H:%i') AS created_at,
            latest_escalation.to_role AS escalated_to,
            latest_escalation.status AS escalation_status
       FROM laporan_warga
       LEFT JOIN (
         SELECT escalation.laporan_id, escalation.to_role, escalation.status
           FROM laporan_eskalasi escalation
           INNER JOIN (
             SELECT laporan_id, MAX(id) AS latest_id
               FROM laporan_eskalasi
              GROUP BY laporan_id
           ) latest ON latest.latest_id = escalation.id
       ) latest_escalation ON latest_escalation.laporan_id = laporan_warga.id
       ${where}
      ORDER BY CASE laporan_warga.status WHEN 'menunggu' THEN 0 WHEN 'diproses' THEN 1 ELSE 2 END,
               laporan_warga.created_at DESC
      LIMIT 100`,
    values,
  );

  if (!rows.length) return [];
  const reportIds = rows.map((row) => Number(row.id));
  const [historyRows] = await pool.execute<EscalationRow[]>(
    `SELECT laporan_id, from_role, to_role, status, note, actor_name,
            DATE_FORMAT(created_at, '%Y-%m-%d %H:%i') AS created_at
       FROM laporan_eskalasi
      WHERE laporan_id IN (${reportIds.map(() => "?").join(", ")})
      ORDER BY id ASC`,
    reportIds,
  );
  const historyByReport = new Map<number, LaporanEscalation[]>();
  for (const item of historyRows) {
    const entries = historyByReport.get(Number(item.laporan_id)) ?? [];
    entries.push({
      from_role: item.from_role,
      to_role: item.to_role,
      status: item.status,
      note: item.note,
      actor_name: item.actor_name,
      created_at: item.created_at,
    });
    historyByReport.set(Number(item.laporan_id), entries);
  }

  return rows.map((row) => ({
    ...row,
    id: Number(row.id),
    reporter_user_id: row.reporter_user_id === null ? null : Number(row.reporter_user_id),
    guest_count: row.guest_count === null ? null : Number(row.guest_count),
    escalated_to: row.escalated_to,
    escalation_status: row.escalation_status,
    escalation_history: historyByReport.get(Number(row.id)) ?? [],
  }));
}

