export type LaporanType = "laporan" | "tamu";
export type LaporanStatus = "menunggu" | "diproses" | "selesai" | "ditolak";
export type EscalationRole = "rt" | "rw" | "admin";

export type LaporanEscalation = {
  from_role: "rt" | "rw";
  to_role: "rw" | "admin";
  status: "diproses" | "selesai" | "ditolak";
  note: string;
  actor_name: string;
  created_at: string;
};

export type LaporanRecord = {
  id: number;
  type: LaporanType;
  category: string | null;
  title: string;
  description: string;
  guest_name: string | null;
  guest_phone: string | null;
  guest_count: number | null;
  visit_at: string | null;
  destination: string | null;
  vehicle_plate: string | null;
  reporter_user_id: number | null;
  reporter_name: string;
  rw: string;
  rt: string;
  status: LaporanStatus;
  follow_up_note: string | null;
  followed_up_name: string | null;
  followed_up_at: string | null;
  created_at: string;
  escalated_to: "rw" | "admin" | null;
  escalation_status: "diproses" | "selesai" | null;
  escalation_history: LaporanEscalation[];
};

export const LAPORAN_STATUS_LABEL: Record<LaporanStatus, string> = {
  menunggu: "Menunggu",
  diproses: "Diproses",
  selesai: "Selesai",
  ditolak: "Ditolak",
};

export function formatLaporanDate(value: string | null): string {
  if (!value) return "-";
  const parsed = new Date(`${value.replace(" ", "T")}:00+07:00`);
  if (Number.isNaN(parsed.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(parsed);
}
