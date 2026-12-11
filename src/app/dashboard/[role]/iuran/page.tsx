import type { Metadata } from "next";
import Link from "next/link";
import {
  Building2,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  FileText,
  Info,
  Plus,
  Receipt,
  Search,
  Settings,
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
import { cancelPaymentAction, deleteTagihanAction } from "@/lib/actions/iuran";
import {
  getIuranStats,
  listIuranTagihan,
  listIuranTagihanGroups,
} from "@/lib/iuran";
import { requireKeuanganManager } from "@/lib/keuangan-access";
import {
  IURAN_PAYMENT_METHOD_LABELS,
  IURAN_STATUSES,
  IURAN_STATUS_LABELS,
  formatIuranDate,
  formatIuranDateTime,
  formatPeriode,
  formatRupiah,
  isIuranStatus,
  isOverdue,
  type IuranStats,
  type IuranTagihanRecord,
} from "@/lib/iuran-types";

export const metadata: Metadata = {
  title: "Kelola Iuran",
};

type SearchParams = Promise<{
  q?: string | string[];
  status?: string | string[];
  jenis?: string | string[];
  periode?: string | string[];
  grup?: string | string[];
  grup_periode?: string | string[];
  page?: string | string[];
  notice?: string | string[];
  count?: string | string[];
}>;

const NOTICE_META: Record<
  string,
  { message: string; tone: "success" | "error" | "warning" }
> = {
  generated: { message: "Tagihan iuran berhasil dibuat.", tone: "success" },
  "generated-none": {
    message:
      "Tidak ada tagihan baru. Semua warga aktif sudah memiliki tagihan untuk periode ini.",
    tone: "warning",
  },
  verified: {
    message:
      "Pembayaran berhasil dicatat. Pemasukan kas dan kuitansi otomatis dibuat.",
    tone: "success",
  },
  "already-paid": {
    message: "Tagihan ini sudah berstatus lunas.",
    tone: "warning",
  },
  canceled: {
    message: "Verifikasi pembayaran dibatalkan dan transaksi kas terkait dihapus.",
    tone: "success",
  },
  "not-paid": {
    message: "Tagihan ini belum dibayar, tidak ada verifikasi untuk dibatalkan.",
    tone: "warning",
  },
  deleted: { message: "Tagihan iuran berhasil dihapus.", tone: "success" },
  "delete-error": {
    message:
      "Tagihan gagal dihapus. Hanya tagihan berstatus belum dibayar yang dapat dihapus.",
    tone: "error",
  },
  "verify-error": {
    message: "Verifikasi pembayaran gagal. Silakan coba lagi.",
    tone: "error",
  },
  rejected: {
    message:
      "Pengajuan pembayaran ditolak. Status tagihan kembali menjadi belum dibayar.",
    tone: "success",
  },
  "reject-error": {
    message: "Pengajuan pembayaran gagal ditolak. Silakan coba lagi.",
    tone: "error",
  },
  "cancel-error": {
    message: "Pembatalan verifikasi gagal. Silakan coba lagi.",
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

export default async function IuranPage({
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
  const statusFilter = first(sp.status);
  const status = isIuranStatus(statusFilter) ? statusFilter : "";
  const jenisId = /^\d+$/.test(first(sp.jenis)) ? Number(first(sp.jenis)) : 0;
  const periode = first(sp.periode).slice(0, 10);
  const groupIdRaw = Number(first(sp.grup));
  const groupPeriode = first(sp.grup_periode).slice(0, 10);
  const selectedGroup =
    Number.isInteger(groupIdRaw) &&
    groupIdRaw > 0 &&
    /^\d{4}(?:-(?:0[1-9]|1[0-2]))?$/.test(groupPeriode)
      ? { jenisId: groupIdRaw, periode: groupPeriode }
      : null;
  const requestedPage = Math.max(1, Number(first(sp.page)) || 1);
  const noticeKey = first(sp.notice);
  const notice = NOTICE_META[noticeKey];
  const count = Math.max(0, Number(first(sp.count)) || 0);

  let data: {
    rows: IuranTagihanRecord[];
    total: number;
    page: number;
    totalPages: number;
  } | null = null;
  let stats: IuranStats | null = null;
  let groups: Awaited<ReturnType<typeof listIuranTagihanGroups>> = [];
  let loadError = false;

  try {
    const [list, summary, groupList] = await Promise.all([
      selectedGroup
        ? listIuranTagihan({
            q,
            status,
            jenisId: selectedGroup.jenisId,
            periode: selectedGroup.periode,
            page: requestedPage,
            access,
          })
        : Promise.resolve(null),
      getIuranStats(access),
      selectedGroup ? Promise.resolve([]) : listIuranTagihanGroups(access),
    ]);
    if (list) data = list;
    stats = summary;
    groups = groupList;
  } catch (error) {
    console.error("Gagal memuat data iuran:", error);
    loadError = true;
  }

  const rows = data?.rows ?? [];
  const total = data?.total ?? 0;
  const page = data?.page ?? 1;
  const totalPages = data?.totalPages ?? 1;
  const hasFilter = Boolean(q || status || jenisId || periode);
  const canManage = !access.blocked;
  const baseHref = `/dashboard/${role}/iuran`;
  const filters = {
    q,
    status,
    jenis: selectedGroup
      ? String(selectedGroup.jenisId)
      : jenisId
        ? String(jenisId)
        : "",
    periode: selectedGroup?.periode ?? periode,
    grup: selectedGroup ? String(selectedGroup.jenisId) : "",
    grup_periode: selectedGroup?.periode ?? "",
  };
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
      label: "Total tagihan",
      value: stats?.total ?? 0,
      format: "number" as const,
      icon: Receipt,
      tone: "bg-blue-50 text-primary",
    },
    {
      label: "Sudah lunas",
      value: stats?.paid ?? 0,
      format: "number" as const,
      icon: Check,
      tone: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "Menunggu pengurus",
      value: stats?.pending ?? 0,
      format: "number" as const,
      icon: Clock,
      tone: "bg-blue-50 text-blue-700",
    },
    {
      label: "Belum dibayar",
      value: stats?.unpaid ?? 0,
      format: "number" as const,
      icon: Clock,
      tone: "bg-amber-50 text-amber-700",
    },
    {
      label: "Tunggakan",
      value: stats?.unpaidAmount ?? 0,
      format: "currency" as const,
      icon: Wallet,
      tone: "bg-red-50 text-red-700",
    },
  ];

  const noticeMessage =
    noticeKey === "generated" && count > 0
      ? `${count} tagihan iuran berhasil dibuat.`
      : notice?.message;

  return (
    <div className="space-y-6">
      {noticeMessage && (
        <QueryToast message={noticeMessage} tone={notice?.tone ?? "success"} />
      )}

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
              Kelola iuran &amp; verifikasi
            </h1>
            <p className="mt-1 text-sm text-zinc-500">
              Buat tagihan warga, verifikasi pembayaran, dan cetak kuitansi iuran
              secara otomatis.
            </p>
          </div>

          {canManage && (
            <div className="flex flex-wrap gap-2">
              <Button asChild variant="outline">
                <Link href={`${baseHref}/jenis`}>
                  <Settings className="h-4 w-4" />
                  Jenis iuran
                </Link>
              </Button>
              <Button asChild>
                <Link href={`${baseHref}/generate`}>
                  <Plus className="h-4 w-4" />
                  Buat tagihan
                </Link>
              </Button>
            </div>
          )}
        </div>
      </FadeIn>

      <div className="flex flex-wrap gap-2">
        <Button asChild variant="outline" size="sm">
          <Link href={`/dashboard/${role}/keuangan`}>
            <Wallet className="h-3.5 w-3.5" />
            Kas
          </Link>
        </Button>
        <Button asChild variant="default" size="sm">
          <Link href={baseHref}>
            <Receipt className="h-3.5 w-3.5" />
            Iuran &amp; verifikasi
          </Link>
        </Button>
        {canManage && (
          <Button asChild variant="outline" size="sm">
            <Link href={`${baseHref}/jenis`}>
              <Settings className="h-3.5 w-3.5" />
              Jenis iuran
            </Link>
          </Button>
        )}
      </div>

      {access.blocked && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            Akun Anda belum memiliki wilayah. Hubungi admin agar wilayah RW/RT
            ditetapkan sebelum mengelola iuran.
          </p>
        </div>
      )}

      {loadError ? (
        <Card className="border-amber-200 bg-amber-50">
          <CardContent className="p-5 text-sm text-amber-900">
            <p className="font-semibold">Data iuran belum dapat dimuat.</p>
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
          <Stagger className="grid grid-cols-2 gap-4 lg:grid-cols-5">
            {statItems.map((item) => (
              <StaggerItem key={item.label}>
                <HoverCard className="p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-medium text-zinc-500">
                      {item.label}
                    </p>
                    <span
                      className={`grid h-7 w-7 place-items-center rounded-lg ${item.tone}`}
                    >
                      <item.icon className="h-3.5 w-3.5" />
                    </span>
                  </div>
                  <div className="mt-2 text-lg font-semibold tracking-tight text-zinc-950">
                    <NumberTicker value={item.value} format={item.format} />
                  </div>
                </HoverCard>
              </StaggerItem>
            ))}
          </Stagger>

          <FadeIn delay={0.08}>
            <Card>
              <CardHeader className="border-b border-zinc-200 pb-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <CardTitle>
                      {selectedGroup
                        ? `${rows[0]?.jenis_name ?? "Tagihan iuran"} · ${formatPeriode(selectedGroup.periode)}`
                        : "Grup tagihan iuran"}
                    </CardTitle>
                    <p className="mt-1 text-xs text-zinc-500">
                      {selectedGroup
                        ? `${total} warga dalam grup ini${hasFilter ? " sesuai filter" : ""}.`
                        : `${groups.length} grup tagihan · pilih grup untuk melihat status pembayaran warga.`}
                    </p>
                  </div>

                  {selectedGroup && (
                    <Button asChild variant="outline" size="sm">
                      <Link href={baseHref}>
                        <ChevronLeft className="h-3.5 w-3.5" />
                        Kembali ke grup
                      </Link>
                    </Button>
                  )}
                </div>

                {selectedGroup && (
                  <form
                    key={`${selectedGroup.jenisId}|${selectedGroup.periode}|${q}|${status}`}
                    method="get"
                    className="mt-3 grid gap-2.5 lg:grid-cols-[1fr_auto_auto]"
                  >
                    <input
                      type="hidden"
                      name="grup"
                      value={selectedGroup.jenisId}
                    />
                    <input
                      type="hidden"
                      name="grup_periode"
                      value={selectedGroup.periode}
                    />
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                      <Input
                        type="search"
                        name="q"
                        defaultValue={q}
                        placeholder="Cari nama warga, NIK, atau jenis iuran..."
                        className="pl-9"
                      />
                    </div>

                    <select
                      name="status"
                      defaultValue={status}
                      aria-label="Filter status"
                      className="h-10 rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-900 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                    >
                      <option value="">Semua status</option>
                      {IURAN_STATUSES.map((value) => (
                        <option key={value} value={value}>
                          {IURAN_STATUS_LABELS[value]}
                        </option>
                      ))}
                    </select>

                    <div className="flex gap-2">
                      <Button type="submit" variant="secondary">
                        Filter
                      </Button>
                      {hasFilter && (
                        <Button asChild variant="outline">
                          <Link
                            href={`${baseHref}?grup=${selectedGroup.jenisId}&grup_periode=${selectedGroup.periode}`}
                          >
                            Reset
                          </Link>
                        </Button>
                      )}
                    </div>
                  </form>
                )}
              </CardHeader>

              <CardContent className="p-0">
                {!selectedGroup ? (
                  groups.length === 0 ? (
                    <div className="px-6 py-14 text-center">
                      <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-zinc-100 text-zinc-400">
                        <Receipt className="h-5 w-5" />
                      </div>
                      <h3 className="mt-4 text-sm font-semibold text-zinc-900">
                        Belum ada grup tagihan
                      </h3>
                      <p className="mx-auto mt-1 max-w-sm text-xs text-zinc-500">
                        Buat tagihan iuran untuk menampilkan grup beserta status
                        pembayaran warganya.
                      </p>
                      {canManage && (
                        <Button asChild size="sm" className="mt-4">
                          <Link href={`${baseHref}/generate`}>
                            <Plus className="h-3.5 w-3.5" />
                            Buat tagihan
                          </Link>
                        </Button>
                      )}
                    </div>
                  ) : (
                    <div className="grid gap-4 p-5 md:grid-cols-2 xl:grid-cols-3">
                      {groups.map((group) => (
                        <Link
                          key={`${group.jenis_id}-${group.periode}`}
                          href={`${baseHref}?grup=${group.jenis_id}&grup_periode=${encodeURIComponent(group.periode)}`}
                          className="group rounded-xl border border-zinc-200 bg-white p-4 transition-all hover:-translate-y-0.5 hover:border-blue-200"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <Badge variant="default" className="font-mono">
                                {formatPeriode(group.periode)}
                              </Badge>
                              <h3 className="mt-2 text-base font-semibold text-zinc-950">
                                {group.jenis_name}
                              </h3>
                              <p className="mt-0.5 font-mono text-xs tabular-nums text-zinc-500">
                                Jatuh tempo {formatIuranDate(group.due_date)}
                              </p>
                            </div>
                            <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-zinc-400 transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                          </div>
                          <div className="mt-4 grid grid-cols-3 gap-2 border-t border-zinc-100 pt-3 text-center">
                            <div>
                              <p className="font-mono text-lg font-semibold tabular-nums text-emerald-700">
                                {group.paid}
                              </p>
                              <p className="text-[11px] text-zinc-500">Lunas</p>
                            </div>
                            <div>
                              <p className="font-mono text-lg font-semibold tabular-nums text-primary">
                                {group.pending}
                              </p>
                              <p className="text-[11px] text-zinc-500">
                                Menunggu
                              </p>
                            </div>
                            <div>
                              <p className="font-mono text-lg font-semibold tabular-nums text-amber-700">
                                {group.unpaid}
                              </p>
                              <p className="text-[11px] text-zinc-500">
                                Belum bayar
                              </p>
                            </div>
                          </div>
                          <p className="mt-3 font-mono text-[11px] tabular-nums text-zinc-400">
                            {group.total} warga · {formatIuranDateTime(group.last_created_at)}
                          </p>
                        </Link>
                      ))}
                    </div>
                  )
                ) : rows.length === 0 ? (
                  <div className="px-6 py-14 text-center">
                    <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-zinc-100 text-zinc-400">
                      <Receipt className="h-5 w-5" />
                    </div>
                    <h3 className="mt-4 text-sm font-semibold text-zinc-900">
                      {hasFilter
                        ? "Tidak ada tagihan yang cocok"
                        : "Belum ada tagihan iuran"}
                    </h3>
                    <p className="mx-auto mt-1 max-w-sm text-xs text-zinc-500">
                      {hasFilter
                        ? "Coba ubah kata kunci atau filter yang digunakan."
                        : "Buat tagihan otomatis untuk seluruh warga aktif pada wilayah Anda."}
                    </p>
                    {hasFilter && (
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
                          <TableHead>Warga</TableHead>
                          <TableHead>Iuran</TableHead>
                          <TableHead className="text-right">Nominal</TableHead>
                          <TableHead>Jatuh tempo</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead className="text-right">Aksi</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {rows.map((item) => {
                          const overdue = isOverdue(item.due_date, item.status);
                          const paid = item.status === "lunas";
                          const pending = item.status === "menunggu";

                          return (
                            <TableRow key={item.id}>
                              <TableCell>
                                <p className="font-medium text-zinc-950">
                                  {item.warga_name}
                                </p>
                                <p className="mt-0.5 font-mono text-xs tabular-nums text-zinc-500">
                                  {item.warga_nik}
                                </p>
                                <Badge
                                  variant="secondary"
                                  className="mt-1 font-mono tabular-nums"
                                >
                                  RW {item.rw} / RT {item.rt}
                                </Badge>
                              </TableCell>
                              <TableCell>
                                <p className="font-medium text-zinc-900">
                                  {item.jenis_name}
                                </p>
                                <p className="mt-0.5 font-mono text-xs tabular-nums text-zinc-500">
                                  Periode {formatPeriode(item.periode)}
                                </p>
                              </TableCell>
                              <TableCell className="whitespace-nowrap text-right font-mono font-semibold tabular-nums text-zinc-950">
                                {formatRupiah(item.amount)}
                              </TableCell>
                              <TableCell className="whitespace-nowrap font-mono text-xs tabular-nums text-zinc-600">
                                {formatIuranDate(item.due_date)}
                              </TableCell>
                              <TableCell>
                                <Badge
                                  variant={
                                    paid
                                      ? "success"
                                      : pending
                                        ? "default"
                                        : overdue
                                          ? "destructive"
                                          : "warning"
                                  }
                                >
                                  {paid
                                    ? "Lunas"
                                    : pending
                                      ? item.payment_method === "cash"
                                        ? "Menunggu pembayaran tunai"
                                        : "Menunggu verifikasi"
                                      : overdue
                                        ? "Tunggakan"
                                        : "Belum dibayar"}
                                </Badge>
                                {paid && item.paid_at && (
                                  <p className="mt-1 font-mono text-[11px] tabular-nums text-zinc-400">
                                    {formatIuranDateTime(item.paid_at)}
                                    {item.payment_method === "midtrans"
                                      ? " · Midtrans"
                                      : item.paid_by_name
                                        ? ` · ${item.paid_by_name}`
                                        : ""}
                                  </p>
                                )}
                                {pending && (
                                  <p className="mt-1 text-[11px] text-zinc-500">
                                    {item.payment_method
                                      ? IURAN_PAYMENT_METHOD_LABELS[
                                          item.payment_method
                                        ]
                                      : "Menunggu metode"}
                                    {item.submitted_at
                                      ? ` · ${formatIuranDateTime(item.submitted_at)}`
                                      : ""}
                                  </p>
                                )}
                                {pending && item.proof_path && (
                                  <a
                                    href={item.proof_path}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                                  >
                                    <FileText className="h-3 w-3" />
                                    Lihat bukti
                                  </a>
                                )}
                              </TableCell>
                              <TableCell className="text-right">
                                <div className="flex items-center justify-end gap-1.5">
                                  {paid ? (
                                    <>
                                      <Button
                                        asChild
                                        variant="outline"
                                        size="icon-sm"
                                        title="Kuitansi"
                                      >
                                        <Link
                                          href={`${baseHref}/${item.id}/kuitansi`}
                                          aria-label={`Kuitansi ${item.warga_name}`}
                                        >
                                          <Receipt className="h-4 w-4 text-emerald-700" />
                                        </Link>
                                      </Button>
                                      {canManage && (
                                        <ConfirmActionButton
                                          action={cancelPaymentAction}
                                          id={item.id}
                                          icon="x"
                                          title="Batalkan verifikasi pembayaran?"
                                          description={`Status tagihan ${item.warga_name} akan kembali menjadi belum dibayar dan transaksi kas sebesar ${formatRupiah(item.amount)} akan dihapus.`}
                                          confirmLabel="Batalkan"
                                          triggerLabel="Batalkan verifikasi"
                                        />
                                      )}
                                    </>
                                  ) : pending ? (
                                    canManage && (
                                      <Button asChild size="sm">
                                        <Link
                                          href={`${baseHref}/${item.id}/verifikasi`}
                                        >
                                          <Eye className="h-3.5 w-3.5" />
                                          {item.payment_method === "cash"
                                            ? "Konfirmasi tunai"
                                            : "Periksa"}
                                        </Link>
                                      </Button>
                                    )
                                  ) : (
                                    canManage && (
                                      <>
                                        <Button
                                          asChild
                                          size="sm"
                                          variant="outline"
                                        >
                                          <Link
                                            href={`${baseHref}/${item.id}/verifikasi`}
                                          >
                                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                                            Catat bayar
                                          </Link>
                                        </Button>
                                        <ConfirmActionButton
                                          action={deleteTagihanAction}
                                          id={item.id}
                                          title="Hapus tagihan iuran?"
                                          description={`Tagihan ${item.jenis_name} untuk ${item.warga_name} akan dihapus permanen.`}
                                        />
                                      </>
                                    )
                                  )}
                                </div>
                              </TableCell>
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
