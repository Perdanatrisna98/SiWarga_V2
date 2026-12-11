import { TambahPengurusPage } from "../../pengguna/baru/page";

export const metadata = { title: "Tambah Pengurus RW" };

export default function TambahRwPage(props: {
  params: Promise<{ role: string }>;
  searchParams: Promise<{ role?: string | string[] }>;
}) {
  return TambahPengurusPage({ ...props, fixedRole: "rw" });
}
