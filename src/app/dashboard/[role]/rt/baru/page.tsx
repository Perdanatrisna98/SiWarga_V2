import { TambahPengurusPage } from "../../pengguna/baru/page";

export const metadata = { title: "Tambah Pengurus RT" };

export default function TambahRtPage(props: {
  params: Promise<{ role: string }>;
  searchParams: Promise<{ role?: string | string[] }>;
}) {
  return TambahPengurusPage({ ...props, fixedRole: "rt" });
}
