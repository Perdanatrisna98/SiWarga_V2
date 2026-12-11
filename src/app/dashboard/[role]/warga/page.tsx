import type { Metadata } from "next";
import { WargaPageContent, type WargaSearchParams } from "./warga-page-content";

export const metadata: Metadata = { title: "Data Warga" };
export const dynamic = "force-dynamic";

export default async function WargaPage({
  params,
  searchParams,
}: {
  params: Promise<{ role: string }>;
  searchParams: WargaSearchParams;
}) {
  const { role } = await params;
  return WargaPageContent({ role, searchParams });
}
