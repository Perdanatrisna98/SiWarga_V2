import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  Home,
  Info,
  Receipt,
  User,
  Wallet,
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cancelSubmissionAction } from "@/lib/actions/iuran";
import { requireSession } from "@/lib/auth";
import {
  getWargaIuranStats,
  listIuranTagihanForWarga,
} from "@/lib/iuran";
import { getWargaByUserId } from "@/lib/warga";
import {
  IURAN_PAYMENT_METHOD_LABELS,
  formatIuranDate,
  formatIuranDateTime,
  formatPeriode,
  formatRupiah,
  isIuranStatus,
  isOverdue,
  type IuranTagihanRecord,
} from "@/lib/iuran-types";

export const metadata: Metadata = {
  title: "Iuran Saya",
};

type SearchParams = Promise<{
  status?: string | string[];
  page?: string | string[];
  notice?: string | string[];
}>;

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

function buildQuery(status: string, page: number): string {
  const params = new URLSearchParams();
  if (status) params.set("status", status);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `?${query}` : "";
}

const NOTICE_META: Record<
  string,
  { message: string; tone: "success" | "error" | "warning" | "info" }
> = {
  submitted: {
    message:
      "Pembayaran berhasil diajukan. Jika memilih tunai, serahkan uang ke pengurus RT/RW dan tunggu konfirmasi penerimaan.",
    tone: "success",
  },
  "submitted-canceled": {
    message: "Pengajuan pembayaran dibatalkan. Anda dapat memilih metode lain.",
    tone: "success",
  },
  "submit-cancel-error": {
    message:
      "Pengajuan tidak dapat dibatalkan karena sudah diverifikasi pengurus.",
    tone: "error",
  },
  "already-submitted": {
    message:
      "Pembayaran untuk tagihan ini sudah diajukan. Pengurus RT/RW akan mengonfirmasi setelah menerima pembayaran.",
    tone: "info",
  },
  "midtrans-paid": {
    message:
      "Pembayaran Midtrans berhasil dikonfirmasi. Kuitansi Anda sudah tersedia.",
    tone: "success",
  },
  "midtrans-pending": {
    message:
      "Pembayaran Midtrans masih diproses. Status akan diperbarui otomatis setelah dikonfirmasi.",
    tone: "info",
  },
  "midtrans-failed": {
    message:
      "Pembayaran Midtrans belum berhasil. Tagihan tetap terbuka dan dapat dibayar ulang.",
    tone: "error",
  },
  "midtrans-error": {
    message:
      "Status pembayaran Midtrans belum dapat diverifikasi. Silakan cek kembali beberapa saat lagi.",
    tone: "warning",
  },
};

export default async function WargaIuranPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const session = await requireSession();

  if (session.role !== "warga") {
    redirect(`/dashboard/${session.role}`);
  }

  const sp = await searchParams;
  const statusFilter = first(sp.status);
  const status = isIuranStatus(statusFilter) ? statusFilter : "";
  const requestedPage = Math.max(1, Number(first(sp.page)) || 1);
  const notice = NOTICE_META[first(sp.notice)];

  const warga = await getWargaByUserId(session.id);
  const baseHref = "/dashboard/warga/iuran";

  if (!warga) {
    return (
      <div className="space-y-6">
        <FadeIn>
          <div className="border-b border-zinc-200 pb-5">
            <Badge variant="default">Iuran saya</Badge>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-zinc-950">
              Tagihan iuran
            </h1>
            <p className="mt-1 text-sm text-zinc-500">
              Lengkapi profil kependudukan Anda agar tagihan iuran dapat
              ditampilkan.
            </p>
          </div>
        </FadeIn>

        <Card className="border-amber-200 bg-amber-50">
          <CardContent className="flex items-start gap-3 p-5 text-sm text-amber-900">
            <Info className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-semibold">Profil warga belum terhubung.</p>
              <p className="mt-1 leading-relaxed">
                Lengkapi data kependudukan melalui menu Profil Saya. Setelah
                tersimpan, tagihan iuran dari pengurus RT/RW akan muncul di sini.
              </p>
              <Button asChild size="sm" className="mt-4">
                <Link href="/dashboard/warga/profil">
                  <User className="h-3.5 w-3.5" />
                  Isi profil saya
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  let data: {
    rows: IuranTagihanRecord[];
    total: number;
    page: number;
    totalPages: number;
  } | null = null;
  let stats: Awaited<ReturnType<typeof getWargaIuranStats>> | null = null;
  let loadError = false;

  try {
    const [list, summary] = await Promise.all([
      listIuranTagihanForWarga(warga.id, { status, page: requestedPage }),
      getWargaIuranStats(warga.id),
    ]);
    data = list;
    stats = summary;
  } catch (error) {
    console.error("Gagal memuat iuran warga:", error);
    loadError = true;
  }

  const rows = data?.rows ?? [];
  const page = data?.page ?? 1;
  const totalPages = data?.totalPages ?? 1;
  const total = data?.total ?? 0;

  const statItems = [
    {
      label: "Total tagihan",
      value: stats?.total ?? 0,
      format: "number" as const,
      icon: Receipt,
      tone: "bg-blue-50 text-primary",
    },
    {
      label: "Sudah dibayar",
      value: stats?.paid ?? 0,
      format: "number" as const,
      icon: Check,
      tone: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "Menunggu verifikasi",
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
      label: "Total tunggakan",
      value: stats?.unpaidAmount ?? 0,
      format: "currency" as const,
      icon: Wallet,
      tone: "bg-red-50 text-red-700",
    },
  ];

  return (
    <div className="space-y-6">
      {notice && <QueryToast message={notice.message} tone={notice.tone} />}

      <FadeIn>
        <div className="flex flex-col gap-4 border-b border-zinc-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Badge variant="default">Iuran saya</Badge>
              <Badge variant="outline" className="gap-1 font-mono text-zinc-600">
                <Home className="h-3 w-3 text-zinc-400" />
                RW {warga.rw} / RT {warga.rt}
              </Badge>
            </div>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-zinc-950">
              Tagihan &amp; kuitansi iuran
            </h1>
            <p className="mt-1 text-sm text-zinc-500">
              Pilih pembayaran tunai melalui pengurus atau bayar online via QRIS
              Midtrans.
            </p>
          </div>

          <Button asChild variant="outline">
            <Link href="/dashboard/warga/profil">
              <User className="h-4 w-4" />
              Profil saya
            </Link>
          </Button>
        </div>
      </FadeIn>

      {loadError ? (
        <Card className="border-amber-200 bg-amber-50">
          <CardContent className="p-5 text-sm text-amber-900">
            <p className="font-semibold">Data iuran belum dapat dimuat.</p>
            <p className="mt-1">
              Pastikan database aktif dan tabel iuran sudah dibuat oleh pengurus.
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

          <div className="flex flex-wrap gap-2">
            {[
              { value: "", label: "Semua", href: baseHref },
              {
                value: "belum",
                label: "Belum dibayar",
                href: `${baseHref}?status=belum`,
              },
              {
                value: "menunggu",
                label: "Menunggu verifikasi",
                href: `${baseHref}?status=menunggu`,
              },
              {
                value: "lunas",
                label: "Lunas",
                href: `${baseHref}?status=lunas`,
              },
            ].map((tab) => (
              <Button
                key={tab.value}
                asChild
                variant={status === tab.value ? "default" : "outline"}
                size="sm"
              >
                <Link href={tab.href}>{tab.label}</Link>
              </Button>
            ))}
          </div>

          <FadeIn delay={0.08}>
            <Card>
              <CardHeader className="border-b border-zinc-200 pb-4">
                <CardTitle>Daftar tagihan</CardTitle>
                <p className="mt-1 text-xs text-zinc-500">
                  <span className="font-mono tabular-nums">{total}</span> tagihan
                  untuk {warga.name}.
                </p>
              </CardHeader>

              <CardContent className="p-0">
                {rows.length === 0 ? (
                  <div className="px-6 py-14 text-center">
                    <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-zinc-100 text-zinc-400">
                      <Receipt className="h-5 w-5" />
                    </div>
                    <h3 className="mt-4 text-sm font-semibold text-zinc-900">
                      Belum ada tagihan
                    </h3>
                    <p className="mx-auto mt-1 max-w-sm text-xs text-zinc-500">
                      Tagihan iuran akan muncul di sini setelah pengurus RT/RW
                      membuatnya untuk wilayah Anda.
                    </p>
                  </div>
                ) : (
                  <>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Iuran</TableHead>
                          <TableHead>Periode</TableHead>
                          <TableHead className="text-right">Nominal</TableHead>
                          <TableHead>Jatuh tempo</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead className="text-right">Aksi</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {rows.map((item) => {
                          const overdue = isOverdue(item.due_date, item.status);
                          const pending = item.status === "menunggu";

                          return (
                            <TableRow key={item.id}>
                              <TableCell>
                                <p className="font-medium text-zinc-950">
                                  {item.jenis_name}
                                </p>
                                <p className="mt-0.5 text-xs text-zinc-500">
                                  {item.jenis_period === "bulanan"
                                    ? "Iuran bulanan"
                                    : "Iuran sekali"}
                                </p>
                              </TableCell>
                              <TableCell className="font-mono text-xs tabular-nums text-zinc-600">
                                {formatPeriode(item.periode)}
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
                                    item.status === "lunas"
                                      ? "success"
                                      : pending
                                        ? "default"
                                        : overdue
                                          ? "destructive"
                                          : "warning"
                                  }
                                >
                                  {item.status === "lunas"
                                    ? "Lunas"
                                    : pending
                                      ? item.payment_method === "cash"
                                        ? "Menunggu pembayaran tunai"
                                        : "Menunggu verifikasi"
                                      : overdue
                                        ? "Tunggakan"
                                        : "Belum dibayar"}
                                </Badge>
                                {item.status === "lunas" && item.paid_at && (
                                  <p className="mt-1 font-mono text-[11px] tabular-nums text-zinc-400">
                                    {formatIuranDateTime(item.paid_at)}
                                    {item.payment_method === "midtrans"
                                      ? " · Midtrans"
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
                                {item.status === "lunas" ? (
                                  <Button asChild variant="outline" size="sm">
                                    <Link href={`${baseHref}/${item.id}/kuitansi`}>
                                      <Receipt className="h-3.5 w-3.5 text-emerald-700" />
                                      Kuitansi
                                    </Link>
                                  </Button>
                                ) : pending ? (
                                  <div className="flex items-center justify-end gap-1.5">
                                    <span className="text-xs font-medium text-primary">
                                      Menunggu
                                    </span>
                                    <ConfirmActionButton
                                      action={cancelSubmissionAction}
                                      id={item.id}
                                      icon="x"
                                      title="Batalkan pengajuan pembayaran?"
                                      description={`Pengajuan ${IURAN_PAYMENT_METHOD_LABELS[item.payment_method ?? "cash"]} untuk ${item.jenis_name} akan dibatalkan dan bukti pembayaran dihapus.`}
                                      confirmLabel="Batalkan"
                                      triggerLabel="Batalkan pengajuan"
                                    />
                                  </div>
                                ) : (
                                  <Button asChild size="sm">
                                    <Link href={`${baseHref}/${item.id}/bayar`}>
                                      <Wallet className="h-3.5 w-3.5" />
                                      Bayar
                                    </Link>
                                  </Button>
                                )}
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
                          <Link href={`${baseHref}${buildQuery(status, page - 1)}`}>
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
                          <Link href={`${baseHref}${buildQuery(status, page + 1)}`}>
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
