import type { NextRequest } from "next/server";
import { syncMidtransPaymentByOrderId } from "@/lib/midtrans";

export const dynamic = "force-dynamic";

function noticeForOutcome(outcome: string): string {
  if (outcome === "paid") return "midtrans-paid";
  if (outcome === "pending") return "midtrans-pending";
  if (outcome === "failed") return "midtrans-failed";
  return "midtrans-error";
}

export async function GET(request: NextRequest) {
  const orderId =
    request.nextUrl.searchParams.get("order_id") ??
    request.nextUrl.searchParams.get("orderId") ??
    "";

  const result = orderId
    ? await syncMidtransPaymentByOrderId(orderId)
    : { outcome: "error" as const };

  return new Response(null, {
    status: 303,
    headers: {
      Location: `/dashboard/warga/iuran?notice=${noticeForOutcome(
        result.outcome,
      )}`,
    },
  });
}
