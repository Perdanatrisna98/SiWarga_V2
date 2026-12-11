"use client";

import { useActionState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  createPenggunaAction,
  updatePenggunaAction,
  type PenggunaFormState,
} from "@/lib/actions/pengguna";
import type { PenggunaRecord } from "@/lib/pengguna-types";
import { ROLE_META, type Role } from "@/lib/roles";
import { EDUCATION_LEVELS, GENDERS, GENDER_LABELS, MARITAL_STATUSES, MARITAL_STATUS_LABELS, RELIGIONS } from "@/lib/warga-types";
import { Icon } from "./icons";
import {
  PressableButton,
  Spinner,
  fadeUp,
  staggerContainer,
} from "./motion";
import { PasswordInput } from "./password-input";

type PenggunaFormProps = {
  mode: "create" | "edit";
  pengguna?: PenggunaRecord;
  cancelHref: string;
  defaultRole?: Role;
};

const initialState: PenggunaFormState = {};

const inputClass =
  "w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10";
const labelClass =
  "mb-1.5 block text-[13px] font-semibold text-slate-700";
const hintClass = "mt-1 text-[11px] text-slate-400";

function FormSection({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <motion.section
      variants={fadeUp}
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
    >
      <div className="mb-5">
        <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
        <p className="mt-0.5 text-xs text-slate-500">{description}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </motion.section>
  );
}

export function PenggunaForm({
  mode,
  pengguna,
  cancelHref,
  defaultRole = "rt",
}: PenggunaFormProps) {
  const action =
    mode === "create" ? createPenggunaAction : updatePenggunaAction;
  const [state, formAction, pending] = useActionState(action, initialState);
  const reduce = useReducedMotion();
  const role = pengguna?.role ?? defaultRole;
  const hasProfile = Boolean(pengguna?.profile);

  return (
    <motion.form
      action={formAction}
      className="space-y-5"
      initial={reduce ? false : "hidden"}
      animate="visible"
      variants={staggerContainer(0.06, 0.02)}
    >
      {mode === "edit" && pengguna && (
        <input type="hidden" name="id" value={pengguna.id} />
      )}

      <AnimatePresence initial={false}>
        {state.error && (
          <motion.div
            key="error"
            role="alert"
            initial={reduce ? false : { opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
          >
            <Icon name="info" className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{state.error}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <FormSection
        title="Informasi Akun"
        description="Data utama untuk masuk ke SIWARGA dan hak akses pengguna."
      >
        <div>
          <label htmlFor="name" className={labelClass}>
            Nama Lengkap <span className="text-rose-500">*</span>
          </label>
          <input
            id="name"
            name="name"
            type="text"
            required
            minLength={3}
            maxLength={100}
            autoComplete="name"
            defaultValue={pengguna?.name ?? ""}
            placeholder="Contoh: Ahmad Fauzi"
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="email" className={labelClass}>
            Email <span className="text-rose-500">*</span>
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            maxLength={150}
            autoComplete="email"
            defaultValue={pengguna?.email ?? ""}
            placeholder="nama@siwarga.com"
            className={inputClass}
          />
        </div>

        <input type="hidden" name="role" value={role} />
        <div>
          <span className={labelClass}>Role</span>
          <p className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-700">
            {ROLE_META[role].label}
          </p>
          <p className={hintClass}>Role mengikuti halaman Data {role.toUpperCase()}.</p>
        </div>

        <div>
          <PasswordInput
            id="password"
            name="password"
            label={
              mode === "create"
                ? "Password"
                : "Password Baru (Opsional)"
            }
            placeholder={
              mode === "create"
                ? "Minimal 6 karakter"
                : "Kosongkan jika tidak diubah"
            }
            autoComplete="new-password"
            minLength={6}
            required={mode === "create"}
          />
          <p className={hintClass}>
            {mode === "create"
              ? "Minimal 6 karakter."
              : "Isi hanya jika ingin mengganti password."}
          </p>
        </div>
      </FormSection>

      {role === "admin" ? (
        <motion.div
          variants={fadeUp}
          className="flex items-start gap-2.5 rounded-2xl border border-indigo-200 bg-indigo-50 px-5 py-4 text-sm text-indigo-800"
        >
          <Icon name="shield" className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            Administrator memiliki akses ke seluruh wilayah, sehingga tidak
            memerlukan pengaturan RW/RT.
          </p>
        </motion.div>
      ) : (
        <FormSection
          title="Wilayah"
          description="Wilayah menentukan data warga yang dapat diakses oleh akun ini."
        >
          <div>
            <label htmlFor="rw" className={labelClass}>
              RW{" "}
              {role === "rw" || role === "rt" ? (
                <span className="text-rose-500">*</span>
              ) : (
                <span className="text-[11px] font-normal text-slate-400">
                  (opsional)
                </span>
              )}
            </label>
            <input
              id="rw"
              name="rw"
              type="text"
              required={role === "rw" || role === "rt"}
              inputMode="numeric"
              pattern="\d{1,3}"
              maxLength={3}
              defaultValue={pengguna?.rw ?? ""}
              placeholder="001"
              className={inputClass}
            />
          </div>

          {role !== "rw" && (
            <div>
              <label htmlFor="rt" className={labelClass}>
                RT{" "}
                {role === "rt" ? (
                  <span className="text-rose-500">*</span>
                ) : (
                  <span className="text-[11px] font-normal text-slate-400">
                    (opsional)
                  </span>
                )}
              </label>
              <input
                id="rt"
                name="rt"
                type="text"
                required={role === "rt"}
                inputMode="numeric"
                pattern="\d{1,3}"
                maxLength={3}
                defaultValue={pengguna?.rt ?? ""}
                placeholder="001"
                className={inputClass}
              />
            </div>
          )}

          {role === "warga" && (
            <div className="sm:col-span-2">
              <label htmlFor="warga_nik" className={labelClass}>
                NIK Data Warga{" "}
                <span className="text-[11px] font-normal text-slate-400">
                  (opsional)
                </span>
              </label>
              <input
                id="warga_nik"
                name="warga_nik"
                type="text"
                inputMode="numeric"
                pattern="\d{16}"
                maxLength={16}
                defaultValue={pengguna?.warga_nik ?? ""}
                placeholder="16 digit NIK"
                className={inputClass}
              />
              <p className={hintClass}>
                {pengguna?.warga_nik
                  ? `Tertaut ke data warga: ${pengguna.warga_name ?? "tanpa nama"}. Ganti NIK untuk memindahkan tautan.`
                  : "Isi NIK untuk menautkan akun ini ke data warga yang sudah ada."}
              </p>
            </div>
          )}

          <div className="sm:col-span-2">
            <p className={hintClass}>
              {role === "rt"
                ? "Pengurus RT hanya dapat mengakses data warga pada RT/RW ini."
                : role === "rw"
                  ? "Pengurus RW dapat mengakses seluruh RT di RW ini."
                  : "Wilayah warga bersifat opsional. Jika NIK data warga diisi, wilayah akun dan data warga akan disinkronkan."}
            </p>
          </div>
        </FormSection>
      )}

      {(role === "rt" || role === "rw") && (
        <FormSection
          title="Profil Kependudukan Pengurus"
          description={`Opsional. Pengurus dapat mengisi profilnya sendiri dari menu Profil Saya. Jika dilengkapi di sini, hubungan keluarga mengikuti jenis kelamin: laki-laki sebagai Kepala Keluarga dan perempuan sebagai Istri.${role === "rw" ? " Profil RW memakai RT 000." : ""}`}
        >
          <div>
            <label htmlFor="profile_nik" className={labelClass}>NIK {hasProfile && <span className="text-rose-500">*</span>}</label>
            <input id="profile_nik" name="profile_nik" required={hasProfile} inputMode="numeric" pattern="\d{16}" maxLength={16} defaultValue={pengguna?.profile?.nik ?? ""} placeholder="16 angka sesuai KTP" className={inputClass} />
          </div>
          <div>
            <label htmlFor="profile_kk" className={labelClass}>Nomor Kartu Keluarga</label>
            <input id="profile_kk" name="profile_kk" inputMode="numeric" pattern="\d{16}" maxLength={16} defaultValue={pengguna?.profile?.kk ?? ""} placeholder="Opsional, 16 angka" className={inputClass} />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="profile_name" className={labelClass}>Nama sesuai KTP {hasProfile && <span className="text-rose-500">*</span>}</label>
            <input id="profile_name" name="profile_name" required={hasProfile} minLength={3} maxLength={100} defaultValue={pengguna?.profile?.name ?? ""} className={inputClass} />
          </div>
          <div>
            <label htmlFor="profile_gender" className={labelClass}>Jenis Kelamin {hasProfile && <span className="text-rose-500">*</span>}</label>
            <select id="profile_gender" name="profile_gender" required={hasProfile} defaultValue={pengguna?.profile?.gender ?? ""} className={inputClass}>
              <option value="" disabled>Pilih jenis kelamin</option>
              {GENDERS.map((value) => <option key={value} value={value}>{GENDER_LABELS[value]}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="profile_birth_place" className={labelClass}>Tempat Lahir {hasProfile && <span className="text-rose-500">*</span>}</label>
            <input id="profile_birth_place" name="profile_birth_place" required={hasProfile} minLength={3} maxLength={100} defaultValue={pengguna?.profile?.birth_place ?? ""} className={inputClass} />
          </div>
          <div>
            <label htmlFor="profile_birth_date" className={labelClass}>Tanggal Lahir {hasProfile && <span className="text-rose-500">*</span>}</label>
            <input id="profile_birth_date" name="profile_birth_date" type="date" required={hasProfile} defaultValue={pengguna?.profile?.birth_date ?? ""} className={inputClass} />
          </div>
          <div>
            <label htmlFor="profile_religion" className={labelClass}>Agama {hasProfile && <span className="text-rose-500">*</span>}</label>
            <select id="profile_religion" name="profile_religion" required={hasProfile} defaultValue={pengguna?.profile?.religion ?? ""} className={inputClass}>
              <option value="" disabled>Pilih agama</option>
              {RELIGIONS.map((value) => <option key={value} value={value}>{value}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="profile_marital_status" className={labelClass}>Status Perkawinan {hasProfile && <span className="text-rose-500">*</span>}</label>
            <select id="profile_marital_status" name="profile_marital_status" required={hasProfile} defaultValue={pengguna?.profile?.marital_status ?? ""} className={inputClass}>
              <option value="" disabled>Pilih status perkawinan</option>
              {MARITAL_STATUSES.map((value) => <option key={value} value={value}>{MARITAL_STATUS_LABELS[value]}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="profile_education" className={labelClass}>Pendidikan Terakhir</label>
            <select id="profile_education" name="profile_education" defaultValue={pengguna?.profile?.education ?? ""} className={inputClass}>
              <option value="">Tidak diisi</option>
              {EDUCATION_LEVELS.map((value) => <option key={value} value={value}>{value}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="profile_occupation" className={labelClass}>Pekerjaan</label>
            <input id="profile_occupation" name="profile_occupation" maxLength={100} defaultValue={pengguna?.profile?.occupation ?? ""} placeholder="Contoh: Karyawan swasta" className={inputClass} />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="profile_address" className={labelClass}>Alamat Lengkap {hasProfile && <span className="text-rose-500">*</span>}</label>
            <textarea id="profile_address" name="profile_address" required={hasProfile} minLength={5} maxLength={255} rows={2} defaultValue={pengguna?.profile?.address ?? ""} className={`${inputClass} resize-y`} />
          </div>
          <div>
            <label htmlFor="profile_phone" className={labelClass}>Nomor HP</label>
            <input id="profile_phone" name="profile_phone" type="tel" maxLength={20} defaultValue={pengguna?.profile?.phone ?? ""} placeholder="08xxxxxxxxxx" className={inputClass} />
          </div>
          <div className="flex items-end text-xs text-slate-500">Wilayah RT/RW mengikuti pengaturan akun di atas.</div>
        </FormSection>
      )}

      <motion.div
        variants={fadeUp}
        className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"
      >
        <Link
          href={cancelHref}
          className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-600 shadow-sm transition-colors hover:bg-slate-50"
        >
          Batal
        </Link>
        <PressableButton
          type="submit"
          disabled={pending}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition-colors hover:bg-blue-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/25 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {pending ? (
            <>
              <Spinner className="h-4 w-4 rounded-full border-2 border-white/40 border-t-white" />
              Menyimpan...
            </>
          ) : (
            <>
              <Icon name="check" className="h-4 w-4" />
              {mode === "create" ? "Simpan Pengguna" : "Simpan Perubahan"}
            </>
          )}
        </PressableButton>
      </motion.div>
    </motion.form>
  );
}
