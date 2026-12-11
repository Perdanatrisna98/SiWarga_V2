import { redirect } from "next/navigation";
import { requireSession } from "@/lib/auth";
import { listInformasi } from "@/lib/informasi";
import {
  getIuranStats,
  getWargaIuranStats,
  listIuranTagihan,
  listIuranTagihanForWarga,
} from "@/lib/iuran";
import { getKeuanganStats } from "@/lib/keuangan";
import { listLaporan } from "@/lib/laporan";
import {
  listPengajuanSurat,
  listVerifikasiPengajuanSurat,
  SURAT_TYPE_LABEL,
} from "@/lib/layanan";
import { isRole, ROLE_META } from "@/lib/roles";
import { getWargaByUserId, getWargaStats } from "@/lib/warga";
import { getWargaAccess } from "@/lib/warga-access";
import {
  RoleDashboardClient,
  type AgendaItem,
  type KpiCardItem,
  type PriorityQueueItem,
} from "@/components/role-dashboard-client";

export const dynamic = "force-dynamic";

function formatShortDate(value: string | null) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export default async function RoleDashboardPage({
  params,
}: {
  params: Promise<{ role: string }>;
}) {
  const session = await requireSession();
  const { role } = await params;

  if (!isRole(role) || role !== session.role) {
    redirect(`/dashboard/${session.role}`);
  }

  const meta = ROLE_META[session.role];
  const firstName = session.name.trim().split(/\s+/)[0] || session.name;
  const wilayahLabel =
    session.role === "admin"
      ? "Semua wilayah"
      : [
          session.rw ? `RW ${session.rw}` : null,
          session.rt ? `RT ${session.rt}` : null,
        ]
          .filter(Boolean)
          .join(" / ") || "Belum diatur";

  const todayLabel = new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date());

  const isManager = session.role !== "warga";
  const informasiList = await listInformasi(session, isManager).catch(() => []);
  const agenda: AgendaItem[] = informasiList.slice(0, 4).map((item) => ({
    id: item.id,
    title: item.title,
    category:
      item.category === "pengumuman"
        ? "Pengumuman"
        : item.category === "kegiatan"
          ? "Kegiatan"
          : "Galeri",
    dateLabel: formatShortDate(item.event_at ?? item.created_at),
    isImportant: item.is_important,
    href: `/dashboard/${session.role}/informasi`,
  }));

  const shortcuts = meta.modules
    .filter((m): m is typeof m & { href: string } => Boolean(m.href))
    .slice(0, 6)
    .map((m) => ({
      title: m.title,
      description: m.description,
      icon: m.icon,
      href: m.href,
    }));

  if (session.role === "warga") {
    const warga = await getWargaByUserId(session.id).catch(() => null);
    const [wargaIuranStats, tagihanRes, suratList, laporanList] =
      await Promise.all([
        warga
          ? getWargaIuranStats(warga.id).catch(() => null)
          : Promise.resolve(null),
        warga
          ? listIuranTagihanForWarga(warga.id, { page: 1 }).catch(() => null)
          : Promise.resolve(null),
        listPengajuanSurat(session).catch(() => []),
        listLaporan(session).catch(() => []),
      ]);

    const unpaidCount =
      (wargaIuranStats?.unpaid ?? 0) + (wargaIuranStats?.pending ?? 0);
    const activeSuratCount = suratList.filter(
      (s) => s.status === "menunggu" || s.status === "diproses",
    ).length;
    const activeLaporanCount = laporanList.filter(
      (l) => l.status === "menunggu" || l.status === "diproses",
    ).length;

    const kpis: KpiCardItem[] = [
      {
        id: "unpaid-amount",
        label: "Tagihan belum lunas",
        value: wargaIuranStats?.unpaidAmount ?? 0,
        format: "currency",
        helper: `${unpaidCount} tagihan aktif`,
        icon: "wallet",
        tone: unpaidCount > 0 ? "warning" : "success",
      },
      {
        id: "paid-count",
        label: "Iuran lunas",
        value: wargaIuranStats?.paid ?? 0,
        format: "number",
        helper: "Total tagihan terbayar",
        icon: "receipt",
        tone: "success",
      },
      {
        id: "surat-active",
        label: "Pengajuan surat",
        value: suratList.length,
        format: "number",
        helper: `${activeSuratCount} sedang diproses`,
        icon: "clock",
        tone: activeSuratCount > 0 ? "default" : "success",
      },
      {
        id: "laporan-active",
        label: "Laporan & tamu",
        value: laporanList.length,
        format: "number",
        helper: `${activeLaporanCount} menunggu tindak lanjut`,
        icon: "users",
      },
    ];

    const queue: PriorityQueueItem[] = [
      ...(tagihanRes?.rows ?? [])
        .filter((t) => t.status !== "lunas")
        .slice(0, 4)
        .map(
          (t): PriorityQueueItem => ({
            id: `iuran-${t.id}`,
            category: "iuran",
            title: t.title,
            subtitle: `Jatuh tempo ${formatShortDate(t.due_date)}`,
            code: new Intl.NumberFormat("id-ID", {
              style: "currency",
              currency: "IDR",
              maximumFractionDigits: 0,
            }).format(t.amount),
            statusLabel: t.status === "menunggu" ? "Menunggu verifikasi" : "Belum lunas",
            statusTone: t.status === "menunggu" ? "warning" : "destructive",
            dateLabel: t.period_label,
            href: `/dashboard/warga/iuran/${t.id}/bayar`,
            actionLabel: t.status === "menunggu" ? "Lihat status" : "Bayar",
          }),
        ),
      ...suratList
        .filter((s) => s.status === "menunggu" || s.status === "diproses")
        .slice(0, 3)
        .map(
          (s): PriorityQueueItem => ({
            id: `surat-${s.id}`,
            category: "surat",
            title: s.title,
            subtitle: SURAT_TYPE_LABEL[s.type],
            code: s.document_number ?? `#${s.id}`,
            statusLabel: s.status === "menunggu" ? "Menunggu" : "Diproses",
            statusTone: "warning",
            dateLabel: formatShortDate(s.created_at),
            href: "/dashboard/warga/layanan",
            actionLabel: "Detail",
          }),
        ),
      ...laporanList
        .filter((l) => l.status === "menunggu" || l.status === "diproses")
        .slice(0, 3)
        .map(
          (l): PriorityQueueItem => ({
            id: `laporan-${l.id}`,
            category: "laporan",
            title: l.title,
            subtitle: l.type === "tamu" ? "Tamu wajib lapor" : "Laporan warga",
            statusLabel: l.status === "menunggu" ? "Menunggu" : "Diproses",
            statusTone: "default",
            dateLabel: formatShortDate(l.created_at),
            href: "/dashboard/warga/laporan",
            actionLabel: "Pantau",
          }),
        ),
    ];

    return (
      <RoleDashboardClient
        firstName={firstName}
        roleLabel={meta.label}
        wilayahLabel={wilayahLabel}
        todayLabel={todayLabel}
        primaryAction={meta.primaryAction}
        kpis={kpis}
        queue={queue}
        agenda={agenda}
        shortcuts={shortcuts}
      />
    );
  }

  // Admin / RT / RW Operational Dashboard
  const access = getWargaAccess(session);
  const [wargaStats, keuanganStats, iuranStats, verifikasiSurat, pendingIuran, laporanList] =
    await Promise.all([
      getWargaStats(access).catch(() => ({
        total: 0,
        male: 0,
        female: 0,
        households: 0,
      })),
      getKeuanganStats(access).catch(() => ({
        balance: 0,
        income: 0,
        expense: 0,
        count: 0,
      })),
      getIuranStats(access).catch(() => ({
        total: 0,
        paid: 0,
        pending: 0,
        unpaid: 0,
        overdue: 0,
        paidAmount: 0,
        unpaidAmount: 0,
      })),
      listVerifikasiPengajuanSurat(session).catch(() => []),
      listIuranTagihan({ access, status: "menunggu", page: 1 }).catch(() => ({
        rows: [],
        total: 0,
      })),
      listLaporan(session).catch(() => []),
    ]);

  const paidPercent =
    iuranStats.total > 0
      ? Math.round((iuranStats.paid / iuranStats.total) * 100)
      : 0;

  const pendingSuratList = verifikasiSurat.filter(
    (s) => s.status === "menunggu" || s.status === "diproses",
  );
  const pendingLaporanList = laporanList.filter(
    (l) => l.status === "menunggu" || l.status === "diproses",
  );
  const totalAntrean =
    pendingSuratList.length + pendingIuran.total + pendingLaporanList.length;

  const kpis: KpiCardItem[] = [
    {
      id: "total-warga",
      label: "Total warga",
      value: wargaStats.total,
      format: "number",
      helper: `${wargaStats.households} kepala keluarga`,
      icon: "users",
    },
    {
      id: "saldo-kas",
      label: "Saldo kas wilayah",
      value: keuanganStats.balance,
      format: "currency",
      helper: `${keuanganStats.count} transaksi tercatat`,
      icon: "wallet",
      tone: keuanganStats.balance >= 0 ? "success" : "danger",
    },
    {
      id: "iuran-lunas",
      label: "Persentase iuran lunas",
      value: paidPercent,
      format: "percent",
      helper: `${iuranStats.paid} dari ${iuranStats.total} tagihan`,
      icon: "receipt",
      tone: paidPercent >= 75 ? "success" : "warning",
    },
    {
      id: "antrean-tindakan",
      label: "Perlu tindakan",
      value: totalAntrean,
      format: "number",
      helper: `${pendingSuratList.length} surat · ${pendingIuran.total} iuran · ${pendingLaporanList.length} laporan`,
      icon: "clock",
      tone: totalAntrean > 0 ? "warning" : "success",
    },
  ];

  const queue: PriorityQueueItem[] = [
    ...pendingSuratList.slice(0, 4).map(
      (s): PriorityQueueItem => ({
        id: `surat-${s.id}`,
        category: "surat",
        title: s.title,
        subtitle: `${s.applicant_name} · RT ${s.rt}/RW ${s.rw}`,
        code: s.nik,
        statusLabel: s.status === "menunggu" ? "Menunggu RT" : "Menunggu RW",
        statusTone: "warning",
        dateLabel: formatShortDate(s.created_at),
        href: `/dashboard/${session.role}/verifikasi-surat`,
        actionLabel: "Verifikasi",
      }),
    ),
    ...pendingIuran.rows.slice(0, 4).map(
      (t): PriorityQueueItem => ({
        id: `iuran-${t.id}`,
        category: "iuran",
        title: `${t.title} — ${t.warga_name}`,
        subtitle: `RT ${t.rt}/RW ${t.rw}`,
        code: new Intl.NumberFormat("id-ID", {
          style: "currency",
          currency: "IDR",
          maximumFractionDigits: 0,
        }).format(t.amount),
        statusLabel: "Perlu verifikasi",
        statusTone: "warning",
        dateLabel: t.period_label,
        href: `/dashboard/${session.role}/iuran/${t.id}/verifikasi`,
        actionLabel: "Periksa",
      }),
    ),
    ...pendingLaporanList.slice(0, 4).map(
      (l): PriorityQueueItem => ({
        id: `laporan-${l.id}`,
        category: "laporan",
        title: l.title,
        subtitle: `${l.reporter_name} · RT ${l.rt}/RW ${l.rw}`,
        statusLabel: l.status === "menunggu" ? "Baru" : "Diproses",
        statusTone: l.status === "menunggu" ? "destructive" : "default",
        dateLabel: formatShortDate(l.created_at),
        href: `/dashboard/${session.role}/laporan`,
        actionLabel: "Tindak lanjuti",
      }),
    ),
  ];

  return (
    <RoleDashboardClient
      firstName={firstName}
      roleLabel={meta.label}
      wilayahLabel={wilayahLabel}
      todayLabel={todayLabel}
      primaryAction={meta.primaryAction}
      kpis={kpis}
      queue={queue}
      agenda={agenda}
      shortcuts={shortcuts}
    />
  );
}
