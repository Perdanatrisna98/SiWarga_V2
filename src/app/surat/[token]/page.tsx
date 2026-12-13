import type { Metadata } from "next";
import Image from "next/image";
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
    <main id="surat-digital-page" className="min-h-screen bg-slate-100 px-4 py-8 print:min-h-0 print:bg-white print:px-0 print:py-0">
      <div className="mx-auto max-w-5xl">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700 hover:text-blue-700">
            <span aria-hidden="true">←</span> Kembali ke SIWARGA
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">
              <Icon name="check" className="h-3.5 w-3.5" /> Surat terverifikasi
            </span>
            <PrintButton label="Cetak / Simpan PDF" printTitle={`Surat ${letter.applicant_name} - ${letter.document_number || letter.id}`} />
          </div>
        </div>

        <article id="surat-kertas" className="mx-auto">
          <Image src="/image/logo.png" alt="" aria-hidden="true" width={500} height={500} priority className="surat-watermark" />
          <div className="mb-7 grid grid-cols-[22mm_1fr_22mm] items-center border-b-[3px] border-double border-slate-900 pb-4 text-center">
              <div className="grid h-[22mm] w-[22mm] place-items-center">
                <Image
                  src="/image/logo.png"
                  alt="Logo SIWARGA"
                  width={64}
                  height={64}
                  priority
                  className="h-[18mm] w-[18mm] object-contain"
                />
              </div>
              <div className="flex-1">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-600">Pemerintah Lingkungan Warga</p>
                <p className="mt-1 text-lg font-bold uppercase tracking-wide text-slate-950 sm:text-xl">Surat Keterangan</p>
                <p className="mt-1 text-xs font-medium text-slate-600">RT {letter.rt} / RW {letter.rw}</p>
              </div>
              <div className="h-[22mm] w-[22mm]" aria-hidden="true" />
          </div>

          <div className="mb-7 text-center">
              <h1 className="text-base font-bold uppercase underline decoration-1 underline-offset-4">{SURAT_TYPE_LABEL[letter.type]}</h1>
              <p className="mt-2 text-sm font-semibold">Perihal: {letter.title}</p>
              <p className="mt-1 font-mono text-xs">Nomor: {letter.document_number || "—"}</p>
            </div>

            <section className="space-y-4 text-[11pt] leading-[1.65]">
              <p className="text-justify">Yang bertanda tangan di bawah ini, Ketua RT {letter.rt} / RW {letter.rw} Lingkungan Warga, menerangkan bahwa:</p>
              <dl className="grid grid-cols-[36mm_1fr] gap-x-1 gap-y-1 pl-2">
                <dt>Nama</dt><dd className="font-semibold">: {letter.applicant_name}</dd>
                <dt>Alamat</dt><dd className="break-words">: {letter.address}</dd>
                <dt>Wilayah</dt><dd>: RT {letter.rt} / RW {letter.rw}</dd>
              </dl>
              <p className="pt-2 text-justify">Yang bersangkutan benar merupakan warga di lingkungan kami. Surat ini dibuat untuk keperluan <strong>{letter.purpose}</strong>.</p>
              {letter.description && <p className="whitespace-pre-wrap text-justify">{letter.description}</p>}
              <p className="pt-1 text-justify">Demikian surat keterangan ini dibuat agar dapat dipergunakan sebagaimana mestinya.</p>
            </section>

          <section className="mt-14 border-t border-slate-200 pt-5">
              <p className="text-center text-[9px] font-semibold uppercase tracking-[0.12em]">Disetujui dan ditandatangani secara digital</p>
              <div className="mt-4 grid grid-cols-2 gap-4">
                {([["Mengetahui, Ketua RW", letter.rw_approved_name, letter.rw_approved_at, letter.rw_signature_data], ["Ketua RT", letter.rt_approved_name, letter.rt_approved_at, letter.rt_signature_data]] as const).map(([title, signer, date, signature]) => (
                  <div key={title} className="min-w-0 text-center">
                    <p className="text-[10px]">{title}</p>
                    {signature ? <img src={signature} alt={`Tanda tangan ${title}`} className="mx-auto mt-1 h-16 w-full object-contain" /> : <div className="mt-1 h-16" aria-hidden="true" />}
                    <p className="text-xs font-bold">{signer || "—"}</p>
                    <p className="mt-1 text-[9px]">{formatSuratDate(date)}</p>
                  </div>
                ))}
              </div>
          </section>

          <footer className="mt-auto border-t border-slate-200 pt-3">
            <p className="mb-2 text-center text-[8px] font-semibold uppercase tracking-[0.14em]">Dokumen digital terverifikasi · SIWARGA</p>
            <div className="grid grid-cols-[20mm_1fr] items-end gap-3">
              <img src={qr} alt="QR verifikasi surat" className="h-[20mm] w-[20mm]" />
              <div className="min-w-0 text-[8px] leading-[1.45]">
                <p>Pindai QR untuk memeriksa keaslian surat.</p>
                <p className="mt-1">Disahkan pada {formatSuratDate(letter.signature_created_at)}</p>
                <p className="mt-1 break-all font-mono">Kode surat: {token}</p>
                <p className="break-all font-mono">Segel digital: {letter.signature_hash}</p>
              </div>
            </div>
          </footer>
        </article>
        <p className="mx-auto mt-4 max-w-[210mm] text-center text-xs text-slate-500 print:hidden">Gunakan tombol cetak untuk mencetak dokumen atau menyimpannya sebagai PDF.</p>
      </div>
    </main>
  );
}
