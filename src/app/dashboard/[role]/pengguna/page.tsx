import type { Metadata } from "next";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Search,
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
import { PenggunaRowActions } from "@/components/table-row-actions";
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
import { getPenggunaStats, listPengguna } from "@/lib/pengguna";
import { requireUserManager } from "@/lib/pengguna-access";
import {
  formatPenggunaDate,
  formatPenggunaWilayah,
  type PenggunaRecord,
  type PenggunaStats,
} from "@/lib/pengguna-types";
import { isRole, ROLE_META, ROLES, type Role } from "@/lib/roles";

type SearchParams = Promise<{
  q?: string | string[];
  role?: string | string[];
  rw?: string | string[];
  rt?: string | string[];
  page?: string | string[];
  notice?: string | string[];
}>;

const NOTICE_META: Record<
  string,
  { message: string; tone: "success" | "error" | "warning" }
> = {
  created: { message: "Pengguna berhasil ditambahkan.", tone: "success" },
  updated: { message: "Data pengguna berhasil diperbarui.", tone: "success" },
  deleted: { message: "Pengguna berhasil dihapus.", tone: "success" },
  "delete-error": {
    message: "Pengguna gagal dihapus. Silakan coba lagi.",
    tone: "error",
  },
  "self-error": {
    message: "Anda tidak dapat menghapus akun sendiri.",
    tone: "warning",
  },
  "last-admin": {
    message: "Akun admin terakhir tidak dapat dihapus.",
    tone: "warning",
  },
};

const ROLE_BADGE_VARIANT: Record<
  Role,
  "default" | "success" | "warning" | "secondary"
> = {
  admin: "default",
  rt: "secondary",
  rw: "success",
  warga: "warning",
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

export const metadata: Metadata = {
  title: "Data User",
};

export async function PengurusPage({
  params,
  searchParams,
  category: fixedCategory,
}: {
  params: Promise<{ role: string }>;
  searchParams: SearchParams;
  category?: "rt" | "rw";
}) {
  const { role } = await params;
  const session = await requireUserManager(role, fixedCategory);

  const sp = await searchParams;
  const q = first(sp.q).slice(0, 100);
  const roleFilter = first(sp.role);
  const roleValue = fixedCategory ?? (isRole(roleFilter) ? roleFilter : "");
  const rw = /^\d{1,3}$/.test(first(sp.rw))
    ? first(sp.rw).padStart(3, "0")
    : "";
  const rt = /^\d{1,3}$/.test(first(sp.rt))
    ? first(sp.rt).padStart(3, "0")
    : "";
  const requestedPage = Math.max(1, Number(first(sp.page)) || 1);
  const notice = NOTICE_META[first(sp.notice)];

  let data: {
    rows: PenggunaRecord[];
    total: number;
    page: number;
    totalPages: number;
  } | null = null;
  let stats: PenggunaStats | null = null;
  let loadError = false;

  try {
    const [list, summary] = await Promise.all([
      listPengguna({
        q,
        role: session.role === "rw" ? "rt" : roleValue,
        rw: session.role === "rw" ? session.rw ?? "__NO_RW__" : rw,
        rt: session.role === "rw" ? "" : rt,
        page: requestedPage,
      }),
      session.role === "admin"
        ? getPenggunaStats()
        : Promise.resolve({ total: 0, admin: 0, rt: 0, rw: 0, warga: 0 }),
    ]);
    data = list;
    stats = summary;
  } catch (error) {
    console.error("Gagal memuat data pengguna:", error);
    loadError = true;
  }

  const rows = data?.rows ?? [];
  const total = data?.total ?? 0;
  const page = data?.page ?? 1;
  const totalPages = data?.totalPages ?? 1;
  const hasFilter = Boolean(
    q || (!fixedCategory && session.role === "admin" && (roleValue || rw || rt)),
  );
  const baseHref = fixedCategory
    ? `/dashboard/${role}/${fixedCategory}`
    : `/dashboard/${role}/pengguna`;
  const filters = {
    q,
    role: fixedCategory ? "" : roleValue,
    rw: session.role === "rw" ? "" : rw,
    rt: session.role === "rw" ? "" : rt,
  };

  const categoryLabel = roleValue ? ROLE_META[roleValue].shortLabel : "User";

  const statItems = roleValue
    ? [{ label: ROLE_META[roleValue].label, value: stats?.[roleValue] ?? 0 }]
    : [
        { label: "Semua akun", value: stats?.total ?? 0 },
        { label: ROLE_META.admin.label, value: stats?.admin ?? 0 },
        { label: ROLE_META.rt.label, value: stats?.rt ?? 0 },
        { label: ROLE_META.rw.label, value: stats?.rw ?? 0 },
        { label: ROLE_META.warga.label, value: stats?.warga ?? 0 },
      ];

  return (
    <div className="space-y-6">
      {notice && <QueryToast message={notice.message} tone={notice.tone} />}

      <FadeIn>
        <div className="flex flex-col gap-4 border-b border-zinc-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Badge variant="default">
              {session.role === "rw" ? "Wilayah RW" : "Manajemen pengguna"}
            </Badge>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-zinc-950">
              {fixedCategory ? `Data ${categoryLabel}` : "Data user"}
            </h1>
            <p className="mt-1 text-sm text-zinc-500">
              {fixedCategory
                ? session.role === "rw"
                  ? `Daftar pengurus RT yang berada di wilayah RW ${session.rw ?? "Anda"}.`
                  : `Kelola akun dan wilayah pengurus ${categoryLabel}.`
                : "Lihat semua akun, email, dan role pengguna SIWARGA."}
            </p>
          </div>

          {session.role === "admin" && (
            <Button asChild>
              <Link href={`${baseHref}/baru`}>
                <Plus className="h-4 w-4" />
                {fixedCategory ? `Tambah ${categoryLabel}` : "Tambah pengguna"}
              </Link>
            </Button>
          )}
        </div>
      </FadeIn>

      {loadError ? (
        <Card className="border-amber-200 bg-amber-50">
          <CardContent className="p-5 text-sm text-amber-900">
            <p className="font-semibold">Data pengguna belum dapat dimuat.</p>
            <p className="mt-1">
              Pastikan database aktif, lalu jalankan{" "}
              <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">
                npm run db:pengguna
              </code>
              .
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          {session.role === "admin" && (
            <Stagger
              className={`grid gap-4 ${
                roleValue
                  ? "grid-cols-1 sm:max-w-xs"
                  : "grid-cols-2 sm:grid-cols-3 xl:grid-cols-5"
              }`}
            >
              {statItems.map((item) => (
                <StaggerItem key={item.label}>
                  <HoverCard className="p-4">
                    <p className="text-xs font-medium text-zinc-500">
                      {item.label}
                    </p>
                    <div className="mt-2 text-2xl font-semibold tracking-tight text-zinc-950">
                      <NumberTicker value={item.value} />
                    </div>
                  </HoverCard>
                </StaggerItem>
              ))}
            </Stagger>
          )}

          <FadeIn delay={0.08}>
            <Card>
              <CardHeader className="border-b border-zinc-200 pb-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <CardTitle>
                      {fixedCategory
                        ? `Daftar pengurus ${categoryLabel}`
                        : "Daftar semua user"}
                    </CardTitle>
                    <p className="mt-1 text-xs text-zinc-500">
                      <span className="font-mono tabular-nums">{total}</span>{" "}
                      akun ditemukan{hasFilter ? " sesuai filter" : ""}.
                    </p>
                  </div>
                </div>

                <form
                  key={`${q}|${roleValue}|${rw}|${rt}`}
                  method="get"
                  className="mt-3 flex flex-col gap-2.5 lg:flex-row lg:items-center"
                >
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                    <Input
                      type="search"
                      name="q"
                      defaultValue={q}
                      placeholder="Cari nama atau email pengguna..."
                      className="pl-9"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:flex lg:items-center">
                    {!fixedCategory && (
                      <select
                        name="role"
                        defaultValue={roleValue}
                        aria-label="Filter role"
                        className="h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-900 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 lg:w-40"
                      >
                        <option value="">Semua role</option>
                        {ROLES.map((value) => (
                          <option key={value} value={value}>
                            {ROLE_META[value].label}
                          </option>
                        ))}
                      </select>
                    )}

                    {session.role === "admin" && (
                      <>
                        <Input
                          name="rw"
                          defaultValue={rw}
                          inputMode="numeric"
                          maxLength={3}
                          placeholder="RW"
                          aria-label="Filter RW"
                          className="font-mono tabular-nums lg:w-20"
                        />
                        <Input
                          name="rt"
                          defaultValue={rt}
                          inputMode="numeric"
                          maxLength={3}
                          placeholder="RT"
                          aria-label="Filter RT"
                          className="font-mono tabular-nums lg:w-20"
                        />
                      </>
                    )}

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
                        : fixedCategory
                          ? `Belum ada data ${categoryLabel}`
                          : "Belum ada akun pengguna"}
                    </h3>
                    <p className="mx-auto mt-1 max-w-sm text-xs text-zinc-500">
                      {hasFilter
                        ? "Coba ubah kata kunci atau filter yang digunakan."
                        : "Tambahkan akun baru untuk mulai mengelola wilayah."}
                    </p>
                    {session.role === "admin" && hasFilter && (
                      <Button asChild variant="outline" size="sm" className="mt-4">
                        <Link href={baseHref}>
                          <X className="h-3.5 w-3.5" />
                          Hapus filter
                        </Link>
                      </Button>
                    )}
                  </div>
                ) : (
                  <>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Nama / Email</TableHead>
                          <TableHead>Role</TableHead>
                          <TableHead>Wilayah</TableHead>
                          <TableHead>Dibuat</TableHead>
                          {session.role === "admin" && (
                            <TableHead className="text-right">Aksi</TableHead>
                          )}
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {rows.map((pengguna) => (
                          <TableRow key={pengguna.id}>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <span className="font-medium text-zinc-950">
                                  {pengguna.name}
                                </span>
                                {pengguna.id === session.id && (
                                  <Badge variant="default">Anda</Badge>
                                )}
                              </div>
                              <p className="mt-0.5 text-xs text-zinc-500">
                                {pengguna.email}
                              </p>
                            </TableCell>
                            <TableCell>
                              <Badge variant={ROLE_BADGE_VARIANT[pengguna.role]}>
                                {ROLE_META[pengguna.role].label}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <span
                                className={
                                  pengguna.role !== "admin" && !pengguna.rw
                                    ? "text-xs font-medium text-amber-700"
                                    : "font-mono text-xs tabular-nums text-zinc-600"
                                }
                              >
                                {formatPenggunaWilayah(
                                  pengguna.role,
                                  pengguna.rw,
                                  pengguna.rt,
                                )}
                              </span>
                            </TableCell>
                            <TableCell className="font-mono text-xs tabular-nums text-zinc-500">
                              {formatPenggunaDate(pengguna.created_at)}
                            </TableCell>
                            {session.role === "admin" && (
                              <TableCell className="text-right">
                                <PenggunaRowActions
                                  id={pengguna.id}
                                  name={pengguna.name}
                                  role={pengguna.role}
                                  editHref={`/dashboard/${role}/pengguna/${pengguna.id}/edit${
                                    roleValue === "rt" || roleValue === "rw"
                                      ? `?returnTo=${roleValue}`
                                      : ""
                                  }`}
                                  returnTo={
                                    roleValue === "rt" || roleValue === "rw"
                                      ? roleValue
                                      : "users"
                                  }
                                  canDelete={pengguna.id !== session.id}
                                />
                              </TableCell>
                            )}
                          </TableRow>
                        ))}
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

export default PengurusPage;
