import type { Metadata } from "next";
import Link from "next/link";
import type { RowDataPacket } from "mysql2";
import { Icon } from "@/components/icons";
import { pool } from "@/lib/db";
import { formatSuratDate, SURAT_TYPE_LABEL, verifySuratSignature, type PengajuanSurat } from "@/lib/layanan";

export const metadata: Metadata = { title: "Verifikasi Surat Digital" };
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

function formatSignedAt(value: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(date);
}

export default async function VerifyLetterPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[a-f0-9]{64}$/i.test(token)) return <UnverifiedLetter />;

  const [rows] = await pool.execute<(PengajuanSurat & RowDataPacket)[]>(
    `SELECT id, type, title, purpose, description, document_number, applicant_name, nik, address, rw, rt,
            rt_approved_name, DATE_FORMAT(rt_approved_at, '%Y-%m-%d %H:%i:%s') AS rt_approved_at,
            rt_signature_data,
            rw_approved_name, DATE_FORMAT(rw_approved_at, '%Y-%m-%d %H:%i:%s') AS rw_approved_at,
            rw_signature_data,
            admin_approved_name, DATE_FORMAT(admin_approved_at, '%Y-%m-%d %H:%i:%s') AS admin_approved_at,
            verification_token, signature_hash, signature_created_at
       FROM pengajuan_surat WHERE verification_token = ? AND status = 'disetujui' LIMIT 1`,
    [token],
  );
  const letter = rows[0];
  if (!letter) return <UnverifiedLetter />;

  const valid = verifySuratSignature(letter, letter.signature_hash);
  const approvals = [
    ["Ketua RT", letter.rt_approved_name, letter.rt_approved_at],
    ["Ketua RW", letter.rw_approved_name, letter.rw_approved_at],
  ] as const;

  return (
    <main className="min-h-screen bg-slate-100 px-4 py-10">
      <div className="mx-auto max-w-2xl">
        <header className="mb-5 text-center">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-700">SIWARGA · Verifikasi publik</p>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">Pemeriksaan keaslian surat</h1>
        </header>

        <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className={`flex items-center gap-4 p-5 sm:p-6 ${valid ? "bg-emerald-50 text-emerald-900" : "bg-rose-50 text-rose-900"}`}>
            <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-full ${valid ? "bg-emerald-100" : "bg-rose-100"}`}>
              <Icon name={valid ? "check" : "file"} className="h-6 w-6" />
            </span>
            <div>
              <p className="text-lg font-extrabold">{valid ? "SURAT ASLI" : "SURAT TIDAK ASLI"}</p>
              <p className="mt-0.5 text-sm">{valid ? "Nomor dan data surat ini terdaftar serta cocok dengan segel digital SIWARGA." : "Data surat tidak cocok dengan segel digital. Keaslian surat tidak dapat dipastikan."}</p>
            </div>
          </div>

          <div className="p-5 sm:p-7">
            <dl className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl bg-slate-50 p-4 sm:col-span-2">
                <dt className="text-xs font-medium text-slate-500">Nomor surat</dt>
                <dd className="mt-1 break-words text-lg font-bold text-slate-900">{letter.document_number || "Belum tersedia"}</dd>
              </div>
              <div><dt className="text-xs font-medium text-slate-500">Jenis surat</dt><dd className="mt-1 text-sm font-semibold text-slate-800">{SURAT_TYPE_LABEL[letter.type]}</dd></div>
              <div><dt className="text-xs font-medium text-slate-500">Judul surat</dt><dd className="mt-1 text-sm font-semibold text-slate-800">{letter.title}</dd></div>
              <div><dt className="text-xs font-medium text-slate-500">Nama warga</dt><dd className="mt-1 text-sm font-semibold text-slate-800">{letter.applicant_name}</dd></div>
              <div><dt className="text-xs font-medium text-slate-500">Wilayah</dt><dd className="mt-1 text-sm font-semibold text-slate-800">RT {letter.rt} / RW {letter.rw}</dd></div>
            </dl>

            <section className="mt-6 border-t border-slate-100 pt-5">
              <h2 className="text-xs font-bold uppercase tracking-wide text-slate-500">Disahkan oleh</h2>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {approvals.map(([role, signer, date]) => (
                  <div key={role} className="rounded-xl border border-slate-200 p-4">
                    <p className="text-xs text-slate-500">{role}</p>
                    <p className="mt-1 text-sm font-bold text-slate-900">{signer || "—"}</p>
                    <p className="mt-1 text-xs text-slate-500">{formatSuratDate(date)}</p>
                  </div>
                ))}
              </div>
            </section>

            <footer className="mt-6 border-t border-slate-100 pt-4 text-xs text-slate-500">
              <p>Tanggal pengesahan: {formatSignedAt(letter.signature_created_at)}</p>
              <p className="mt-1 break-all font-mono text-[10px]">Kode verifikasi: {token}</p>
            </footer>
          </div>
        </article>
        <p className="mt-4 text-center text-xs text-slate-500">Halaman ini hanya menampilkan hasil pemeriksaan dan identitas surat, bukan isi dokumen.</p>
      </div>
    </main>
  );
}
