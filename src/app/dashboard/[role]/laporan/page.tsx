import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { LaporanWorkspace } from "@/components/laporan-workspace";
import { requireSession } from "@/lib/auth";
import { listLaporan } from "@/lib/laporan";
import { isRole } from "@/lib/roles";

export const metadata: Metadata = { title: "Layanan Warga" };
export const dynamic = "force-dynamic";

type SearchParams = Promise<{ notice?: string | string[] }>;

function first(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

export default async function LaporanPage({
  params,
  searchParams,
}: {
  params: Promise<{ role: string }>;
  searchParams: SearchParams;
}) {
  const [{ role }, query, session] = await Promise.all([
    params,
    searchParams,
    requireSession(),
  ]);
  if (!isRole(role)) notFound();
  if (session.role !== role) redirect(`/dashboard/${session.role}`);

  const missingRegion = role !== "warga" && role !== "admin" && (!session.rw || (role === "rt" && !session.rt));
  const reports = missingRegion ? [] : await listLaporan(session);
  const regionLabel = role === "warga"
    ? [session.rt ? `RT ${session.rt}` : null, session.rw ? `RW ${session.rw}` : null].filter(Boolean).join(" / ") || "Wilayah belum diatur"
    : role === "admin"
      ? "Semua wilayah"
      : role === "rt"
      ? `RT ${session.rt} / RW ${session.rw}`
      : `RW ${session.rw}`;

  return (
    <LaporanWorkspace
      role={role}
      name={session.name}
      regionLabel={regionLabel}
      reports={reports}
      notice={missingRegion ? "missing-region" : first(query.notice)}
    />
  );
}
