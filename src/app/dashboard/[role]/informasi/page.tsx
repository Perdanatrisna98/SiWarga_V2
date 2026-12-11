import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { InformasiWorkspace } from "@/components/informasi-workspace";
import { requireSession } from "@/lib/auth";
import { listInformasi } from "@/lib/informasi";

export const metadata: Metadata = { title: "Informasi & Galeri" };

export default async function InformasiPage({
  params,
  searchParams,
}: {
  params: Promise<{ role: string }>;
  searchParams: Promise<{ notice?: string }>;
}) {
  const [{ role }, query, session] = await Promise.all([
    params,
    searchParams,
    requireSession(),
  ]);
  if (!["admin", "rt", "rw", "warga"].includes(role)) notFound();
  if (session.role !== role) redirect(`/dashboard/${session.role}/informasi`);

  const manager = session.role !== "warga";
  const items = await listInformasi(session, manager);
  const rw = session.rw?.padStart(3, "0") ?? null;
  const rt = session.rt?.padStart(3, "0") ?? null;
  const scopeLabel = rt ? `RW ${rw} / RT ${rt}` : `RW ${rw}`;

  return (
    <InformasiWorkspace
      items={items}
      manager={manager}
      isAdmin={session.role === "admin"}
      role={session.role}
      rw={rw}
      rt={rt}
      scopeLabel={scopeLabel}
      notice={query.notice}
    />
  );
}
