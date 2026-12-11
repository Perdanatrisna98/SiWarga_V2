import type { Role } from "./roles";

export type PenggunaRecord = {
  id: number;
  name: string;
  email: string;
  role: Role;
  rw: string | null;
  rt: string | null;
  warga_nik: string | null;
  warga_name: string | null;
  profile: PengurusProfile | null;
  created_at: string;
};

export type PengurusProfile = {
  nik: string;
  kk: string | null;
  name: string;
  gender: "L" | "P";
  birth_place: string;
  birth_date: string;
  religion: string;
  marital_status: "belum-menikah" | "menikah" | "cerai-hidup" | "cerai-mati";
  education: string | null;
  occupation: string | null;
  phone: string | null;
  address: string;
};

export type PenggunaStats = {
  total: number;
  admin: number;
  rt: number;
  rw: number;
  warga: number;
};

export function formatPenggunaWilayah(
  role: Role,
  rw: string | null,
  rt: string | null,
): string {
  if (role === "admin") return "Semua wilayah";

  const parts = [
    rw ? `RW ${rw.padStart(3, "0")}` : null,
    rt ? `RT ${rt.padStart(3, "0")}` : null,
  ].filter(Boolean);

  return parts.length > 0 ? parts.join(" / ") : "Belum diatur";
}

export function formatPenggunaDate(date: string): string {
  const parsed = new Date(`${date}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return "-";

  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(parsed);
}
