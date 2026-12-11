import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { headers } from "next/headers";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { pool } from "./db";
import { revalidateIuranPaths } from "./iuran-refresh";

const SANDBOX_SNAP_BASE_URL = "https://app.sandbox.midtrans.com";
const SANDBOX_API_BASE_URL = "https://api.sandbox.midtrans.com";
const PRODUCTION_SNAP_BASE_URL = "https://app.midtrans.com";
const PRODUCTION_API_BASE_URL = "https://api.midtrans.com";

export type MidtransConfig = {
  serverKey: string;
  clientKey: string;
  isProduction: boolean;
  snapBaseUrl: string;
  apiBaseUrl: string;
  snapScriptUrl: string;
};

export type MidtransSyncOutcome =
  | "paid"
  | "pending"
  | "failed"
  | "ignored"
  | "notfound"
  | "error";

export type MidtransSyncResult = {
  outcome: MidtransSyncOutcome;
  message: string;
};

type MidtransStatusResponse = {
  status_code?: string;
  status_message?: string;
  order_id?: string;
  transaction_id?: string;
  transaction_status?: string;
  fraud_status?: string;
  payment_type?: string;
  gross_amount?: string;
};

export type MidtransCheckoutMethod =
  | "qris"
  | "bca"
  | "bni"
  | "bri"
  | "permata"
  | "cimb"
  | "mandiri"
  | "gopay"
  | "shopeepay"
  | "ovo"
  | "alfamart"
  | "indomaret"
  | "akulaku"
  | "kredivo";

export type MidtransCheckoutInstructions = {
  method: MidtransCheckoutMethod;
  transactionId: string;
  qrUrl?: string;
  bankName?: string;
  accountNumber?: string;
  billerCode?: string;
  billKey?: string;
  paymentCode?: string;
  storeName?: string;
  redirectUrl?: string;
  expiresAt?: string;
};

type MidtransChargeResponse = {
  status_code?: string;
  status_message?: string;
  transaction_id?: string;
  transaction_status?: string;
  va_numbers?: { bank?: string; va_number?: string }[];
  permata_va_number?: string;
  biller_code?: string;
  bill_key?: string;
  expiry_time?: string;
  payment_code?: string;
  store?: string;
  redirect_url?: string;
  actions?: { name?: string; url?: string }[];
};

export type MidtransNotificationPayload = {
  order_id: string;
  status_code: string;
  gross_amount: string;
  signature_key: string;
  transaction_status: string;
  fraud_status?: string;
  payment_type?: string;
  transaction_id?: string;
};

type TagihanRow = RowDataPacket & {
  id: number;
  jenis_name: string;
  warga_name: string;
  periode: string;
  amount: number | string;
  status: string;
  payment_method: string | null;
  midtrans_order_id: string | null;
  transaksi_id: number | null;
  rw: string;
  rt: string;
};

export function getMidtransConfig(): MidtransConfig | null {
  const serverKey = process.env.MIDTRANS_SERVER_KEY?.trim();
  const clientKey = process.env.MIDTRANS_CLIENT_KEY?.trim();

  if (!serverKey || !clientKey) return null;

  const isProduction = process.env.MIDTRANS_IS_PRODUCTION === "true";

  return {
    serverKey,
    clientKey,
    isProduction,
    snapBaseUrl: isProduction ? PRODUCTION_SNAP_BASE_URL : SANDBOX_SNAP_BASE_URL,
    apiBaseUrl: isProduction ? PRODUCTION_API_BASE_URL : SANDBOX_API_BASE_URL,
    snapScriptUrl: `${
      isProduction ? PRODUCTION_SNAP_BASE_URL : SANDBOX_SNAP_BASE_URL
    }/snap/snap.js`,
  };
}

function basicAuth(serverKey: string): string {
  return `Basic ${Buffer.from(`${serverKey}:`).toString("base64")}`;
}

function parseBillIdFromOrderId(orderId: string): number | null {
  const match = /^IURAN-(\d+)-/.exec(orderId);

  if (!match) return null;

  const id = Number(match[1]);

  return Number.isInteger(id) && id > 0 ? id : null;
}

export async function getAppBaseUrl(): Promise<string> {
  const configured =
    process.env.NEXT_PUBLIC_APP_URL?.trim() || process.env.APP_URL?.trim();

  if (configured) {
    return configured.replace(/\/+$/, "");
  }

  const headerStore = await headers();
  const host =
    headerStore.get("x-forwarded-host") ??
    headerStore.get("host") ??
    "localhost:3000";
  const forwardedProto = headerStore.get("x-forwarded-proto");
  const isLocal =
    host.startsWith("localhost") ||
    host.startsWith("127.") ||
    host.startsWith("0.0.0.0");
  const proto = forwardedProto ?? (isLocal ? "http" : "https");

  return `${proto}://${host}`;
}

export async function createSnapTransaction(params: {
  orderId: string;
  amount: number;
  itemId: string;
  itemName: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string | null;
  finishUrl: string;
}): Promise<{ token: string; redirectUrl: string } | { error: string }> {
  const config = getMidtransConfig();

  if (!config) {
    return {
      error:
        "Pembayaran Midtrans belum dikonfigurasi. Hubungi admin untuk mengatur kunci Midtrans.",
    };
  }

  if (!Number.isInteger(params.amount) || params.amount <= 0) {
    return { error: "Nominal tagihan tidak valid untuk pembayaran Midtrans." };
  }

  const [firstName, ...restName] = params.customerName.trim().split(/\s+/);
  const lastName = restName.join(" ").slice(0, 50);

  try {
    const response = await fetch(
      `${config.snapBaseUrl}/snap/v1/transactions`,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          Authorization: basicAuth(config.serverKey),
        },
        body: JSON.stringify({
          transaction_details: {
            order_id: params.orderId,
            gross_amount: params.amount,
          },
          item_details: [
            {
              id: params.itemId,
              price: params.amount,
              quantity: 1,
              name: params.itemName,
            },
          ],
          customer_details: {
            first_name: firstName || "Warga",
            last_name: lastName || undefined,
            email: params.customerEmail,
            phone: params.customerPhone || undefined,
          },
          callbacks: {
            finish: params.finishUrl,
            unfinish: params.finishUrl,
            error: params.finishUrl,
          },
          expiry: {
            unit: "hours",
            duration: 24,
          },
        }),
        cache: "no-store",
      },
    );

    const text = await response.text();
    let data: { token?: string; redirect_url?: string } | null = null;

    try {
      data = JSON.parse(text) as { token?: string; redirect_url?: string };
    } catch {
      data = null;
    }

    if (!response.ok || !data?.token) {
      console.error(
        "Midtrans Snap gagal membuat transaksi:",
        response.status,
        text.slice(0, 500),
      );
      return {
        error:
          "Gagal membuat pembayaran Midtrans. Periksa konfigurasi Midtrans atau coba lagi.",
      };
    }

    return {
      token: data.token,
      redirectUrl: data.redirect_url ?? "",
    };
  } catch (error) {
    console.error("Gagal menghubungi Midtrans Snap:", error);
    return {
      error: "Tidak dapat terhubung ke Midtrans. Periksa koneksi lalu coba lagi.",
    };
  }
}

export async function createCoreApiTransaction(params: {
  method: MidtransCheckoutMethod;
  orderId: string;
  amount: number;
  itemId: string;
  itemName: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string | null;
  payerPhoneNumber?: string | null;
}): Promise<MidtransCheckoutInstructions | { error: string }> {
  const config = getMidtransConfig();
  if (!config) return { error: "Konfigurasi Midtrans belum tersedia." };

  const [firstName, ...restName] = params.customerName.trim().split(/\s+/);
  const body: Record<string, unknown> = {
    transaction_details: {
      order_id: params.orderId,
      gross_amount: params.amount,
    },
    item_details: [{
      id: params.itemId,
      price: params.amount,
      quantity: 1,
      name: params.itemName,
    }],
    customer_details: {
      first_name: firstName || "Warga",
      last_name: restName.join(" ").slice(0, 50) || undefined,
      email: params.customerEmail,
      phone: params.customerPhone || undefined,
    },
  };

  if (params.method === "qris") {
    body.payment_type = "qris";
    body.qris = { acquirer: "gopay" };
  } else if (params.method === "mandiri") {
    body.payment_type = "echannel";
    body.echannel = { bill_info1: "Pembayaran", bill_info2: "Iuran Warga" };
  } else if (params.method === "gopay") {
    body.payment_type = "gopay";
    body.gopay = { enable_callback: true, callback_url: `${await getAppBaseUrl()}/api/midtrans/finish` };
  } else if (params.method === "shopeepay") {
    body.payment_type = "shopeepay";
    body.shopeepay = { callback_url: `${await getAppBaseUrl()}/api/midtrans/finish` };
  } else if (params.method === "ovo") {
    let phone = params.payerPhoneNumber?.replace(/\D/g, "");
    if (!phone) return { error: "Nomor HP wajib diisi untuk pembayaran OVO." };
    if (phone.startsWith("0")) phone = `62${phone.slice(1)}`;
    else if (phone.startsWith("8")) phone = `62${phone}`;
    body.payment_type = "ovo";
    body.ovo = { payer_phone_number: phone };
  } else if (params.method === "alfamart" || params.method === "indomaret") {
    body.payment_type = "cstore";
    body.cstore = { store: params.method };
  } else if (params.method === "akulaku" || params.method === "kredivo") {
    body.payment_type = params.method;
  } else {
    body.payment_type = "bank_transfer";
    body.bank_transfer = { bank: params.method };
  }

  try {
    const response = await fetch(`${config.apiBaseUrl}/v2/charge`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: basicAuth(config.serverKey),
      },
      body: JSON.stringify(body),
      cache: "no-store",
    });
    const text = await response.text();
    let data: MidtransChargeResponse | null = null;
    try {
      data = JSON.parse(text) as MidtransChargeResponse;
    } catch {
      data = null;
    }
    if (!response.ok || !data?.transaction_id) {
      console.error("Midtrans Core API gagal membuat transaksi:", response.status, text.slice(0, 500));
      const reason = data?.status_message?.trim();
      return {
        error: reason
          ? `Midtrans menolak pembayaran: ${reason}`
          : "Midtrans belum dapat membuat instruksi pembayaran. Periksa metode yang aktif atau coba lagi.",
      };
    }

    const instructions: MidtransCheckoutInstructions = {
      method: params.method,
      transactionId: data.transaction_id,
      expiresAt: data.expiry_time,
    };
    if (params.method === "qris" || params.method === "gopay") {
      const qrActions = [
        data.actions?.find((action) => action.name === "generate-qr-code-v2")?.url,
        data.actions?.find((action) => action.name === "generate-qr-code")?.url,
      ].filter((url): url is string => Boolean(url));

      if (qrActions.length === 0) {
        return { error: "Midtrans tidak mengirim QR untuk transaksi ini." };
      }

      let qrTargetUrl: string | null = null;
      for (const qrUrl of qrActions) {
        let parsedQrUrl: URL;
        try {
          parsedQrUrl = new URL(qrUrl);
        } catch {
          continue;
        }

        if (
          parsedQrUrl.origin !== new URL(config.apiBaseUrl).origin ||
          !(
            /^\/v[24]\/qris\//.test(parsedQrUrl.pathname) ||
            (params.method === "gopay" && /^\/v2\/gopay\//.test(parsedQrUrl.pathname))
          )
        ) {
          continue;
        }

        const qrResponse = await fetch(parsedQrUrl, {
          headers: {
            Accept: "image/png",
            Authorization: basicAuth(config.serverKey),
          },
          cache: "no-store",
        });
        if (!qrResponse.ok) continue;

        const mime = qrResponse.headers.get("content-type")?.split(";")[0] ?? "";
        if (!mime.startsWith("image/")) continue;

        // Pastikan endpoint benar-benar mengembalikan gambar sebelum
        // mengeluarkan URL proxy yang dapat dipakai oleh browser/simulator.
        await qrResponse.arrayBuffer();
        qrTargetUrl = parsedQrUrl.href;
        break;
      }

      if (!qrTargetUrl) {
        return { error: "QR pembayaran gagal dimuat dari Midtrans. Silakan coba buat pembayaran kembali." };
      }

      const expires = String(Date.now() + 60 * 60 * 1000);
      const signature = createMidtransQrProxySignature(
        qrTargetUrl,
        expires,
        config.serverKey,
      );
      const publicQrUrl = new URL(
        "/api/midtrans/qris",
        await getAppBaseUrl(),
      );
      publicQrUrl.searchParams.set("target", qrTargetUrl);
      publicQrUrl.searchParams.set("expires", expires);
      publicQrUrl.searchParams.set("signature", signature);
      instructions.qrUrl = publicQrUrl.toString();
      instructions.redirectUrl = data.actions?.find((action) => action.name === "deeplink-redirect")?.url;
    } else if (params.method === "mandiri") {
      instructions.bankName = "Mandiri Bill Payment";
      instructions.billerCode = data.biller_code;
      instructions.billKey = data.bill_key;
    } else if (params.method === "alfamart" || params.method === "indomaret") {
      instructions.paymentCode = data.payment_code;
      instructions.storeName = data.store ?? params.method;
    } else if (["gopay", "shopeepay", "akulaku", "kredivo"].includes(params.method)) {
      instructions.redirectUrl = data.redirect_url ?? data.actions?.find((action) => action.name === "deeplink-redirect")?.url;
      if (!instructions.redirectUrl && !instructions.qrUrl) {
        return { error: "Tautan pembayaran tidak diterima dari Midtrans. Pastikan metode ini aktif." };
      }
    } else if (params.method === "ovo") {
      // OVO sends a payment request to the supplied phone number.
    } else {
      const va = data.va_numbers?.find((number) => number.bank === params.method);
      instructions.bankName = params.method.toUpperCase();
      instructions.accountNumber = va?.va_number ?? data.permata_va_number;
    }
    return instructions;
  } catch (error) {
    console.error("Gagal menghubungi Midtrans Core API:", error);
    return { error: "Tidak dapat terhubung ke Midtrans. Periksa koneksi lalu coba lagi." };
  }
}

export function verifyMidtransSignature(
  payload: MidtransNotificationPayload,
  serverKey: string,
): boolean {
  const expected = createHash("sha512")
    .update(
      `${payload.order_id}${payload.status_code}${payload.gross_amount}${serverKey}`,
    )
    .digest("hex");
  const received = payload.signature_key.toLowerCase();

  if (expected.length !== received.length) return false;

  return timingSafeEqual(Buffer.from(expected), Buffer.from(received));
}

export function createMidtransQrProxySignature(
  targetUrl: string,
  expires: string,
  serverKey: string,
): string {
  return createHmac("sha256", serverKey)
    .update(`${targetUrl}\n${expires}`)
    .digest("hex");
}

export function verifyMidtransQrProxySignature(
  targetUrl: string,
  expires: string,
  signature: string,
  serverKey: string,
): boolean {
  if (!/^\d{13}$/.test(expires) || !/^[a-f0-9]{64}$/i.test(signature)) {
    return false;
  }

  const expiresAt = Number(expires);
  const now = Date.now();
  if (expiresAt <= now || expiresAt > now + 60 * 60 * 1000 + 60_000) {
    return false;
  }

  const expected = createMidtransQrProxySignature(targetUrl, expires, serverKey);
  return timingSafeEqual(Buffer.from(expected, "hex"), Buffer.from(signature, "hex"));
}

async function fetchMidtransStatus(
  orderId: string,
): Promise<MidtransStatusResponse | null> {
  const config = getMidtransConfig();

  if (!config) return null;

  try {
    const response = await fetch(
      `${config.apiBaseUrl}/v2/${encodeURIComponent(orderId)}/status`,
      {
        headers: {
          Accept: "application/json",
          Authorization: basicAuth(config.serverKey),
        },
        cache: "no-store",
      },
    );
    const text = await response.text();
    let data: MidtransStatusResponse | null = null;

    try {
      data = JSON.parse(text) as MidtransStatusResponse;
    } catch {
      data = null;
    }

    if (!response.ok && !data) {
      console.error(
        "Midtrans status gagal:",
        response.status,
        text.slice(0, 500),
      );
    }

    return data;
  } catch (error) {
    console.error("Gagal mengambil status Midtrans:", error);
    return null;
  }
}

function isPaidStatus(
  transactionStatus: string,
  fraudStatus?: string | null,
): boolean {
  if (transactionStatus === "settlement") return true;

  return (
    transactionStatus === "capture" &&
    (!fraudStatus || fraudStatus === "accept")
  );
}

function isFailedStatus(transactionStatus: string): boolean {
  return ["deny", "cancel", "expire", "failure"].includes(transactionStatus);
}

export async function applyMidtransStatus(params: {
  orderId: string;
  billId: number;
  transactionStatus: string;
  fraudStatus?: string | null;
  paymentType?: string | null;
  transactionId?: string | null;
  grossAmount?: string | number | null;
}): Promise<MidtransSyncResult> {
  const paid = isPaidStatus(params.transactionStatus, params.fraudStatus);
  const failed = isFailedStatus(params.transactionStatus);

  if (!paid && !failed && params.transactionStatus !== "pending") {
    return {
      outcome: "ignored",
      message: `Status Midtrans ${params.transactionStatus} diabaikan.`,
    };
  }

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [rows] = await connection.execute<TagihanRow[]>(
      `SELECT t.id, t.jenis_name, t.warga_name, t.periode, t.amount, t.status,
              t.payment_method, t.midtrans_order_id, t.transaksi_id, t.rw, t.rt
         FROM iuran_tagihan t
        WHERE t.id = ?
        FOR UPDATE`,
      [params.billId],
    );

    const tagihan = rows[0];

    if (!tagihan) {
      await connection.rollback();
      return {
        outcome: "notfound",
        message: "Tagihan untuk pembayaran ini tidak ditemukan.",
      };
    }

    if (tagihan.midtrans_order_id !== params.orderId) {
      await connection.rollback();
      return {
        outcome: "ignored",
        message: "Order pembayaran sudah tidak aktif untuk tagihan ini.",
      };
    }

    if (
      params.grossAmount !== null &&
      params.grossAmount !== undefined &&
      Number(params.grossAmount) !== Number(tagihan.amount)
    ) {
      await connection.rollback();
      console.error("Nominal Midtrans tidak sesuai tagihan:", {
        orderId: params.orderId,
        billId: params.billId,
        grossAmount: params.grossAmount,
        billAmount: tagihan.amount,
      });
      return {
        outcome: "error",
        message: "Nominal pembayaran Midtrans tidak sesuai dengan tagihan.",
      };
    }

    if (tagihan.status === "lunas") {
      await connection.rollback();

      if (tagihan.midtrans_order_id === params.orderId) {
        return {
          outcome: "paid",
          message: "Pembayaran ini sudah tercatat lunas.",
        };
      }

      return {
        outcome: "ignored",
        message: "Tagihan sudah lunas melalui pembayaran lain.",
      };
    }

    if (paid) {
      const description = `Iuran ${tagihan.jenis_name} ${tagihan.periode} - ${tagihan.warga_name} (Midtrans)`.slice(
        0,
        255,
      );
      const [transaction] = await connection.execute<ResultSetHeader>(
        `INSERT INTO keuangan_transaksi
          (transaction_type, category, description, amount, transaction_date,
           rw, rt, created_by)
         VALUES ('pemasukan', 'Iuran', ?, ?, CURDATE(), ?, ?, NULL)`,
        [description, Number(tagihan.amount), tagihan.rw, tagihan.rt],
      );

      await connection.execute<ResultSetHeader>(
        `UPDATE iuran_tagihan SET
           status = 'lunas',
           payment_method = 'midtrans',
           midtrans_order_id = ?,
           midtrans_transaction_id = ?,
           midtrans_payment_type = ?,
           rejection_reason = NULL,
           paid_at = NOW(),
           paid_by = NULL,
           transaksi_id = ?
         WHERE id = ?`,
        [
          params.orderId,
          params.transactionId ?? null,
          params.paymentType ?? null,
          transaction.insertId,
          params.billId,
        ],
      );

      await connection.commit();
      revalidateIuranPaths();

      return {
        outcome: "paid",
        message: "Pembayaran Midtrans berhasil dikonfirmasi.",
      };
    }

    if (failed && tagihan.status === "belum") {
      await connection.execute<ResultSetHeader>(
        `UPDATE iuran_tagihan
            SET midtrans_order_id = NULL
          WHERE id = ? AND midtrans_order_id = ?`,
        [params.billId, params.orderId],
      );
    }

    await connection.commit();

    if (params.transactionStatus === "pending") {
      return {
        outcome: "pending",
        message: "Pembayaran Midtrans masih menunggu penyelesaian.",
      };
    }

    return {
      outcome: "failed",
      message: "Pembayaran Midtrans tidak berhasil.",
    };
  } catch (error) {
    console.error("Gagal menerapkan status Midtrans:", error);
    await connection.rollback();
    return {
      outcome: "error",
      message: "Gagal menyimpan status pembayaran Midtrans.",
    };
  } finally {
    connection.release();
  }
}

export async function syncMidtransPaymentByOrderId(
  orderId: string,
): Promise<MidtransSyncResult> {
  const config = getMidtransConfig();

  if (!config) {
    return {
      outcome: "error",
      message:
        "Pembayaran Midtrans belum dikonfigurasi. Hubungi admin untuk mengatur kunci Midtrans.",
    };
  }

  const billId = parseBillIdFromOrderId(orderId);

  if (!billId) {
    return {
      outcome: "notfound",
      message: "Order pembayaran Midtrans tidak valid.",
    };
  }

  const status = await fetchMidtransStatus(orderId);

  if (!status) {
    return {
      outcome: "error",
      message: "Status pembayaran Midtrans belum dapat diperiksa.",
    };
  }

  if (status.status_code === "404" || !status.transaction_status) {
    return {
      outcome: "notfound",
      message: "Transaksi Midtrans tidak ditemukan.",
    };
  }

  if (status.order_id && status.order_id !== orderId) {
    return {
      outcome: "error",
      message: "Order Midtrans tidak cocok.",
    };
  }

  return applyMidtransStatus({
    orderId,
    billId,
    transactionStatus: status.transaction_status,
    fraudStatus: status.fraud_status,
    paymentType: status.payment_type,
    transactionId: status.transaction_id,
    grossAmount: status.gross_amount,
  });
}

export async function handleMidtransNotification(
  payload: unknown,
): Promise<{ status: number; message: string }> {
  if (
    !payload ||
    typeof payload !== "object" ||
    typeof (payload as MidtransNotificationPayload).order_id !== "string" ||
    typeof (payload as MidtransNotificationPayload).status_code !== "string" ||
    typeof (payload as MidtransNotificationPayload).gross_amount !==
      "string" ||
    typeof (payload as MidtransNotificationPayload).signature_key !==
      "string" ||
    typeof (payload as MidtransNotificationPayload).transaction_status !==
      "string"
  ) {
    return { status: 400, message: "Payload notifikasi tidak valid." };
  }

  const config = getMidtransConfig();

  if (!config) {
    return {
      status: 500,
      message: "Pembayaran Midtrans belum dikonfigurasi.",
    };
  }

  const notification = payload as MidtransNotificationPayload;

  if (!verifyMidtransSignature(notification, config.serverKey)) {
    return { status: 401, message: "Signature notifikasi tidak valid." };
  }

  const billId = parseBillIdFromOrderId(notification.order_id);

  if (!billId) {
    return { status: 200, message: "Order tidak dikenali dan diabaikan." };
  }

  const result = await applyMidtransStatus({
    orderId: notification.order_id,
    billId,
    transactionStatus: notification.transaction_status,
    fraudStatus: notification.fraud_status,
    paymentType: notification.payment_type,
    transactionId: notification.transaction_id,
    grossAmount: notification.gross_amount,
  });

  return {
    status: result.outcome === "error" ? 500 : 200,
    message: result.message,
  };
}
