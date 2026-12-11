import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/icons";
import { FadeIn } from "@/components/motion";
import { requireWargaManager, isWargaInScope } from "@/lib/warga-access";
import { getWargaHousehold } from "@/lib/warga";
import {
  calculateAge,
  FAMILY_RELATION_LABELS,
  GENDER_LABELS,
  WARGA_STATUS_LABELS,
} from "@/lib/warga-types";

export const metadata: Metadata = { title: "Keluarga Warga" };
export const dynamic = "force-dynamic";

export default async function WargaHouseholdPage({
  params,
}: {
  params: Promise<{ role: string; id: string }>;
}) {
  const { role, id } = await params;
  const { access } = await requireWargaManager(role);
  const headId = Number(id);
  if (!Number.isInteger(headId) || headId < 1) notFound();

  let household;
  try {
    household = await getWargaHousehold(headId);
  } catch (error) {
    console.error("Gagal memuat data keluarga:", error);
    notFound();
  }

  if (
    household.length === 0 ||
    household[0].id !== headId ||
    household[0].family_relation !== "kepala-keluarga" ||
    household.some((member) => !isWargaInScope(member, access))
  ) {
    notFound();
  }

  const head = household[0];
  return (
    <div className="space-y-6">
      <FadeIn>
        <Link
          href={`/dashboard/${role}/warga`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-blue-700"
        >
          <Icon name="chevronLeft" className="h-4 w-4" /> Kembali ke Data Warga
        </Link>
        <div className="mt-5 rounded-2xl border border-blue-100 bg-blue-50/60 p-5 sm:p-7">
          <div className="flex items-start gap-4">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-blue-100 text-blue-700">
              <Icon name="home" className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs font-semibold text-blue-700">Keluarga</p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">{head.name}</h1>
              <p className="mt-1 text-sm text-slate-600">Kepala Keluarga · RT {head.rt} / RW {head.rw}</p>
              <p className="mt-2 text-xs text-slate-500">{household.length} anggota keluarga terdaftar</p>
            </div>
          </div>
        </div>
      </FadeIn>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="text-sm font-semibold text-slate-900">Anggota Keluarga</h2>
          <p className="mt-1 text-xs text-slate-500">Data yang terhubung dengan kepala keluarga ini.</p>
        </div>
        <div className="divide-y divide-slate-100">
          {household.map((member) => (
            <article key={member.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
              <div className="min-w-0">
                <p className="font-semibold text-slate-900">{member.name}</p>
                <p className="mt-1 font-mono text-xs text-slate-400">NIK {member.nik}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-full bg-blue-50 px-2.5 py-1 font-semibold text-blue-700">{FAMILY_RELATION_LABELS[member.family_relation]}</span>
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-600">{GENDER_LABELS[member.gender]}</span>
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-600">{calculateAge(member.birth_date)} tahun</span>
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-600">{WARGA_STATUS_LABELS[member.status]}</span>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
