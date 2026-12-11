import type { IconName } from "@/components/icons";

export const ROLES = ["admin", "rt", "rw", "warga"] as const;

export type Role = (typeof ROLES)[number];

export type RoleMeta = {
  label: string;
  shortLabel: string;
  description: string;
  greeting: string;
  chip: string;
  soft: string;
  icon: IconName;
  primaryAction: {
    label: string;
    href: string;
  };
  modules: {
    title: string;
    short: string;
    description: string;
    icon: IconName;
    href?: string;
  }[];
};

export const ROLE_META: Record<Role, RoleMeta> = {
  admin: {
    label: "Administrator",
    shortLabel: "Admin",
    description:
      "Pantau data kependudukan, keuangan, layanan surat, dan keamanan lingkungan.",
    greeting: "Pusat kendali sistem",
    chip: "bg-blue-50 text-blue-700 border-blue-200",
    soft: "bg-blue-50 text-blue-700",
    icon: "shield",
    primaryAction: {
      label: "Kelola data warga",
      href: "/dashboard/admin/warga",
    },
    modules: [
      {
        title: "Keuangan & Iuran",
        short: "Keuangan",
        description: "Catat kas, buat tagihan iuran, dan verifikasi bayar.",
        icon: "wallet",
        href: "/dashboard/admin/keuangan",
      },
      {
        title: "Informasi & Galeri",
        short: "Info",
        description: "Kelola pengumuman, jadwal kegiatan, dan arsip foto warga.",
        icon: "images",
        href: "/dashboard/admin/informasi",
      },
      {
        title: "Pemantauan CCTV",
        short: "CCTV",
        description: "Kelola kamera dan pantau stream CCTV lingkungan.",
        icon: "cctv",
        href: "/dashboard/admin/cctv",
      },
      {
        title: "Layanan Surat Digital",
        short: "Layanan",
        description: "Pantau dan proses seluruh pengajuan surat warga.",
        icon: "file",
        href: "/dashboard/admin/layanan",
      },
      {
        title: "Laporan & Eskalasi",
        short: "Laporan",
        description: "Tinjau laporan warga dan tangani eskalasi dari wilayah RW.",
        icon: "megaphone",
        href: "/dashboard/admin/laporan",
      },
    ],
  },
  rt: {
    label: "Pengurus RT",
    shortLabel: "RT",
    description:
      "Verifikasi data warga, surat pengantar, iuran, dan laporan di tingkat RT.",
    greeting: "Operasional wilayah RT",
    chip: "bg-blue-50 text-blue-700 border-blue-200",
    soft: "bg-blue-50 text-blue-700",
    icon: "home",
    primaryAction: {
      label: "Verifikasi surat",
      href: "/dashboard/rt/verifikasi-surat",
    },
    modules: [
      {
        title: "Profil Saya",
        short: "Profil",
        description: "Lihat profil kependudukan dan minta persetujuan perubahan.",
        icon: "user",
        href: "/dashboard/rt/profil",
      },
      {
        title: "Data Warga RT",
        short: "Warga",
        description: "Kelola data warga di lingkungan RT.",
        icon: "users",
        href: "/dashboard/rt/warga",
      },
      {
        title: "Keuangan & Iuran",
        short: "Keuangan",
        description: "Catat kas RT, tagih iuran, dan verifikasi pembayaran.",
        icon: "wallet",
        href: "/dashboard/rt/keuangan",
      },
      {
        title: "Layanan Surat Digital",
        short: "Layanan",
        description: "Periksa dan proses pengajuan surat warga RT.",
        icon: "file",
        href: "/dashboard/rt/layanan",
      },
      {
        title: "Verifikasi Pengajuan Surat",
        short: "Verifikasi Surat",
        description: "Periksa data surat warga sebelum diteruskan ke RW.",
        icon: "check",
        href: "/dashboard/rt/verifikasi-surat",
      },
      {
        title: "Tindak Lanjut & Eskalasi",
        short: "Laporan",
        description: "Tindak lanjuti laporan dan tamu wajib lapor warga RT.",
        icon: "megaphone",
        href: "/dashboard/rt/laporan",
      },
      {
        title: "Informasi & Galeri RT",
        short: "Informasi",
        description: "Kelola pengumuman, jadwal kegiatan, dan arsip foto RT.",
        icon: "images",
        href: "/dashboard/rt/informasi",
      },
      {
        title: "Pemantauan CCTV RT",
        short: "CCTV",
        description: "Lihat live stream dan riwayat rekaman CCTV di wilayah RT Anda.",
        icon: "cctv",
        href: "/dashboard/rt/cctv",
      },
    ],
  },
  rw: {
    label: "Pengurus RW",
    shortLabel: "RW",
    description:
      "Koordinasikan administrasi, persetujuan surat, keuangan, dan laporan lintas RT.",
    greeting: "Koordinasi wilayah RW",
    chip: "bg-blue-50 text-blue-700 border-blue-200",
    soft: "bg-blue-50 text-blue-700",
    icon: "building",
    primaryAction: {
      label: "Verifikasi surat",
      href: "/dashboard/rw/verifikasi-surat",
    },
    modules: [
      {
        title: "Profil Saya",
        short: "Profil",
        description: "Lihat profil kependudukan dan minta persetujuan perubahan.",
        icon: "user",
        href: "/dashboard/rw/profil",
      },
      {
        title: "Data RT di RW",
        short: "Data RT",
        description: "Lihat pengurus RT di wilayah RW Anda.",
        icon: "home",
        href: "/dashboard/rw/rt",
      },
      {
        title: "Data Warga RW",
        short: "Warga",
        description: "Pantau data warga lintas RT di wilayah RW.",
        icon: "users",
        href: "/dashboard/rw/warga",
      },
      {
        title: "Keuangan & Iuran",
        short: "Keuangan",
        description: "Kelola kas RW, tagihan iuran, dan verifikasi bayar.",
        icon: "wallet",
        href: "/dashboard/rw/keuangan",
      },
      {
        title: "Layanan Surat Digital",
        short: "Layanan",
        description: "Pantau dan proses pengajuan surat satu RW.",
        icon: "file",
        href: "/dashboard/rw/layanan",
      },
      {
        title: "Verifikasi Pengajuan Surat",
        short: "Verifikasi Surat",
        description: "Tinjau surat yang sudah diverifikasi RT sebelum diterbitkan.",
        icon: "check",
        href: "/dashboard/rw/verifikasi-surat",
      },
      {
        title: "Tindak Lanjut & Eskalasi",
        short: "Laporan",
        description: "Pantau dan tindak lanjuti laporan warga satu RW.",
        icon: "megaphone",
        href: "/dashboard/rw/laporan",
      },
      {
        title: "Informasi & Galeri RW",
        short: "Informasi",
        description: "Kelola pengumuman, jadwal kegiatan, dan arsip foto RW.",
        icon: "images",
        href: "/dashboard/rw/informasi",
      },
      {
        title: "Pemantauan CCTV RW",
        short: "CCTV",
        description: "Kelola dan pantau kamera di wilayah RW Anda.",
        icon: "cctv",
        href: "/dashboard/rw/cctv",
      },
    ],
  },
  warga: {
    label: "Warga",
    shortLabel: "Warga",
    description:
      "Pantau tagihan iuran, ajukan surat digital, dan ikuti informasi lingkungan.",
    greeting: "Ringkasan layanan warga",
    chip: "bg-blue-50 text-blue-700 border-blue-200",
    soft: "bg-blue-50 text-blue-700",
    icon: "user",
    primaryAction: {
      label: "Ajukan surat",
      href: "/dashboard/warga/layanan",
    },
    modules: [
      {
        title: "Profil Saya",
        short: "Profil",
        description: "Lengkapi data diri dan kependudukan Anda.",
        icon: "user",
        href: "/dashboard/warga/profil",
      },
      {
        title: "Iuran Saya",
        short: "Iuran",
        description: "Pantau tagihan dan kuitansi iuran lingkungan.",
        icon: "receipt",
        href: "/dashboard/warga/iuran",
      },
      {
        title: "Layanan Surat Digital",
        short: "Layanan",
        description: "Ajukan surat administrasi secara digital.",
        icon: "file",
        href: "/dashboard/warga/layanan",
      },
      {
        title: "Layanan Warga",
        short: "Layanan",
        description: "Buat laporan lingkungan dan laporkan tamu yang berkunjung.",
        icon: "megaphone",
        href: "/dashboard/warga/laporan",
      },
      {
        title: "Informasi & Galeri",
        short: "Informasi",
        description: "Baca pengumuman, lihat jadwal, dan arsip foto lingkungan.",
        icon: "images",
        href: "/dashboard/warga/informasi",
      },
      {
        title: "CCTV Lingkungan",
        short: "CCTV",
        description: "Lihat kamera CCTV yang aktif di wilayah Anda.",
        icon: "cctv",
        href: "/dashboard/warga/cctv",
      },
    ],
  },
};

export function isRole(value: unknown): value is Role {
  return typeof value === "string" && (ROLES as readonly string[]).includes(value);
}

export function normalizeRole(value: unknown): Role | null {
  if (typeof value !== "string") return null;
  const normalized = value.toLowerCase();
  return isRole(normalized) ? normalized : null;
}

export function getRoleMeta(role: Role): RoleMeta {
  return ROLE_META[role];
}
