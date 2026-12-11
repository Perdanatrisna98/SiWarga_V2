"use client";

import { useState } from "react";
import { Megaphone, UserPlus } from "lucide-react";
import { createLaporanAction } from "@/lib/actions/laporan";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type FormType = "laporan" | "tamu";

function Field({
  id,
  label,
  children,
}: {
  id: string;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  );
}

const textareaClass =
  "w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-950 placeholder:text-zinc-400 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20";

export function CitizenReportForms() {
  const [activeForm, setActiveForm] = useState<FormType | null>(null);

  function toggleForm(form: FormType) {
    setActiveForm((current) => (current === form ? null : form));
  }

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-base font-semibold text-zinc-950">
          Buat laporan atau lapor tamu
        </h2>
        <p className="mt-1 text-sm text-zinc-500">
          Pilih layanan untuk membuka formulir.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Button
          type="button"
          variant={activeForm === "laporan" ? "default" : "outline"}
          aria-pressed={activeForm === "laporan"}
          aria-expanded={activeForm === "laporan"}
          aria-controls="form-laporan-warga"
          onClick={() => toggleForm("laporan")}
          className="h-auto min-h-20 justify-start gap-3 whitespace-normal px-4 py-3 text-left"
        >
          <span
            className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg ${activeForm === "laporan" ? "bg-white/15 text-white" : "bg-blue-100 text-primary"}`}
          >
            <Megaphone className="h-5 w-5" />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-semibold">Buat laporan</span>
            <span className="mt-0.5 block text-xs font-normal opacity-75">
              Kendala lingkungan atau fasilitas
            </span>
          </span>
        </Button>

        <Button
          type="button"
          variant={activeForm === "tamu" ? "default" : "outline"}
          aria-pressed={activeForm === "tamu"}
          aria-expanded={activeForm === "tamu"}
          aria-controls="form-lapor-tamu"
          onClick={() => toggleForm("tamu")}
          className="h-auto min-h-20 justify-start gap-3 whitespace-normal px-4 py-3 text-left"
        >
          <span
            className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg ${activeForm === "tamu" ? "bg-white/15 text-white" : "bg-blue-100 text-primary"}`}
          >
            <UserPlus className="h-5 w-5" />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-semibold">Lapor tamu</span>
            <span className="mt-0.5 block text-xs font-normal opacity-75">
              Informasikan tamu yang berkunjung
            </span>
          </span>
        </Button>
      </div>

      <form
        id="form-laporan-warga"
        hidden={activeForm !== "laporan"}
        action={createLaporanAction}
        className="space-y-4 rounded-xl border border-zinc-200 bg-white p-5 sm:p-6"
      >
        <input type="hidden" name="type" value="laporan" />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="report-category" label="Kategori">
            <select
              id="report-category"
              name="category"
              required
              defaultValue=""
              className={textareaClass}
            >
              <option value="" disabled>
                Pilih kategori
              </option>
              <option value="keamanan">Keamanan</option>
              <option value="kebersihan">Kebersihan</option>
              <option value="fasilitas">Fasilitas umum</option>
              <option value="ketertiban">Ketertiban</option>
              <option value="lainnya">Lainnya</option>
            </select>
          </Field>
          <Field id="report-title" label="Judul laporan">
            <Input
              id="report-title"
              name="title"
              required
              minLength={4}
              maxLength={160}
              placeholder="Contoh: Lampu jalan mati"
            />
          </Field>
        </div>
        <Field id="report-description" label="Ceritakan kejadian atau kendalanya">
          <textarea
            id="report-description"
            name="description"
            required
            minLength={10}
            maxLength={3000}
            rows={4}
            placeholder="Jelaskan lokasi, waktu, dan informasi yang membantu pengurus menindaklanjuti."
            className={textareaClass}
          />
        </Field>
        <div className="flex justify-end">
          <Button type="submit">
            <Megaphone className="h-4 w-4" />
            Kirim laporan
          </Button>
        </div>
      </form>

      <form
        id="form-lapor-tamu"
        hidden={activeForm !== "tamu"}
        action={createLaporanAction}
        className="space-y-4 rounded-xl border border-zinc-200 bg-white p-5 sm:p-6"
      >
        <input type="hidden" name="type" value="tamu" />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="guest-name" label="Nama tamu">
            <Input
              id="guest-name"
              name="guest_name"
              required
              minLength={3}
              maxLength={100}
              placeholder="Nama lengkap tamu"
            />
          </Field>
          <Field id="guest-phone" label="Nomor kontak tamu (opsional)">
            <Input
              id="guest-phone"
              name="guest_phone"
              type="tel"
              maxLength={20}
              placeholder="08xxxxxxxxxx"
            />
          </Field>
          <Field id="guest-count" label="Jumlah tamu">
            <Input
              id="guest-count"
              name="guest_count"
              type="number"
              required
              min={1}
              max={30}
              defaultValue={1}
            />
          </Field>
          <Field id="guest-visit-at" label="Waktu kunjungan">
            <Input
              id="guest-visit-at"
              name="visit_at"
              type="datetime-local"
              required
            />
          </Field>
          <Field id="guest-destination" label="Alamat atau tujuan kunjungan">
            <Input
              id="guest-destination"
              name="destination"
              required
              minLength={3}
              maxLength={160}
              placeholder="Rumah atau blok yang dituju"
            />
          </Field>
          <Field id="guest-vehicle-plate" label="Nomor kendaraan (opsional)">
            <Input
              id="guest-vehicle-plate"
              name="vehicle_plate"
              maxLength={20}
              placeholder="Contoh: B 1234 ABC"
            />
          </Field>
        </div>
        <Field id="guest-purpose" label="Keperluan kunjungan">
          <textarea
            id="guest-purpose"
            name="description"
            required
            minLength={5}
            maxLength={1000}
            rows={3}
            placeholder="Contoh: Silaturahmi keluarga"
            className={textareaClass}
          />
        </Field>
        <div className="flex justify-end">
          <Button type="submit">
            <UserPlus className="h-4 w-4" />
            Laporkan tamu
          </Button>
        </div>
      </form>
    </section>
  );
}
