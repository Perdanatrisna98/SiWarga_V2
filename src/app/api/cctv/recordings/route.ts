import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { listCctvRecordings } from "@/lib/cctv-recordings";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Sesi tidak valid." }, { status: 401 });
  if (session.role === "warga") return NextResponse.json({ error: "Akses riwayat tidak tersedia." }, { status: 403 });
  return NextResponse.json({ recordings: await listCctvRecordings(session) });
}
