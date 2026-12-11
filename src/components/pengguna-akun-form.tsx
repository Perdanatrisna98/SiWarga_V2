"use client";

import Link from "next/link";
import { useActionState } from "react";
import { createBasicPenggunaAction, type PenggunaFormState } from "@/lib/actions/pengguna";
import { ROLE_META, ROLES } from "@/lib/roles";
import { Icon } from "./icons";
import { PressableButton, Spinner } from "./motion";

const initialState: PenggunaFormState = {};
const inputClass = "w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10";

export function PenggunaAkunForm({ cancelHref }: { cancelHref: string }) {
  const [state, formAction, pending] = useActionState(createBasicPenggunaAction, initialState);

  return (
    <form action={formAction} className="space-y-5">
      {state.error && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {state.error}
        </div>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="text-sm font-semibold text-slate-900">Informasi Akun</h2>
        <p className="mt-0.5 text-xs text-slate-500">Buat akun login. Data wilayah atau profil kependudukan dapat dilengkapi kemudian dari menu sesuai role.</p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="text-[13px] font-semibold text-slate-700">
            Nama Lengkap <span className="text-rose-500">*</span>
            <input name="name" required minLength={3} maxLength={100} autoComplete="name" className={`${inputClass} mt-1.5 font-normal`} placeholder="Nama pengguna" />
          </label>
          <label className="text-[13px] font-semibold text-slate-700">
            Email <span className="text-rose-500">*</span>
            <input name="email" type="email" required maxLength={150} autoComplete="email" className={`${inputClass} mt-1.5 font-normal`} placeholder="nama@email.com" />
          </label>
          <label className="text-[13px] font-semibold text-slate-700">
            Password <span className="text-rose-500">*</span>
            <input name="password" type="password" required minLength={6} maxLength={72} autoComplete="new-password" className={`${inputClass} mt-1.5 font-normal`} placeholder="Minimal 6 karakter" />
          </label>
          <label className="text-[13px] font-semibold text-slate-700">
            Role <span className="text-rose-500">*</span>
            <select name="role" required defaultValue="" className={`${inputClass} mt-1.5`}>
              <option value="" disabled>Pilih role</option>
              {ROLES.map((role) => <option key={role} value={role}>{ROLE_META[role].label}</option>)}
            </select>
          </label>
        </div>
      </section>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Link href={cancelHref} className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-600 shadow-sm transition-colors hover:bg-slate-50">Batal</Link>
        <PressableButton type="submit" disabled={pending} className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-70">
          {pending ? <><Spinner className="h-4 w-4 rounded-full border-2 border-white/40 border-t-white" /> Menyimpan...</> : <><Icon name="check" className="h-4 w-4" /> Buat Akun</>}
        </PressableButton>
      </div>
    </form>
  );
}
