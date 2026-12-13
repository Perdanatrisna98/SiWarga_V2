export const SURAT_TYPES = [
  "pengantar",
  "domisili",
  "usaha",
  "tidak_mampu",
  "lainnya",
] as const;

export type SuratType = (typeof SURAT_TYPES)[number];
export type SuratStatus = "menunggu" | "diproses" | "disetujui" | "ditolak";

export const SURAT_TYPE_LABEL: Record<SuratType, string> = {
  pengantar: "Surat pengantar",
  domisili: "Surat keterangan domisili",
  usaha: "Surat keterangan usaha",
  tidak_mampu: "Surat keterangan tidak mampu",
  lainnya: "Surat lainnya",
};

export const SURAT_STATUS_LABEL: Record<SuratStatus, string> = {
  menunggu: "Menunggu",
  diproses: "Diproses",
  disetujui: "Disetujui",
  ditolak: "Ditolak",
};

export type PengajuanSurat = {
  id: number;
  type: SuratType;
  title: string;
  purpose: string;
  description: string | null;
  applicant_user_id: number | null;
  applicant_name: string;
  nik: string;
  phone: string | null;
  address: string;
  rw: string;
  rt: string;
  status: SuratStatus;
  officer_note: string | null;
  document_number: string | null;
  processed_name: string | null;
  processed_at: string | null;
  created_at: string;
  rt_approved_name: string | null;
  rt_approved_at: string | null;
  rt_signature_data: string | null;
  rw_approved_name: string | null;
  rw_approved_at: string | null;
  rw_signature_data: string | null;
  admin_approved_name: string | null;
  admin_approved_at: string | null;
  verification_token: string | null;
  signature_hash: string | null;
  signature_created_at: string | null;
};

export function formatSuratDate(value: string | null): string {
  if (!value) return "-";
  const timestamp = value.replace(" ", "T");
  const parsed = new Date(
    `${timestamp}${timestamp.length === 16 ? ":00" : ""}+07:00`,
  );
  if (Number.isNaN(parsed.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(parsed);
}
