import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { CctvHistory } from "@/components/cctv-history";
import { requireSession } from "@/lib/auth";
import { listCctvRecordings } from "@/lib/cctv-recordings";

export const metadata: Metadata = { title: "Riwayat CCTV" };

export default async function CctvHistoryPage({ params }: { params: Promise<{ role: string }> }) {
  const [{ role }, session] = await Promise.all([params, requireSession()]);
  if (!["admin", "rt", "rw"].includes(role)) notFound();
  if (session.role !== role) redirect(`/dashboard/${session.role}`);

  const recordings = await listCctvRecordings(session);
  const isRt = session.role === "rt";
  return <CctvHistory recordings={recordings} canRecord={session.role === "admin" || session.role === "rw"} backHref={`/dashboard/${role}/cctv`} backLabel="Kembali ke CCTV" />;
}
