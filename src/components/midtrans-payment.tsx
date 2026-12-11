"use client";

import { useActionState, useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { toast } from "sonner";
import { createMidtransPaymentAction, type MidtransPaymentState } from "@/lib/actions/iuran";
import { formatIuranDate, formatPeriode, formatRupiah, type IuranTagihanRecord } from "@/lib/iuran-types";
import { Icon } from "./icons";
import { PressableButton, Spinner, fadeUp, staggerContainer } from "./motion";

type Props = { tagihan: IuranTagihanRecord; cancelHref: string };
const initialState: MidtransPaymentState = {};
const methods = [
  { id: "qris", title: "QRIS", detail: "Pindai dengan aplikasi pembayaran", icon: "qr" },
  { id: "bca", title: "BCA Virtual Account", detail: "Bayar melalui ATM atau m-BCA", icon: "bank" },
  { id: "bni", title: "BNI Virtual Account", detail: "Bayar melalui ATM atau wondr by BNI", icon: "bank" },
  { id: "bri", title: "BRI Virtual Account", detail: "Bayar melalui ATM atau BRImo", icon: "bank" },
  { id: "permata", title: "Permata Virtual Account", detail: "Bayar melalui ATM atau mobile banking", icon: "bank" },
  { id: "cimb", title: "CIMB Niaga Virtual Account", detail: "Bayar melalui OCTO atau ATM CIMB Niaga", icon: "bank" },
  { id: "mandiri", title: "Mandiri Bill Payment", detail: "Bayar melalui Livin' atau ATM Mandiri", icon: "bank" },
  { id: "gopay", title: "GoPay", detail: "QR atau buka aplikasi GoPay", icon: "wallet" },
  { id: "shopeepay", title: "ShopeePay", detail: "Lanjutkan pembayaran di ShopeePay", icon: "wallet" },
  { id: "ovo", title: "OVO", detail: "Kirim permintaan pembayaran ke nomor HP", icon: "wallet" },
  { id: "alfamart", title: "Alfamart", detail: "Bayar menggunakan kode di kasir", icon: "receipt" },
  { id: "indomaret", title: "Indomaret", detail: "Bayar menggunakan kode di kasir", icon: "receipt" },
  { id: "akulaku", title: "Akulaku PayLater", detail: "Lanjutkan pembayaran di Akulaku", icon: "wallet" },
  { id: "kredivo", title: "Kredivo", detail: "Lanjutkan pembayaran di Kredivo", icon: "wallet" },
] as const;

function instructionsUrl(orderId: string) {
  return `/api/midtrans/finish?order_id=${encodeURIComponent(orderId)}`;
}

export function MidtransPaymentForm({ tagihan, cancelHref }: Props) {
  const [state, formAction, pending] = useActionState(createMidtransPaymentAction, initialState);
  const [method, setMethod] = useState<string>("qris");
  const [copied, setCopied] = useState(false);
  const reduce = useReducedMotion();
  const instructions = state.instructions;

  useEffect(() => {
    if ((instructions?.method === "qris" || instructions?.method === "gopay") && instructions.qrUrl) {
      console.info(`URL gambar QR ${instructions.method.toUpperCase()} untuk simulator:`, instructions.qrUrl);
    }
  }, [instructions?.method, instructions?.qrUrl]);

  async function copy(value: string) {
    await navigator.clipboard.writeText(value);
    setCopied(true);
    toast.success("Kode pembayaran disalin ke clipboard.");
    window.setTimeout(() => setCopied(false), 1800);
  }

  return (
    <motion.form action={formAction} className="space-y-5" initial={reduce ? false : "hidden"} animate="visible" variants={staggerContainer(0.06, 0.02)}>
      <input type="hidden" name="id" value={tagihan.id} />
      <input type="hidden" name="paymentMethod" value={method} />

      <AnimatePresence initial={false}>
        {state.error && <motion.div key="error" role="alert" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{state.error}</motion.div>}
      </AnimatePresence>

      <motion.section variants={fadeUp} className="rounded-xl border border-zinc-200 bg-white p-5 sm:p-6">
        <div className="rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3.5">
          <p className="text-xs font-medium text-zinc-500">Total tagihan</p>
          <p className="mt-1 text-sm font-semibold text-zinc-950">{tagihan.jenis_name} — {formatPeriode(tagihan.periode)}</p>
          <p className="mt-1 font-mono text-2xl font-semibold tracking-tight tabular-nums text-zinc-950">{formatRupiah(tagihan.amount)}</p>
          <p className="mt-1 font-mono text-xs tabular-nums text-zinc-500">Jatuh tempo {formatIuranDate(tagihan.due_date)} · RW {tagihan.rw} / RT {tagihan.rt}</p>
        </div>

        {!instructions ? (
          <fieldset className="mt-5">
            <legend className="mb-3 text-sm font-bold text-slate-900">Pilih metode pembayaran</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {methods.map((item) => (
                <button key={item.id} type="button" onClick={() => setMethod(item.id)} aria-pressed={method === item.id} className={`flex items-center gap-3 rounded-xl border p-3 text-left transition ${method === item.id ? "border-blue-500 bg-blue-50 ring-2 ring-blue-100" : "border-slate-200 bg-white hover:border-slate-300"}`}>
                  <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg ${method === item.id ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-600"}`}><Icon name={item.icon} className="h-5 w-5" /></span>
                  <span><span className="block text-sm font-semibold text-slate-900">{item.title}</span><span className="mt-0.5 block text-xs text-slate-500">{item.detail}</span></span>
                  <span className={`ml-auto h-4 w-4 shrink-0 rounded-full border ${method === item.id ? "border-[5px] border-blue-600 bg-white" : "border-slate-300"}`} />
                </button>
              ))}
            </div>
            {method === "ovo" && <label className="mt-4 block text-sm font-semibold text-slate-700">Nomor HP OVO<input name="payerPhoneNumber" type="tel" autoComplete="tel" required placeholder="Contoh: 081234567890" className="mt-1.5 block w-full rounded-xl border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" /></label>}
            <p className="mt-3 text-xs text-slate-500">Metode yang dapat digunakan mengikuti aktivasi kanal pembayaran pada akun Midtrans Anda.</p>
          </fieldset>
        ) : (
          <div className="mt-5 rounded-2xl border border-blue-100 bg-blue-50/70 p-5 text-center">
            <p className="text-xs font-bold uppercase tracking-wider text-blue-700">Instruksi pembayaran</p>
            <h2 className="mt-1 text-lg font-bold text-slate-900">{methods.find((item) => item.id === instructions.method)?.title}</h2>
            {(instructions.method === "qris" || instructions.method === "gopay") && instructions.qrUrl ? (
              <><div className="mx-auto mt-4 w-fit rounded-2xl bg-white p-3 shadow-sm ring-1 ring-slate-200"><img src={instructions.qrUrl} alt={`Kode QR ${instructions.method.toUpperCase()} untuk pembayaran`} className="h-56 w-56" /></div>{instructions.redirectUrl && <a href={instructions.redirectUrl} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center justify-center rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">Buka aplikasi GoPay</a>}</>
            ) : instructions.method === "mandiri" ? (
              <div className="mx-auto mt-4 max-w-sm space-y-3 rounded-xl bg-white p-4 text-left ring-1 ring-slate-200">
                <InstructionRow label="Kode perusahaan" value={instructions.billerCode} onCopy={copy} copied={copied} />
                <InstructionRow label="Kode pembayaran" value={instructions.billKey} onCopy={copy} copied={copied} />
              </div>
            ) : instructions.method === "alfamart" || instructions.method === "indomaret" ? (
              <div className="mx-auto mt-4 max-w-sm rounded-xl bg-white p-4 text-left ring-1 ring-slate-200"><p className="mb-3 text-xs text-slate-500">Tunjukkan kode ini ke kasir {instructions.storeName ?? "toko"}.</p><InstructionRow label="Kode pembayaran" value={instructions.paymentCode} onCopy={copy} copied={copied} /></div>
            ) : instructions.method === "ovo" ? (
              <p className="mx-auto mt-4 max-w-sm rounded-xl bg-white p-4 text-sm leading-relaxed text-slate-700 ring-1 ring-slate-200">Permintaan pembayaran sudah dikirim ke nomor OVO Anda. Buka aplikasi OVO dan selesaikan pembayaran sebelum permintaan kedaluwarsa.</p>
            ) : instructions.redirectUrl ? (
              <a href={instructions.redirectUrl} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center justify-center rounded-xl bg-orange-500 px-5 py-3 text-sm font-bold text-white hover:bg-orange-600">Lanjutkan pembayaran</a>
            ) : (
              <div className="mx-auto mt-4 max-w-sm rounded-xl bg-white p-4 text-left ring-1 ring-slate-200"><InstructionRow label={`Nomor Virtual Account ${instructions.bankName ?? ""}`} value={instructions.accountNumber} onCopy={copy} copied={copied} /></div>
            )}
            <p className="mx-auto mt-4 max-w-md text-xs leading-relaxed text-slate-600">Selesaikan pembayaran sesuai instruksi. Tagihan akan diperbarui setelah Midtrans mengonfirmasi pembayaran.</p>
            {instructions.expiresAt && <p className="mt-2 text-xs text-slate-500">Batas pembayaran: {instructions.expiresAt}</p>}
            <a href={instructionsUrl(state.orderId ?? "")} className="mt-4 inline-flex items-center justify-center rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700">Saya sudah membayar · Cek status</a>
          </div>
        )}

        {!instructions && <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-800"><Icon name="info" className="mr-2 inline h-4 w-4 align-text-bottom" />Lingkungan Midtrans Sandbox: transaksi ini tidak menarik dana sungguhan.</div>}
      </motion.section>

      <motion.div variants={fadeUp} className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        {!instructions ? <Link href={cancelHref} className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-600 shadow-sm hover:bg-slate-50">Batal</Link> : <Link href={cancelHref} className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-600 shadow-sm hover:bg-slate-50">Kembali ke iuran</Link>}
        {!instructions && <PressableButton type="submit" disabled={pending} className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 hover:bg-blue-700 disabled:opacity-70">{pending ? <><Spinner className="h-4 w-4 rounded-full border-2 border-white/40 border-t-white" />Menyiapkan pembayaran...</> : <><Icon name="wallet" className="h-4 w-4" />Buat instruksi pembayaran</>}</PressableButton>}
      </motion.div>
    </motion.form>
  );
}

function InstructionRow({ label, value, onCopy, copied }: { label: string; value?: string; onCopy: (value: string) => void; copied: boolean }) {
  if (!value) return <p className="text-sm text-rose-600">Instruksi tidak tersedia. Silakan buat pembayaran kembali.</p>;
  return <div><p className="text-xs font-medium text-slate-500">{label}</p><div className="mt-1 flex items-center gap-2"><code className="min-w-0 flex-1 break-all text-base font-bold tracking-wide text-slate-900">{value}</code><button type="button" onClick={() => onCopy(value)} className="shrink-0 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-50">{copied ? "Tersalin" : "Salin"}</button></div></div>;
}
