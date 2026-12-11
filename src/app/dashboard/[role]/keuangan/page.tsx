import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Building2,
  ChevronLeft,
  ChevronRight,
  Info,
  Pencil,
  Plus,
  Receipt,
  Search,
  Wallet,
  X,
} from "lucide-react";
import { ConfirmActionButton } from "@/components/confirm-action-button";
import {
  FadeIn,
  HoverCard,
  NumberTicker,
  Stagger,
  StaggerItem,
} from "@/components/motion";
import { QueryToast } from "@/components/query-toast";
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
import { deleteKeuanganAction } from "@/lib/actions/keuangan";
import { getKeuanganStats, listKeuangan } from "@/lib/keuangan";
import { requireKeuanganManager } from "@/lib/keuangan-access";
import {
  KATEGORI_KEUANGAN,
  KEUANGAN_TYPES,
  KEUANGAN_TYPE_LABELS,
  formatKeuanganDate,
  formatRupiah,
  isKategoriKeuangan,
  isKeuanganType,
  type KeuanganRecord,
  type KeuanganStats,
} from "@/lib/keuangan-types";

export const metadata: Metadata = {
  title: "Kelola Keuangan",
};

type SearchParams = Promise<{
  q?: string | string[];
  type?: string | string[];
  category?: string | string[];
  from?: string | string[];
  to?: string | string[];
  page?: string | string[];
  notice?: string | string[];
}>;

const NOTICE_META: Record<
  string,
  { message: string; tone: "success" | "error" }
> = {
  created: { message: "Transaksi kas berhasil dicatat.", tone: "success" },
  updated: { message: "Transaksi kas berhasil diperbarui.", tone: "success" },
  deleted: { message: "Transaksi kas berhasil dihapus.", tone: "success" },
  "delete-error": {
    message:
      "Transaksi gagal dihapus. Transaksi yang terhubung dengan pembayaran iuran harus dibatalkan verifikasinya terlebih dahulu.",
    tone: "error",
  },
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

export default async function KeuanganPage({
  params,
  searchParams,
}: {
  params: Promise<{ role: string }>;
  searchParams: SearchParams;
}) {
  const { role } = await params;
  const { access } = await requireKeuanganManager(role);

  const sp = await searchParams;
  const q = first(sp.q).slice(0, 100);
  const typeFilter = first(sp.type);
  const type = isKeuanganType(typeFilter) ? typeFilter : "";
  const categoryFilter = first(sp.category);
  const category = isKategoriKeuangan(categoryFilter) ? categoryFilter : "";
  const from = first(sp.from);
  const to = first(sp.to);
  const requestedPage = Math.max(1, Number(first(sp.page)) || 1);
  const notice = NOTICE_META[first(sp.notice)];

  let data: {
    rows: KeuanganRecord[];
    total: number;
    page: number;
    totalPages: number;
  } | null = null;
  let stats: KeuanganStats | null = null;
  let loadError = false;

  try {
    const [list, summary] = await Promise.all([
      listKeuangan({ q, type, category, from, to, page: requestedPage, access }),
      getKeuanganStats(access),
    ]);
    data = list;
    stats = summary;
  } catch (error) {
    console.error("Gagal memuat data keuangan:", error);
    loadError = true;
  }

  const rows = data?.rows ?? [];
  const total = data?.total ?? 0;
  const page = data?.page ?? 1;
  const totalPages = data?.totalPages ?? 1;
  const hasFilter = Boolean(q || type || category || from || to);
  const canManage = !access.blocked;
  const baseHref = `/dashboard/${role}/keuangan`;
  const filters = { q, type, category, from, to };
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
      label: "Saldo kas",
      value: stats?.balance ?? 0,
      format: "currency" as const,
      icon: Wallet,
      tone: "bg-blue-50 text-primary",
    },
    {
      label: "Total pemasukan",
      value: stats?.income ?? 0,
      format: "currency" as const,
      icon: ArrowDownLeft,
      tone: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "Total pengeluaran",
      value: stats?.expense ?? 0,
      format: "currency" as const,
      icon: ArrowUpRight,
      tone: "bg-red-50 text-red-700",
    },
    {
      label: "Jumlah transaksi",
      value: stats?.count ?? 0,
      format: "number" as const,
      icon: Receipt,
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
              <Badge variant="default">Keuangan &amp; iuran</Badge>
              <Badge variant="outline" className="gap-1 text-zinc-600">
                <Building2 className="h-3 w-3 text-zinc-400" />
                {scopeLabel}
              </Badge>
            </div>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-zinc-950">
              Kelola keuangan kas
            </h1>
            <p className="mt-1 text-sm text-zinc-500">
              Catat pemasukan dan pengeluaran kas, pantau saldo, serta cetak
              kuitansi transaksi.
            </p>
          </div>

          {canManage && (
            <Button asChild>
              <Link href={`${baseHref}/baru`}>
                <Plus className="h-4 w-4" />
                Catat kas
              </Link>
            </Button>
          )}
        </div>
      </FadeIn>

      <div className="flex flex-wrap gap-2">
        <Button asChild variant="default" size="sm">
          <Link href={baseHref}>
            <Wallet className="h-3.5 w-3.5" />
            Kas
          </Link>
        </Button>
        <Button asChild variant="outline" size="sm">
          <Link href={`/dashboard/${role}/iuran`}>
            <Receipt className="h-3.5 w-3.5" />
            Iuran &amp; verifikasi
          </Link>
        </Button>
      </div>

      {access.blocked && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            Akun Anda belum memiliki wilayah. Hubungi admin agar wilayah RW/RT
            ditetapkan sebelum mengelola keuangan.
          </p>
        </div>
      )}

      {loadError ? (
        <Card className="border-amber-200 bg-amber-50">
          <CardContent className="p-5 text-sm text-amber-900">
            <p className="font-semibold">Data keuangan belum dapat dimuat.</p>
            <p className="mt-1">
              Pastikan database aktif, lalu jalankan{" "}
              <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">
                npm run db:keuangan
              </code>
              .
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          <Stagger className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
                  <div className="mt-2 text-xl font-semibold tracking-tight text-zinc-950">
                    <NumberTicker value={item.value} format={item.format} />
                  </div>
                </HoverCard>
              </StaggerItem>
            ))}
          </Stagger>

          <FadeIn delay={0.08}>
            <Card>
              <CardHeader className="border-b border-zinc-200 pb-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <CardTitle>Buku kas</CardTitle>
                    <p className="mt-1 text-xs text-zinc-500">
                      <span className="font-mono tabular-nums">{total}</span>{" "}
                      transaksi ditemukan{hasFilter ? " sesuai filter" : ""}.
                    </p>
                  </div>
                </div>

                <form
                  key={`${q}|${type}|${category}|${from}|${to}`}
                  method="get"
                  className="mt-3 grid gap-2.5 lg:grid-cols-[1fr_auto_auto_auto_auto_auto]"
                >
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                    <Input
                      type="search"
                      name="q"
                      defaultValue={q}
                      placeholder="Cari keterangan atau kategori..."
                      className="pl-9"
                    />
                  </div>

                  <select
                    name="type"
                    defaultValue={type}
                    aria-label="Filter jenis transaksi"
                    className="h-10 rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-900 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  >
                    <option value="">Semua jenis</option>
                    {KEUANGAN_TYPES.map((value) => (
                      <option key={value} value={value}>
                        {KEUANGAN_TYPE_LABELS[value]}
                      </option>
                    ))}
                  </select>

                  <select
                    name="category"
                    defaultValue={category}
                    aria-label="Filter kategori"
                    className="h-10 rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-900 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  >
                    <option value="">Semua kategori</option>
                    {KATEGORI_KEUANGAN.map((value) => (
                      <option key={value} value={value}>
                        {value}
                      </option>
                    ))}
                  </select>

                  <Input
                    type="date"
                    name="from"
                    defaultValue={from}
                    aria-label="Dari tanggal"
                    className="font-mono tabular-nums"
                  />

                  <Input
                    type="date"
                    name="to"
                    defaultValue={to}
                    aria-label="Sampai tanggal"
                    className="font-mono tabular-nums"
                  />

                  <div className="flex gap-2">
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
                      <Wallet className="h-5 w-5" />
                    </div>
                    <h3 className="mt-4 text-sm font-semibold text-zinc-900">
                      {hasFilter
                        ? "Tidak ada transaksi yang cocok"
                        : "Belum ada transaksi kas"}
                    </h3>
                    <p className="mx-auto mt-1 max-w-sm text-xs text-zinc-500">
                      {hasFilter
                        ? "Coba ubah kata kunci atau filter yang digunakan."
                        : "Catat pemasukan atau pengeluaran pertama untuk mulai membangun buku kas."}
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
                            Catat kas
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
                          <TableHead>Tanggal</TableHead>
                          <TableHead>Keterangan</TableHead>
                          <TableHead>Kategori</TableHead>
                          <TableHead>Wilayah</TableHead>
                          <TableHead className="text-right">Nominal</TableHead>
                          <TableHead className="text-right">Aksi</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {rows.map((item) => (
                          <TableRow key={item.id}>
                            <TableCell className="whitespace-nowrap font-mono text-xs tabular-nums text-zinc-600">
                              {formatKeuanganDate(item.transaction_date)}
                            </TableCell>
                            <TableCell>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-medium text-zinc-950">
                                  {item.description}
                                </span>
                                <Badge
                                  variant={
                                    item.type === "pemasukan"
                                      ? "success"
                                      : "destructive"
                                  }
                                >
                                  {KEUANGAN_TYPE_LABELS[item.type]}
                                </Badge>
                              </div>
                              {item.created_by_name && (
                                <p className="mt-0.5 text-xs text-zinc-500">
                                  Dicatat oleh {item.created_by_name}
                                </p>
                              )}
                            </TableCell>
                            <TableCell>
                              <Badge variant="secondary">{item.category}</Badge>
                            </TableCell>
                            <TableCell className="font-mono text-xs tabular-nums text-zinc-600">
                              RW {item.rw}
                              {item.rt ? ` / RT ${item.rt}` : ""}
                            </TableCell>
                            <TableCell
                              className={`whitespace-nowrap text-right font-mono font-semibold tabular-nums ${
                                item.type === "pemasukan"
                                  ? "text-emerald-700"
                                  : "text-red-600"
                              }`}
                            >
                              {item.type === "pemasukan" ? "+" : "−"}
                              {formatRupiah(item.amount)}
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex items-center justify-end gap-1">
                                <Button
                                  asChild
                                  variant="ghost"
                                  size="icon-sm"
                                  title="Kuitansi"
                                >
                                  <Link
                                    href={`${baseHref}/${item.id}/kuitansi`}
                                    aria-label={`Kuitansi transaksi ${item.description}`}
                                  >
                                    <Receipt className="h-4 w-4 text-zinc-500" />
                                  </Link>
                                </Button>
                                {canManage && (
                                  <>
                                    <Button
                                      asChild
                                      variant="ghost"
                                      size="icon-sm"
                                      title="Edit"
                                    >
                                      <Link
                                        href={`${baseHref}/${item.id}/edit`}
                                        aria-label={`Edit transaksi ${item.description}`}
                                      >
                                        <Pencil className="h-4 w-4 text-zinc-500" />
                                      </Link>
                                    </Button>
                                    <ConfirmActionButton
                                      action={deleteKeuanganAction}
                                      id={item.id}
                                      title="Hapus transaksi kas?"
                                      description={`Transaksi "${item.description}" akan dihapus permanen dan tidak dapat dikembalikan.`}
                                    />
                                  </>
                                )}
                              </div>
                            </TableCell>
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
