import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { LayananWorkspace } from "@/components/layanan-workspace";
import { requireSession } from "@/lib/auth";
import { listPengajuanSurat } from "@/lib/layanan";
import { isRole } from "@/lib/roles";

export const metadata: Metadata = { title: "Layanan Surat Digital" };
export const dynamic = "force-dynamic";

type SearchParams = Promise<{ notice?: string | string[] }>;

function first(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

export default async function LayananPage({
  params,
  searchParams,
}: {
  params: Promise<{ role: string }>;
  searchParams: SearchParams;
}) {
  const [{ role }, query, session] = await Promise.all([params, searchParams, requireSession()]);
  if (!isRole(role)) notFound();
  if (session.role !== role) redirect(`/dashboard/${session.role}/layanan`);

  const applications = await listPengajuanSurat(session);
  const regionLabel = role === "admin"
    ? "Semua wilayah"
    : role === "rt"
      ? `RT ${session.rt} / RW ${session.rw}`
      : role === "rw"
        ? `RW ${session.rw}`
        : [session.rt ? `RT ${session.rt}` : null, session.rw ? `RW ${session.rw}` : null].filter(Boolean).join(" / ") || "Wilayah belum diatur";

  return (
    <LayananWorkspace
      role={role}
      name={session.name}
      userId={session.id}
      regionLabel={regionLabel}
      applications={applications}
      notice={first(query.notice)}
    />
  );
}
