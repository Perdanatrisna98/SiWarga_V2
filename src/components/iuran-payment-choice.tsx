"use client";

import { useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { MidtransPaymentForm } from "@/components/midtrans-payment";
import { PaymentForm } from "@/components/payment-form";
import { formatIuranDate, formatRupiah, type IuranTagihanRecord } from "@/lib/iuran-types";

type PaymentMethod = "cash" | "transfer";
type Props = { tagihan: IuranTagihanRecord; cancelHref: string };

const options: {
  id: PaymentMethod;
  title: string;
  description: string;
  icon: "wallet" | "bank";
}[] = [
  {
    id: "cash",
    title: "Tunai",
    description: "Serahkan uang langsung kepada pengurus RT/RW.",
    icon: "wallet",
  },
  {
    id: "transfer",
    title: "Transfer",
    description: "Lanjutkan pembayaran melalui layanan Midtrans.",
    icon: "bank",
  },
];

export function IuranPaymentChoice({ tagihan, cancelHref }: Props) {
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [step, setStep] = useState<PaymentMethod | null>(null);

  if (step === "cash") {
    return (
      <section className="max-w-3xl rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">Pembayaran Tunai</h2>
            <p className="mt-1 max-w-xl text-xs leading-relaxed text-slate-500">
              Serahkan uang kepada pengurus RT/RW. Pengajuan akan menunggu sampai pengurus mengonfirmasi uang telah diterima.
            </p>
          </div>
          <button type="button" onClick={() => setStep(null)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50">
            Ganti metode
          </button>
        </div>
        <div className="mt-4">
          <PaymentForm tagihan={tagihan} cancelHref={cancelHref} methods={["cash"]} />
        </div>
      </section>
    );
  }

  if (step === "transfer") {
    return (
      <section className="max-w-3xl rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">Transfer melalui Midtrans</h2>
            <p className="mt-1 max-w-xl text-xs leading-relaxed text-slate-500">
              Pilih bank atau layanan pembayaran yang tersedia untuk menyelesaikan tagihan secara online.
            </p>
          </div>
          <button type="button" onClick={() => setStep(null)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50">
            Ganti metode
          </button>
        </div>
        <div className="mt-4">
          <MidtransPaymentForm tagihan={tagihan} cancelHref={cancelHref} />
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-3xl rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">Metode Pembayaran</h2>
          <p className="mt-1 text-xs text-slate-500">
            Jatuh tempo {formatIuranDate(tagihan.due_date)}. Pilih salah satu metode untuk melanjutkan.
          </p>
        </div>
        <p className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700">
          {formatRupiah(tagihan.amount)}
        </p>
      </div>

      <fieldset className="mt-5 grid gap-3 sm:grid-cols-2">
        <legend className="sr-only">Pilih metode pembayaran</legend>
        {options.map((option) => {
          const active = method === option.id;
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={active}
              onClick={() => setMethod(option.id)}
              className={`flex items-start gap-3 rounded-xl border p-4 text-left transition focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/15 ${active ? "border-blue-400 bg-blue-50 ring-2 ring-blue-500/10" : "border-slate-200 hover:border-slate-300 hover:bg-slate-50"}`}
            >
              <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${active ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-600"}`}>
                <Icon name={option.icon} className="h-4 w-4" />
              </span>
              <span>
                <span className="block text-sm font-bold text-slate-900">{option.title}</span>
                <span className="mt-1 block text-xs leading-relaxed text-slate-500">{option.description}</span>
              </span>
            </button>
          );
        })}
      </fieldset>

      <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Link href={cancelHref} className="inline-flex items-center justify-center rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50">Batal</Link>
        <button type="button" onClick={() => setStep(method)} className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/20">
          Teruskan <Icon name="chevronRight" className="h-4 w-4" />
        </button>
      </div>
    </section>
  );
}
