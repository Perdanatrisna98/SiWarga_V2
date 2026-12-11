import type { Metadata } from "next";
import { WargaPageContent, type WargaSearchParams } from "../../[role]/warga/warga-page-content";

export const metadata: Metadata = { title: "Data Warga RW" };
export const dynamic = "force-dynamic";

export default function RwWargaPage({
  searchParams,
}: {
  searchParams: WargaSearchParams;
}) {
  return WargaPageContent({ role: "rw", searchParams });
}
