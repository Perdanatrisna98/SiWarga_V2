import Link from "next/link";
import {
  Building2,
  ChevronLeft,
  ChevronRight,
  Home,
  Info,
  Plus,
  Search,
  User,
  Users,
  X,
} from "lucide-react";
import {
  FadeIn,
  HoverCard,
  NumberTicker,
  Stagger,
  StaggerItem,
} from "@/components/motion";
import { QueryToast } from "@/components/query-toast";
import { WargaRowActions } from "@/components/table-row-actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getWargaStats, listWarga } from "@/lib/warga";
import { requireWargaManager } from "@/lib/warga-access";
import {
  GENDER_LABELS,
  WARGA_STATUSES,
  WARGA_STATUS_LABELS,
  calculateAge,
  isWargaStatus,
  type WargaRecord,
  type WargaStats,
  type WargaStatus,
} from "@/lib/warga-types";

export type WargaSearchParams = Promise<{
  q?: string | string[];
  rt?: string | string[];
  rw?: string | string[];
  status?: string | string[];
  page?: string | string[];
  notice?: string | string[];
}>;

const NOTICE_META: Record<
  string,
  { message: string; tone: "success" | "error" }
> = {
  created: {
    message: "Data warga berhasil ditambahkan.",
    tone: "success",
  },
  updated: {
    message: "Data warga berhasil diperbarui.",
    tone: "success",
  },
  deleted: {
    message: "Data warga berhasil dihapus.",
    tone: "success",
  },
  "delete-error": {
    message: "Data warga gagal dihapus. Silakan coba lagi.",
    tone: "error",
  },
  "edit-approved": {
    message:
      "Permintaan perubahan profil disetujui. Warga sekarang dapat mengedit profilnya.",
    tone: "success",
  },
  "edit-approval-error": {
    message: "Permintaan tidak ditemukan atau berada di luar wilayah Anda.",
    tone: "error",
  },
};

const STATUS_BADGE_VARIANT: Record<
  WargaStatus,
  "success" | "warning" | "secondary"
> = {
  aktif: "success",
  pindah: "warning",
  meninggal: "secondary",
};

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

function buildQuery(filters: Record<string, string>, page: number): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value) params.set(key, value);
  }
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `?${query}` : "";
}

export async function WargaPageContent({
  role,
  searchParams,
}: {
  role: string;
  searchParams: WargaSearchParams;
}) {
  const { access, session } = await requireWargaManager(role);

  const sp = await searchParams;
  const q = first(sp.q).slice(0, 100);
  const rawRt = /^\d{1,3}$/.test(first(sp.rt))
    ? first(sp.rt).padStart(3, "0")
    : "";
  const rawRw = /^\d{1,3}$/.test(first(sp.rw))
    ? first(sp.rw).padStart(3, "0")
    : "";
  const rt = access.rt ? "" : rawRt;
  const rw = access.rw ? "" : rawRw;
  const statusFilter = first(sp.status);
  const status = isWargaStatus(statusFilter) ? statusFilter : "";
  const requestedPage = Math.max(1, Number(first(sp.page)) || 1);
  const notice = NOTICE_META[first(sp.notice)];

  let data: {
    rows: WargaRecord[];
    total: number;
    page: number;
    totalPages: number;
  } | null = null;
  let stats: WargaStats | null = null;
  let loadError = false;

  try {
    const [list, summary] = await Promise.all([
      listWarga({ q, rt, rw, status, page: requestedPage, access }),
      getWargaStats(access),
    ]);
    data = list;
    stats = summary;
  } catch (error) {
    console.error("Gagal memuat data warga:", error);
    loadError = true;
  }

  const rows = data?.rows ?? [];
  const total = data?.total ?? 0;
  const page = data?.page ?? 1;
  const totalPages = data?.totalPages ?? 1;
  const hasFilter = Boolean(q || rt || rw || status);
  const canManage = !access.blocked && session.role !== "rw";
  const canApprove =
    !access.blocked &&
    (session.role === "admin" || session.role === "rt" || session.role === "rw");
  const hasActions = canManage || canApprove;
  const baseHref = `/dashboard/${role}/warga`;
  const filters = { q, rt, rw, status };
  const scopeLabel = access.isAdmin
    ? "Semua wilayah"
    : access.blocked
      ? "Wilayah belum diatur"
      : [
          access.rw ? `RW ${access.rw}` : null,
          access.rt ? `RT ${access.rt}` : null,
        ]
          .filter(Boolean)
          .join(" / ");

  const statItems = [
    {
      label: "Total warga",
      value: stats?.total ?? 0,
      icon: Users,
      tone: "bg-blue-50 text-primary",
    },
    {
      label: "Kartu keluarga",
      value: stats?.households ?? 0,
      icon: Home,
      tone: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "Laki-laki",
      value: stats?.male ?? 0,
      icon: User,
      tone: "bg-zinc-100 text-zinc-700",
    },
    {
      label: "Perempuan",
      value: stats?.female ?? 0,
      icon: User,
      tone: "bg-zinc-100 text-zinc-700",
    },
  ];

  return (
    <div className="space-y-6">
      {notice && <QueryToast message={notice.message} tone={notice.tone} />}

      <FadeIn>
        <div className="flex flex-col gap-4 border-b border-zinc-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Badge variant="default">Data warga</Badge>
              <Badge variant="outline" className="gap-1 text-zinc-600">
                <Building2 className="h-3 w-3 text-zinc-400" />
                {scopeLabel}
              </Badge>
            </div>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-zinc-950">
              {canManage ? "Kelola data warga" : "Data warga"}
            </h1>
            <p className="mt-1 text-sm text-zinc-500">
              {canManage
                ? "Kelola data kependudukan warga, mulai dari identitas hingga status domisili."
                : "Lihat data kependudukan warga di wilayah RW Anda."}
            </p>
          </div>

          {canManage && (
            <Button asChild>
              <Link href={`${baseHref}/baru`}>
                <Plus className="h-4 w-4" />
                Tambah warga
              </Link>
            </Button>
          )}
        </div>
      </FadeIn>

      {access.blocked && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            Akun Anda belum memiliki wilayah. Hubungi admin agar wilayah RW/RT
            ditetapkan sebelum mengelola data warga.
          </p>
        </div>
      )}

      {loadError ? (
        <Card className="border-amber-200 bg-amber-50">
          <CardContent className="p-5 text-sm text-amber-900">
            <p className="font-semibold">Data warga belum dapat dimuat.</p>
            <p className="mt-1">
              Pastikan database aktif, lalu jalankan{" "}
              <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">
                npm run db:warga
              </code>{" "}
              untuk membuat tabel <code className="font-mono">warga</code>.
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          <Stagger className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {statItems.map((item) => (
              <StaggerItem key={item.label}>
                <HoverCard className="p-5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium text-zinc-500">
                      {item.label}
                    </p>
                    <span
                      className={`grid h-8 w-8 place-items-center rounded-lg ${item.tone}`}
                    >
                      <item.icon className="h-4 w-4" />
                    </span>
                  </div>
                  <div className="mt-2 text-2xl font-semibold tracking-tight text-zinc-950">
                    <NumberTicker value={item.value} />
                  </div>
                </HoverCard>
              </StaggerItem>
            ))}
          </Stagger>

          <FadeIn delay={0.08}>
            <Card>
              <CardHeader className="border-b border-zinc-200 pb-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <CardTitle>Daftar warga</CardTitle>
                    <p className="mt-1 text-xs text-zinc-500">
                      <span className="font-mono tabular-nums">{total}</span>{" "}
                      data ditemukan{hasFilter ? " sesuai filter" : ""}.
                    </p>
                  </div>
                </div>

                <form
                  key={`${q}|${rt}|${rw}|${status}`}
                  method="get"
                  className="mt-3 flex flex-col gap-2.5 lg:flex-row lg:items-center"
                >
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                    <Input
                      type="search"
                      name="q"
                      defaultValue={q}
                      placeholder="Cari nama, NIK, KK, atau nomor HP..."
                      className="pl-9"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:flex lg:items-center">
                    {access.rt ? (
                      <Badge
                        variant="secondary"
                        className="col-span-2 h-10 justify-center px-3 font-mono tabular-nums sm:col-span-2 lg:col-span-1"
                      >
                        RW {access.rw} / RT {access.rt}
                      </Badge>
                    ) : (
                      <>
                        <Input
                          name="rt"
                          defaultValue={rt}
                          inputMode="numeric"
                          maxLength={3}
                          placeholder="RT"
                          aria-label="Filter RT"
                          className="font-mono tabular-nums lg:w-20"
                        />
                        {access.rw ? (
                          <Badge
                            variant="secondary"
                            className="h-10 justify-center px-3 font-mono tabular-nums"
                          >
                            RW {access.rw}
                          </Badge>
                        ) : (
                          <Input
                            name="rw"
                            defaultValue={rw}
                            inputMode="numeric"
                            maxLength={3}
                            placeholder="RW"
                            aria-label="Filter RW"
                            className="font-mono tabular-nums lg:w-20"
                          />
                        )}
                      </>
                    )}

                    <select
                      name="status"
                      defaultValue={status}
                      aria-label="Filter status"
                      className="h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-900 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                    >
                      <option value="">Semua status</option>
                      {WARGA_STATUSES.map((value) => (
                        <option key={value} value={value}>
                          {WARGA_STATUS_LABELS[value]}
                        </option>
                      ))}
                    </select>

                    <Button type="submit" variant="secondary">
                      Filter
                    </Button>

                    {hasFilter && (
                      <Button asChild variant="outline">
                        <Link href={baseHref}>Reset</Link>
                      </Button>
                    )}
                  </div>
                </form>
              </CardHeader>

              <CardContent className="p-0">
                {rows.length === 0 ? (
                  <div className="px-6 py-14 text-center">
                    <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-zinc-100 text-zinc-400">
                      <Users className="h-5 w-5" />
                    </div>
                    <h3 className="mt-4 text-sm font-semibold text-zinc-900">
                      {hasFilter
                        ? "Tidak ada data yang cocok"
                        : "Belum ada data warga"}
                    </h3>
                    <p className="mx-auto mt-1 max-w-sm text-xs text-zinc-500">
                      {hasFilter
                        ? "Coba ubah kata kunci atau filter yang digunakan."
                        : "Tambahkan data warga pertama untuk mulai mengelola kependudukan."}
                    </p>
                    {hasFilter ? (
                      <Button asChild variant="outline" size="sm" className="mt-4">
                        <Link href={baseHref}>
                          <X className="h-3.5 w-3.5" />
                          Hapus filter
                        </Link>
                      </Button>
                    ) : (
                      canManage && (
                        <Button asChild size="sm" className="mt-4">
                          <Link href={`${baseHref}/baru`}>
                            <Plus className="h-3.5 w-3.5" />
                            Tambah warga
                          </Link>
                        </Button>
                      )
                    )}
                  </div>
                ) : (
                  <>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Nama / NIK</TableHead>
                          <TableHead>RT / RW</TableHead>
                          <TableHead>Jenis kelamin</TableHead>
                          <TableHead>Usia</TableHead>
                          <TableHead>Status</TableHead>
                          {hasActions && (
                            <TableHead className="text-right">Aksi</TableHead>
                          )}
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {rows.map((warga) => {
                          const canApproveEdit =
                            canApprove &&
                            (((warga.account_role ?? "warga") === "warga" &&
                              (session.role === "rt" || session.role === "rw")) ||
                              (warga.account_role === "rt" &&
                                session.role === "rw") ||
                              (warga.account_role === "rw" &&
                                session.role === "admin")) &&
                            Boolean(warga.edit_requested_at) &&
                            !warga.edit_approved_at;

                          const familyHref =
                            warga.family_relation === "kepala-keluarga" ||
                            warga.family_head_id
                              ? `${baseHref}/keluarga/${warga.family_head_id ?? warga.id}`
                              : undefined;

                          return (
                            <TableRow key={warga.id}>
                              <TableCell>
                                <div className="flex flex-wrap items-center gap-2">
                                  {familyHref ? (
                                    <Link
                                      href={familyHref}
                                      className="font-medium text-zinc-950 underline decoration-zinc-300 underline-offset-2 hover:text-primary hover:decoration-primary"
                                    >
                                      {warga.name}
                                    </Link>
                                  ) : (
                                    <span className="font-medium text-zinc-950">
                                      {warga.name}
                                    </span>
                                  )}
                                  {warga.edit_requested_at && (
                                    <Badge
                                      variant={
                                        warga.edit_approved_at
                                          ? "success"
                                          : "warning"
                                      }
                                    >
                                      {warga.edit_approved_at
                                        ? "Disetujui"
                                        : "Minta perubahan"}
                                    </Badge>
                                  )}
                                </div>
                                <p className="mt-0.5 font-mono text-xs tabular-nums text-zinc-500">
                                  {warga.nik}
                                </p>
                              </TableCell>
                              <TableCell>
                                <Badge
                                  variant="secondary"
                                  className="font-mono tabular-nums"
                                >
                                  RT {warga.rt} / RW {warga.rw}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-zinc-600">
                                {GENDER_LABELS[warga.gender]}
                              </TableCell>
                              <TableCell className="font-mono tabular-nums text-zinc-600">
                                {calculateAge(warga.birth_date)} th
                              </TableCell>
                              <TableCell>
                                <Badge variant={STATUS_BADGE_VARIANT[warga.status]}>
                                  {WARGA_STATUS_LABELS[warga.status]}
                                </Badge>
                              </TableCell>
                              {hasActions && (
                                <TableCell className="text-right">
                                  <WargaRowActions
                                    id={warga.id}
                                    name={warga.name}
                                    editHref={`${baseHref}/${warga.id}/edit`}
                                    familyHref={familyHref}
                                    canManage={canManage}
                                    canApproveEdit={canApproveEdit}
                                  />
                                </TableCell>
                              )}
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 px-5 py-3.5 text-xs text-zinc-500">
                      <p className="font-mono tabular-nums">
                        Halaman {page} dari {totalPages}
                      </p>
                      <div className="flex items-center gap-2">
                        <Button
                          asChild
                          variant="outline"
                          size="sm"
                          className={
                            page <= 1 ? "pointer-events-none opacity-40" : ""
                          }
                        >
                          <Link href={`${baseHref}${buildQuery(filters, page - 1)}`}>
                            <ChevronLeft className="h-3.5 w-3.5" />
                            Sebelumnya
                          </Link>
                        </Button>
                        <Button
                          asChild
                          variant="outline"
                          size="sm"
                          className={
                            page >= totalPages
                              ? "pointer-events-none opacity-40"
                              : ""
                          }
                        >
                          <Link href={`${baseHref}${buildQuery(filters, page + 1)}`}>
                            Berikutnya
                            <ChevronRight className="h-3.5 w-3.5" />
                          </Link>
                        </Button>
                      </div>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </FadeIn>
        </>
      )}
    </div>
  );
}
