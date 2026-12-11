import type { Metadata } from "next";
import { WargaPageContent, type WargaSearchParams } from "../../[role]/warga/warga-page-content";

export const metadata: Metadata = { title: "Data Warga RT" };
export const dynamic = "force-dynamic";

export default function RtWargaPage({
  searchParams,
}: {
  searchParams: WargaSearchParams;
}) {
  return WargaPageContent({ role: "rt", searchParams });
}
