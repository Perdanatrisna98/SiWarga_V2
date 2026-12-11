import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { VerifikasiPengajuanSuratWorkspace } from "@/components/verifikasi-pengajuan-surat-workspace";
import { requireSession } from "@/lib/auth";
import { listVerifikasiPengajuanSurat } from "@/lib/layanan";
import { isRole } from "@/lib/roles";

export const metadata: Metadata = { title: "Verifikasi Pengajuan Surat" };
export const dynamic = "force-dynamic";

export default async function VerifikasiPengajuanSuratPage({
  params,
  searchParams,
}: {
  params: Promise<{ role: string }>;
  searchParams: Promise<{ notice?: string | string[] }>;
}) {
  const [{ role }, query, session] = await Promise.all([params, searchParams, requireSession()]);
  if (!isRole(role)) notFound();
  if (session.role !== role) redirect(`/dashboard/${session.role}/verifikasi-surat`);
  if (role === "warga") redirect("/dashboard/warga/layanan");
  if (role === "admin") redirect("/dashboard/admin/layanan");

  const applications = await listVerifikasiPengajuanSurat(session);
  const regionLabel = role === "rt"
      ? `RT ${session.rt} / RW ${session.rw}`
      : `RW ${session.rw}`;
  const notice = Array.isArray(query.notice) ? query.notice[0] : query.notice;

  return <VerifikasiPengajuanSuratWorkspace role={role as "rt" | "rw"} name={session.name} userId={session.id} regionLabel={regionLabel} applications={applications} notice={notice} />;
}
