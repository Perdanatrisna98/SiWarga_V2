import { NextResponse } from "next/server";
import {
  getMidtransConfig,
  verifyMidtransQrProxySignature,
} from "@/lib/midtrans";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  const config = getMidtransConfig();
  if (!config) {
    return NextResponse.json({ message: "Midtrans belum dikonfigurasi." }, { status: 503 });
  }

  const params = new URL(request.url).searchParams;
  const target = params.get("target") ?? "";
  const expires = params.get("expires") ?? "";
  const signature = params.get("signature") ?? "";

  if (!verifyMidtransQrProxySignature(target, expires, signature, config.serverKey)) {
    return NextResponse.json({ message: "URL QRIS tidak valid atau sudah kedaluwarsa." }, { status: 403 });
  }

  let targetUrl: URL;
  try {
    targetUrl = new URL(target);
  } catch {
    return NextResponse.json({ message: "Alamat QRIS tidak valid." }, { status: 400 });
  }

  if (
    targetUrl.protocol !== "https:" ||
    targetUrl.origin !== new URL(config.apiBaseUrl).origin ||
    !(
      /^\/v[24]\/qris\//.test(targetUrl.pathname) ||
      /^\/v2\/gopay\//.test(targetUrl.pathname)
    ) ||
    targetUrl.username ||
    targetUrl.password
  ) {
    return NextResponse.json({ message: "Alamat QRIS tidak diizinkan." }, { status: 400 });
  }

  try {
    const response = await fetch(targetUrl, {
      headers: {
        Accept: "image/png",
        Authorization: `Basic ${Buffer.from(`${config.serverKey}:`).toString("base64")}`,
      },
      cache: "no-store",
    });

    if (!response.ok) {
      return NextResponse.json({ message: "Midtrans tidak dapat memuat QRIS." }, { status: 502 });
    }

    const contentType = response.headers.get("content-type")?.split(";")[0] ?? "";
    if (!contentType.startsWith("image/")) {
      return NextResponse.json({ message: "Midtrans tidak mengembalikan gambar QRIS." }, { status: 502 });
    }

    return new Response(await response.arrayBuffer(), {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "no-store",
        "Access-Control-Allow-Origin": "*",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return NextResponse.json({ message: "Gagal menghubungi Midtrans." }, { status: 502 });
  }
}
