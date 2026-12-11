import { NextResponse } from "next/server";
import { handleMidtransNotification } from "@/lib/midtrans";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let payload: unknown;

  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { message: "Payload notifikasi tidak valid." },
      { status: 400 },
    );
  }

  const result = await handleMidtransNotification(payload);

  return NextResponse.json(
    { message: result.message },
    { status: result.status },
  );
}
