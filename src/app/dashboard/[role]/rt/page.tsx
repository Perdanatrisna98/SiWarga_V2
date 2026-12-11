import { PengurusPage } from "../pengguna/page";

export const metadata = { title: "Data RT" };

export default function DataRtPage(props: {
  params: Promise<{ role: string }>;
  searchParams: Promise<{
    q?: string | string[];
    role?: string | string[];
    rw?: string | string[];
    rt?: string | string[];
    page?: string | string[];
    notice?: string | string[];
  }>;
}) {
  return PengurusPage({ ...props, category: "rt" });
}
