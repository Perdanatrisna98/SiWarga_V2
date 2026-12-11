"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  MapPin,
  Megaphone,
  Receipt,
  Users,
  Wallet,
} from "lucide-react";
import { Icon, type IconName } from "@/components/icons";
import {
  AnimatedTabPill,
  FadeIn,
  HoverCard,
  NumberTicker,
  Stagger,
  StaggerItem,
} from "@/components/motion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export type KpiCardItem = {
  id: string;
  label: string;
  value: number;
  format: "number" | "currency" | "percent";
  helper: string;
  icon: "users" | "wallet" | "receipt" | "clock";
  tone?: "default" | "success" | "warning" | "danger";
};

export type PriorityQueueItem = {
  id: string;
  category: "surat" | "iuran" | "laporan";
  title: string;
  subtitle: string;
  code?: string;
  statusLabel: string;
  statusTone: "warning" | "default" | "success" | "destructive";
  dateLabel: string;
  href: string;
  actionLabel: string;
};

export type AgendaItem = {
  id: number;
  title: string;
  category: string;
  dateLabel: string;
  isImportant: boolean;
  href: string;
};

export type ShortcutModule = {
  title: string;
  description: string;
  icon: IconName;
  href: string;
};

const KPI_ICONS = {
  users: Users,
  wallet: Wallet,
  receipt: Receipt,
  clock: Clock,
};

const QUEUE_ICONS = {
  surat: FileText,
  iuran: Receipt,
  laporan: Megaphone,
};

export function RoleDashboardClient({
  firstName,
  roleLabel,
  wilayahLabel,
  todayLabel,
  primaryAction,
  kpis,
  queue,
  agenda,
  shortcuts,
}: {
  firstName: string;
  roleLabel: string;
  wilayahLabel: string;
  todayLabel: string;
  primaryAction: { label: string; href: string };
  kpis: KpiCardItem[];
  queue: PriorityQueueItem[];
  agenda: AgendaItem[];
  shortcuts: ShortcutModule[];
}) {
  const [activeTab, setActiveTab] = React.useState<
    "semua" | "surat" | "iuran" | "laporan"
  >("semua");

  const filteredQueue = React.useMemo(() => {
    if (activeTab === "semua") return queue;
    return queue.filter((item) => item.category === activeTab);
  }, [queue, activeTab]);

  const counts = React.useMemo(
    () => ({
      semua: queue.length,
      surat: queue.filter((i) => i.category === "surat").length,
      iuran: queue.filter((i) => i.category === "iuran").length,
      laporan: queue.filter((i) => i.category === "laporan").length,
    }),
    [queue],
  );

  const tabs: { id: "semua" | "surat" | "iuran" | "laporan"; label: string }[] =
    [
      { id: "semua", label: "Semua" },
      { id: "surat", label: "Surat" },
      { id: "iuran", label: "Iuran" },
      { id: "laporan", label: "Laporan" },
    ];

  return (
    <div className="space-y-6">
      {/* Header Ringkas */}
      <FadeIn>
        <div className="flex flex-col gap-4 border-b border-zinc-200 pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="default">{roleLabel}</Badge>
              <Badge variant="outline" className="gap-1 text-zinc-600">
                <MapPin className="h-3 w-3 text-zinc-400" />
                {wilayahLabel}
              </Badge>
              <span className="inline-flex items-center gap-1.5 font-mono text-xs tabular-nums text-zinc-500">
                <Calendar className="h-3.5 w-3.5 text-zinc-400" />
                {todayLabel}
              </span>
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-zinc-950">
              Halo, {firstName}
            </h1>
          </div>

          <Button asChild className="shrink-0">
            <Link href={primaryAction.href}>
              {primaryAction.label}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </FadeIn>

      {/* KPI Metric Row (4 kartu) */}
      <Stagger className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => {
          const KpiIcon = KPI_ICONS[kpi.icon];
          const toneClass =
            kpi.tone === "success"
              ? "bg-emerald-50 text-emerald-700"
              : kpi.tone === "warning"
                ? "bg-amber-50 text-amber-700"
                : kpi.tone === "danger"
                  ? "bg-red-50 text-red-700"
                  : "bg-blue-50 text-primary";

          return (
            <StaggerItem key={kpi.id}>
              <HoverCard className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-medium text-zinc-500">
                    {kpi.label}
                  </p>
                  <span
                    className={cn(
                      "grid h-8 w-8 shrink-0 place-items-center rounded-lg",
                      toneClass,
                    )}
                  >
                    <KpiIcon className="h-4 w-4" />
                  </span>
                </div>
                <div className="mt-3 text-2xl font-semibold tracking-tight text-zinc-950">
                  <NumberTicker value={kpi.value} format={kpi.format} />
                </div>
                <p className="mt-1.5 text-xs text-zinc-500">{kpi.helper}</p>
              </HoverCard>
            </StaggerItem>
          );
        })}
      </Stagger>

      {/* Layout 2 Kolom (2/3 + 1/3) */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Kolom Kiri (2/3): Antrean Prioritas */}
        <FadeIn delay={0.08} className="lg:col-span-2">
          <Card>
            <CardHeader className="flex flex-col gap-3 border-b border-zinc-200 pb-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle>Antrean prioritas</CardTitle>
                <p className="mt-1 text-xs text-zinc-500">
                  Item yang memerlukan tindak lanjut atau perhatian segera.
                </p>
              </div>

              <div
                role="tablist"
                aria-label="Filter antrean prioritas"
                className="inline-flex rounded-xl border border-zinc-200 bg-zinc-100/80 p-1"
              >
                {tabs.map((tab) => {
                  const selected = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => setActiveTab(tab.id)}
                      className={cn(
                        "relative inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors",
                        selected
                          ? "text-zinc-950"
                          : "text-zinc-500 hover:text-zinc-800",
                      )}
                    >
                      {selected && (
                        <AnimatedTabPill layoutId="active-tab-pill" />
                      )}
                      <span className="relative z-10">{tab.label}</span>
                      <span className="relative z-10 font-mono text-[11px] tabular-nums text-zinc-400">
                        {counts[tab.id]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </CardHeader>

            <CardContent className="p-0">
              {filteredQueue.length === 0 ? (
                <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
                  <div className="grid h-11 w-11 place-items-center rounded-full bg-emerald-50 text-emerald-600">
                    <CheckCircle2 className="h-5 w-5" />
                  </div>
                  <p className="mt-3 text-sm font-medium text-zinc-900">
                    Tidak ada antrean tertunda
                  </p>
                  <p className="mt-1 max-w-xs text-xs text-zinc-500">
                    Semua tugas pada kategori ini sudah ditangani dengan baik.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-zinc-200">
                  {filteredQueue.slice(0, 8).map((item) => {
                    const ItemIcon = QUEUE_ICONS[item.category];
                    return (
                      <li
                        key={item.id}
                        className="flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-zinc-50/70 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="flex min-w-0 items-start gap-3">
                          <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-zinc-200 bg-zinc-50 text-zinc-600">
                            <ItemIcon className="h-4 w-4" />
                          </span>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="truncate text-sm font-medium text-zinc-950">
                                {item.title}
                              </p>
                              <Badge variant={item.statusTone}>
                                {item.statusLabel}
                              </Badge>
                            </div>
                            <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-zinc-500">
                              <span className="truncate">{item.subtitle}</span>
                              {item.code && (
                                <span className="font-mono tabular-nums text-zinc-400">
                                  {item.code}
                                </span>
                              )}
                              <span className="font-mono tabular-nums text-zinc-400">
                                {item.dateLabel}
                              </span>
                            </div>
                          </div>
                        </div>

                        <Button
                          asChild
                          variant="outline"
                          size="sm"
                          className="shrink-0 self-start sm:self-center"
                        >
                          <Link href={item.href}>
                            {item.actionLabel}
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        </Button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
          </Card>
        </FadeIn>

        {/* Kolom Kanan (1/3): Agenda Lingkungan & Pintasan Modul */}
        <div className="space-y-5">
          <FadeIn delay={0.12}>
            <Card>
              <CardHeader className="border-b border-zinc-200 pb-3.5">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="text-sm">
                    Informasi &amp; agenda
                  </CardTitle>
                  <Link
                    href={shortcuts.find((s) => s.icon === "images")?.href ?? "#"}
                    className="text-xs font-medium text-primary hover:underline"
                  >
                    Lihat semua
                  </Link>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                {agenda.length === 0 ? (
                  <p className="px-5 py-6 text-center text-xs text-zinc-500">
                    Belum ada pengumuman atau agenda terbaru.
                  </p>
                ) : (
                  <ul className="divide-y divide-zinc-200">
                    {agenda.map((item) => (
                      <li key={item.id}>
                        <Link
                          href={item.href}
                          className="block px-5 py-3.5 transition-colors hover:bg-zinc-50"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <Badge
                              variant={item.isImportant ? "warning" : "secondary"}
                              className="text-[11px]"
                            >
                              {item.category}
                            </Badge>
                            <span className="font-mono text-[11px] tabular-nums text-zinc-400">
                              {item.dateLabel}
                            </span>
                          </div>
                          <p className="mt-1.5 line-clamp-2 text-sm font-medium text-zinc-900">
                            {item.title}
                          </p>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </FadeIn>

          <FadeIn delay={0.16}>
            <Card>
              <CardHeader className="border-b border-zinc-200 pb-3.5">
                <CardTitle className="text-sm">Pintasan modul</CardTitle>
              </CardHeader>
              <CardContent className="p-2">
                <ul className="divide-y divide-zinc-100">
                  {shortcuts.map((mod) => (
                    <li key={mod.href}>
                      <Link
                        href={mod.href}
                        className="group flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors hover:bg-zinc-50"
                      >
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-zinc-200 bg-white text-zinc-600 transition-colors group-hover:border-blue-200 group-hover:text-primary">
                          <Icon name={mod.icon} className="h-4 w-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-zinc-900">
                            {mod.title}
                          </p>
                          <p className="truncate text-xs text-zinc-500">
                            {mod.description}
                          </p>
                        </div>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-zinc-400 transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </FadeIn>
        </div>
      </div>
    </div>
  );
}
