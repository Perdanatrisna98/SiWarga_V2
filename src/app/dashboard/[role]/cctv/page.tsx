import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { CctvWorkspace } from "@/components/cctv-workspace";
import { requireSession } from "@/lib/auth";
import { listCctvCameras } from "@/lib/cctv";

export const metadata: Metadata = { title: "Pemantauan CCTV" };

export default async function CctvPage({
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
  if (session.role !== role) redirect(`/dashboard/${session.role}`);

  const cameras = await listCctvCameras(session);
  const rw = session.rw?.padStart(3, "0") ?? null;
  const rt = session.rt?.padStart(3, "0") ?? null;
  const scopeLabel = session.role === "admin"
    ? "untuk semua wilayah"
    : rt
      ? `RW ${rw} / RT ${rt}`
      : `RW ${rw}`;

  const recordableCameraIds = session.role === "admin" || session.role === "rw"
    ? cameras.filter((camera) => camera.is_active && camera.can_manage).map((camera) => camera.id)
    : [];
  return <CctvWorkspace cameras={cameras} recordableCameraIds={recordableCameraIds} canRecord={session.role === "admin" || session.role === "rw"} scopeLabel={scopeLabel} isAdmin={session.role === "admin"} manager={session.role === "admin" || session.role === "rw"} showHistory={session.role !== "warga"} historyHref={`/dashboard/${role}/cctv/history`} notice={query.notice} />;
}
