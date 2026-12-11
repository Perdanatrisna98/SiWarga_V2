import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import QRCode from "qrcode";
import type { RowDataPacket } from "mysql2";
import { networkInterfaces } from "node:os";
import { PrintButton } from "@/components/print-button";
import { Icon } from "@/components/icons";
import { pool } from "@/lib/db";
import { formatSuratDate, SURAT_TYPE_LABEL, verifySuratSignature, type PengajuanSurat } from "@/lib/layanan";

export const metadata: Metadata = { title: "Surat Digital" };
export const dynamic = "force-dynamic";

function UnverifiedLetter() {
  return (
    <main className="grid min-h-screen place-items-center bg-slate-100 px-4 py-10">
      <section className="w-full max-w-lg rounded-2xl border border-rose-200 bg-white p-7 text-center shadow-sm">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-rose-100 text-rose-700"><Icon name="file" className="h-7 w-7" /></span>
        <h1 className="mt-4 text-xl font-bold text-rose-800">Surat tidak terverifikasi</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">Kode QR ini tidak terdaftar atau surat belum disahkan. Keaslian surat tidak dapat dipastikan.</p>
        <Link href="/" className="mt-5 inline-flex rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-800">Kembali ke SIWARGA</Link>
      </section>
    </main>
  );
}

function isLocalHost(hostname: string) {
  const value = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  return value === "localhost" || value === "0.0.0.0" || value === "::1" || value.startsWith("127.");
}

function laptopLanAddress() {
  const candidates: { address: string; adapter: string; rank: number }[] = [];
  for (const [adapter, entries] of Object.entries(networkInterfaces())) {
    if (/virtual|vmware|vbox|docker|wsl|loopback|bluetooth|hyper-v/i.test(adapter)) continue;
    for (const entry of entries ?? []) {
      if (entry.family !== "IPv4" || entry.internal) continue;
      const address = entry.address;
      const first = Number(address.split(".")[0]);
      const second = Number(address.split(".")[1]);
      const privateRank = first === 192 && second === 168 ? 0
        : first === 10 ? 1
          : first === 172 && second >= 16 && second <= 31 ? 2
            : 10;
      if (privateRank < 10) candidates.push({ address, adapter, rank: privateRank });
    }
  }
  candidates.sort((a, b) => a.rank - b.rank || a.adapter.localeCompare(b.adapter));
  return candidates[0]?.address ?? "127.0.0.1";
}

async function qrBaseUrl() {
  const requestHeaders = await headers();
  const requestHost = requestHeaders.get("x-forwarded-host")?.split(",")[0].trim()
    || requestHeaders.get("host")
    || "localhost:3000";
  const protocol = requestHeaders.get("x-forwarded-proto")?.split(",")[0].trim() || "http";
  let requestUrl: URL;
  try {
    requestUrl = new URL(`${protocol}://${requestHost}`);
  } catch {
    requestUrl = new URL("http://localhost:3000");
  }

  if (process.env.NODE_ENV === "development") {
    const port = requestUrl.port || process.env.PORT || "3000";
    return `http://${laptopLanAddress()}:${port}`;
  }

  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) {
    try {
      const configuredUrl = new URL(configured);
      if (!isLocalHost(configuredUrl.hostname)) return configuredUrl.origin;
    } catch {
      // Fall back to the request host when the optional public URL is invalid.
    }
  }

  const hostname = isLocalHost(requestUrl.hostname) ? laptopLanAddress() : requestUrl.hostname;
  const port = requestUrl.port ? `:${requestUrl.port}` : "";
  return `${protocol}://${hostname}${port}`;
}

export default async function VerifyLetterPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[a-f0-9]{64}$/i.test(token)) return <UnverifiedLetter />;

  const [rows] = await pool.execute<(PengajuanSurat & RowDataPacket)[]>(
    `SELECT id, type, title, purpose, description, applicant_user_id, applicant_name, nik,
            phone, address, rw, rt, status, officer_note, document_number, processed_name,
            DATE_FORMAT(processed_at, '%Y-%m-%d %H:%i') AS processed_at,
            rt_approved_name, DATE_FORMAT(rt_approved_at, '%Y-%m-%d %H:%i:%s') AS rt_approved_at,
            rt_signature_data,
            rw_approved_name, DATE_FORMAT(rw_approved_at, '%Y-%m-%d %H:%i:%s') AS rw_approved_at,
            rw_signature_data,
            admin_approved_name, DATE_FORMAT(admin_approved_at, '%Y-%m-%d %H:%i:%s') AS admin_approved_at,
            verification_token, signature_hash, signature_created_at,
            DATE_FORMAT(created_at, '%Y-%m-%d %H:%i') AS created_at
       FROM pengajuan_surat WHERE verification_token = ? AND status = 'disetujui' LIMIT 1`,
    [token],
  );
  const letter = rows[0];
  if (!letter) return <UnverifiedLetter />;

  const valid = verifySuratSignature(letter, letter.signature_hash);
  if (!valid) return <UnverifiedLetter />;
  const baseUrl = await qrBaseUrl();
  const verifyUrl = `${baseUrl}/verifikasi-surat/${token}`;
  const qr = await QRCode.toDataURL(verifyUrl, { width: 180, margin: 1, errorCorrectionLevel: "M" });

  return (
    <main className="min-h-screen bg-[#F4F4F5] px-4 py-8 print:bg-white print:px-0 print:py-0">
      <div className="mx-auto max-w-3xl">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <Link href="/" className="text-sm font-medium text-primary hover:underline">← SIWARGA</Link>
          <div className="flex flex-wrap gap-2">
            <a href={qr} download={`QR-Surat-${letter.id}.png`} className="inline-flex h-10 items-center justify-center rounded-lg border border-zinc-200 bg-white px-4 text-sm font-medium text-zinc-700 hover:bg-zinc-50">Unduh QR</a>
            <PrintButton label="Cetak / Simpan PDF" />
          </div>
        </div>
        <article className="relative rounded-2xl border border-zinc-200 bg-white p-8 sm:p-12 print:rounded-none print:border-0 print:p-0">
          <div className={`mb-8 flex items-center gap-3 rounded-xl border p-4 print:hidden ${valid ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-rose-200 bg-rose-50 text-rose-800"}`}>
            <Icon name={valid ? "check" : "file"} className="h-5 w-5" />
            <div><p className="text-sm font-bold">{valid ? "SURAT ASLI · TERVERIFIKASI" : "SURAT TIDAK ASLI · VERIFIKASI GAGAL"}</p><p className="mt-0.5 text-xs">{valid ? "Kode QR terdaftar dan data surat sesuai dengan segel digital SIWARGA." : "Data surat tidak sesuai dengan segel digital. Jangan gunakan surat ini."}</p></div>
          </div>

          <div className="border-b-2 border-slate-900 pb-5 text-center">
            <p className="text-sm font-bold uppercase tracking-[0.2em]">Pemerintah Lingkungan Warga</p>
            <p className="mt-1 text-xs text-slate-600">RT {letter.rt} / RW {letter.rw}</p>
            <h1 className="mt-6 text-xl font-bold uppercase underline underline-offset-4">{SURAT_TYPE_LABEL[letter.type]}</h1>
            <p className="mt-3 text-base font-bold">{letter.title}</p>
            <p className="mt-2 text-sm">Nomor: {letter.document_number || "—"}</p>
          </div>

          <section className="space-y-4 py-7 text-sm leading-7 text-slate-800">
            <p>Yang bertanda tangan di bawah ini menerangkan bahwa:</p>
            <div className="grid grid-cols-[130px_1fr] gap-y-1">
              <span>Nama</span><span className="font-semibold">: {letter.applicant_name}</span>
              <span>Alamat</span><span>: {letter.address}</span>
              <span>Wilayah</span><span>: RT {letter.rt} / RW {letter.rw}</span>
            </div>
            <p className="pt-2">Surat ini dibuat untuk keperluan <strong>{letter.purpose}</strong>.</p>
            {letter.description && <p>{letter.description}</p>}
            <p>Demikian surat keterangan ini dibuat agar dapat dipergunakan sebagaimana mestinya.</p>
          </section>

          <section className="grid gap-8 border-t border-slate-200 pt-6 sm:grid-cols-2">
            <div className="sm:col-span-2"><p className="text-xs font-bold uppercase tracking-wide text-slate-500">Disetujui dan ditandatangani secara digital</p><div className="mt-3 grid gap-3 sm:grid-cols-2">
              {([["Ketua RT", letter.rt_approved_name, letter.rt_approved_at, letter.rt_signature_data], ["Ketua RW", letter.rw_approved_name, letter.rw_approved_at, letter.rw_signature_data]] as const).map(([title, signer, date, signature]) => <div key={title} className="rounded-lg border border-slate-200 p-3"><p className="text-xs text-slate-500">{title}</p>{signature ? <img src={signature} alt={`Tanda tangan ${title}`} className="mt-2 h-20 w-full object-contain object-left" /> : <p className="mt-2 h-20 text-xs text-slate-400">Tanda tangan tidak tersedia</p>}<p className="mt-2 font-bold text-slate-900">{signer || "—"}</p><p className="mt-1 text-[10px] text-slate-500">{formatSuratDate(date)}</p></div>)}
            </div></div>
            <div><p className="text-xs text-slate-500">Ditandatangani pada</p><p className="mt-1 text-sm font-semibold">{letter.signature_created_at}</p><p className="mt-1 break-all font-mono text-[10px] text-slate-400">Kode surat: {token}</p><p className="mt-1 break-all font-mono text-[10px] text-slate-400">Segel: {letter.signature_hash}</p></div>
            <div className="flex items-center gap-3 sm:justify-end"><img src={qr} alt="QR verifikasi surat" className="h-28 w-28" /><p className="max-w-32 text-[10px] leading-4 text-slate-500">Pindai QR untuk membuka verifikasi publik surat ini.</p></div>
          </section>
        </article>
      </div>
    </main>
  );
}
