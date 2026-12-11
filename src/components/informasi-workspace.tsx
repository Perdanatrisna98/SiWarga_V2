"use client";

import { useMemo, useState } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  Megaphone,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import {
  approveInformationAction,
  createInformationAction,
  deleteInformationAction,
  rejectInformationAction,
  setInformationPublishedAction,
  updateInformationAction,
} from "@/lib/actions/informasi";
import type { InformasiCategory, InformasiRecord } from "@/lib/informasi";
import {
  AnimatedCollapse,
  AnimatedTabPill,
  FadeIn,
} from "@/components/motion";
import { QueryToast } from "@/components/query-toast";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type Props = {
  items: InformasiRecord[];
  manager: boolean;
  isAdmin: boolean;
  role: "admin" | "rt" | "rw" | "warga";
  rw: string | null;
  rt: string | null;
  scopeLabel: string;
  notice?: string;
};

type Tab = "pengumuman" | "galeri" | "persetujuan";
type Filter = "semua" | "pengumuman" | "kegiatan" | "penting";

const CATEGORY_LABEL: Record<InformasiCategory, string> = {
  pengumuman: "Pengumuman",
  kegiatan: "Kegiatan",
  galeri: "Galeri Foto",
};

const NOTICES: Record<
  string,
  { text: string; tone: "success" | "error" | "warning" | "info" }
> = {
  created: { text: "Informasi berhasil dibuat.", tone: "success" },
  "approval-required": {
    text: "Pengumuman penting tersimpan sebagai draft dan menunggu persetujuan pengurus.",
    tone: "info",
  },
  approved: {
    text: "Pengumuman penting disetujui dan sudah diterbitkan.",
    tone: "success",
  },
  rejected: {
    text: "Pengumuman ditolak. Catatan penolakan sudah dikirim kepada pembuat.",
    tone: "warning",
  },
  "review-note-required": {
    text: "Tuliskan alasan penolakan minimal 3 karakter.",
    tone: "warning",
  },
  updated: { text: "Perubahan berhasil disimpan.", tone: "success" },
  deleted: { text: "Informasi berhasil dihapus.", tone: "success" },
  invalid: { text: "Periksa kembali isian formulir.", tone: "warning" },
  "event-date-required": {
    text: "Jadwal kegiatan harus memiliki tanggal dan waktu.",
    tone: "warning",
  },
  "photo-required": {
    text: "Arsip foto harus menyertakan foto.",
    tone: "warning",
  },
  "image-error": {
    text: "Foto harus JPG, PNG, atau WEBP dengan ukuran maksimal 5 MB.",
    tone: "warning",
  },
  "missing-region": {
    text: "Wilayah akun pengurus belum dikonfigurasi.",
    tone: "warning",
  },
  "save-error": {
    text: "Informasi gagal disimpan. Silakan coba lagi.",
    tone: "error",
  },
  "not-found": {
    text: "Informasi tidak ditemukan atau di luar wilayah Anda.",
    tone: "error",
  },
};

function formatDate(value: string | null) {
  if (!value) return null;
  const [date, time] = value.split(" ");
  const [year, month, day] = date.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  const dateText = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(parsed);
  return `${dateText}${time ? ` · ${time} WIB` : ""}`;
}

function initials(name: string | null) {
  const parts = (name ?? "Pengurus").trim().split(/\s+/).filter(Boolean);
  return parts
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

function ContentCard({
  item,
  manager,
  canManage,
  onPreview,
  onEdit,
}: {
  item: InformasiRecord;
  manager: boolean;
  canManage: boolean;
  onPreview: (item: InformasiRecord) => void;
  onEdit: (item: InformasiRecord) => void;
}) {
  const requiresApproval = item.category === "pengumuman" && item.is_important;
  const statusBadge =
    item.approval_status === "pending" ? (
      <Badge variant="warning">Menunggu persetujuan</Badge>
    ) : item.approval_status === "rejected" ? (
      <Badge variant="destructive">Ditolak</Badge>
    ) : item.is_published ? (
      <Badge variant="success">Terbit</Badge>
    ) : (
      <Badge variant="secondary">Draft</Badge>
    );

  return (
    <Card className="overflow-hidden transition-colors hover:border-blue-200">
      {item.image_path && (
        <div className="relative overflow-hidden border-b border-zinc-200 bg-zinc-100/70">
          <button
            type="button"
            onClick={() => onPreview(item)}
            aria-label={`Lihat foto ${item.title} ukuran penuh`}
            className="block w-full cursor-zoom-in focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={item.image_path}
              alt={item.title}
              loading="lazy"
              className="mx-auto block max-h-[28rem] w-full object-contain"
            />
          </button>
          <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
            {item.is_important && (
              <Badge variant="destructive">Penting / Darurat</Badge>
            )}
            {manager && statusBadge}
          </div>
        </div>
      )}

      <CardContent className="p-5 sm:p-6">
        {!item.image_path && (
          <div className="mb-3 flex flex-wrap gap-1.5">
            {item.is_important && (
              <Badge variant="destructive">Penting / Darurat</Badge>
            )}
            {manager && statusBadge}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="default">{CATEGORY_LABEL[item.category]}</Badge>
          {item.event_at && (
            <span className="font-mono text-xs tabular-nums text-zinc-500">
              {formatDate(item.event_at)}
            </span>
          )}
        </div>

        {!item.event_at && (
          <p className="mt-2.5 font-mono text-xs tabular-nums text-zinc-500">
            {formatDate(item.created_at)}
          </p>
        )}

        <h2 className="mt-2 text-lg font-semibold tracking-tight text-zinc-950">
          {item.title}
        </h2>
        <p className="mt-2.5 whitespace-pre-wrap break-words text-sm leading-relaxed text-zinc-600">
          {item.body}
        </p>

        {manager &&
          item.approval_status === "rejected" &&
          item.review_note && (
            <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-800">
              <span className="font-semibold">Catatan penolakan:</span>{" "}
              {item.review_note}
            </div>
          )}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <Avatar className="h-8 w-8">
              <AvatarFallback>{initials(item.creator_name)}</AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-zinc-900">
                {item.creator_name ?? "Pengurus SIWARGA"}
              </p>
              <p className="text-[11px] text-zinc-500">Pengunggah</p>
            </div>
          </div>

          {canManage && (
            <div className="flex shrink-0 items-center gap-1">
              {(!requiresApproval || item.approval_status === "approved") && (
                <form action={setInformationPublishedAction}>
                  <input type="hidden" name="id" value={item.id} />
                  <input
                    type="hidden"
                    name="published"
                    value={item.is_published ? "0" : "1"}
                  />
                  <Button
                    type="submit"
                    variant="ghost"
                    size="sm"
                    className="h-8 px-2.5 text-xs text-zinc-600"
                  >
                    {item.is_published ? "Jadikan draft" : "Terbitkan"}
                  </Button>
                </form>
              )}

              {item.can_approve && (
                <>
                  <form action={approveInformationAction}>
                    <input type="hidden" name="id" value={item.id} />
                    <Button
                      type="submit"
                      size="sm"
                      className="h-8 bg-emerald-600 px-3 text-xs hover:bg-emerald-700"
                    >
                      Setujui &amp; terbitkan
                    </Button>
                  </form>
                  <details className="relative">
                    <summary className="cursor-pointer list-none rounded-lg px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50">
                      Tolak
                    </summary>
                    <form
                      action={rejectInformationAction}
                      className="absolute right-0 z-20 mt-2 w-72 space-y-2 rounded-xl border border-zinc-200 bg-white p-3 shadow-xl"
                    >
                      <input type="hidden" name="id" value={item.id} />
                      <Label className="text-xs">Alasan penolakan</Label>
                      <textarea
                        name="review_note"
                        required
                        minLength={3}
                        maxLength={500}
                        rows={3}
                        className="w-full rounded-lg border border-zinc-200 p-2 text-xs"
                        placeholder="Jelaskan perbaikan yang diperlukan"
                      />
                      <Button
                        type="submit"
                        variant="destructive"
                        size="sm"
                        className="w-full"
                      >
                        Kirim penolakan
                      </Button>
                    </form>
                  </details>
                </>
              )}

              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => onEdit(item)}
                title="Edit informasi"
              >
                <Pencil className="h-4 w-4 text-zinc-500" />
              </Button>

              <form action={deleteInformationAction}>
                <input type="hidden" name="id" value={item.id} />
                <Button
                  type="submit"
                  variant="ghost"
                  size="icon-sm"
                  title="Hapus informasi"
                  className="text-zinc-500 hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </form>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export function InformasiWorkspace({
  items,
  manager,
  isAdmin,
  role,
  rw,
  rt,
  scopeLabel,
  notice,
}: Props) {
  const [tab, setTab] = useState<Tab>("pengumuman");
  const [filter, setFilter] = useState<Filter>("semua");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(
    Boolean(
      notice &&
        ![
          "created",
          "updated",
          "deleted",
          "approval-required",
          "approved",
          "rejected",
        ].includes(notice),
    ),
  );
  const [previewItem, setPreviewItem] = useState<InformasiRecord | null>(null);
  const [editingItem, setEditingItem] = useState<InformasiRecord | null>(null);

  const pageSize = 6;
  const pendingApprovalCount = items.filter((item) => item.can_approve).length;

  const filteredItems = useMemo(
    () =>
      items.filter((item) => {
        const inTab =
          tab === "persetujuan"
            ? item.can_approve
            : tab === "galeri"
              ? item.category === "galeri"
              : item.category !== "galeri";
        const inFilter =
          tab === "persetujuan" ||
          filter === "semua" ||
          (filter === "penting"
            ? item.is_important
            : item.category === filter);
        const query = search.trim().toLocaleLowerCase("id-ID");
        const inSearch =
          !query ||
          `${item.title} ${item.body}`.toLocaleLowerCase("id-ID").includes(query);
        return inTab && inFilter && inSearch;
      }),
    [items, tab, filter, search],
  );

  const pageCount = Math.max(1, Math.ceil(filteredItems.length / pageSize));
  const pageItems = filteredItems.slice((page - 1) * pageSize, page * pageSize);

  const masonryColumns = useMemo(() => {
    const columns: InformasiRecord[][] = [[], []];
    const heights = [0, 0];
    for (const item of pageItems) {
      const column = heights[0] <= heights[1] ? 0 : 1;
      const textHeight = Math.ceil(item.body.length / 82) * 23;
      const titleHeight = Math.ceil(item.title.length / 40) * 25;
      const imageHeight = item.image_path ? 350 : 0;
      columns[column].push(item);
      heights[column] += 270 + textHeight + titleHeight + imageHeight;
    }
    return columns;
  }, [pageItems]);

  const activeNotice = notice ? NOTICES[notice] : null;

  function changeTab(next: Tab) {
    setTab(next);
    setFilter("semua");
    setPage(1);
  }

  function changeFilter(next: Filter) {
    setFilter(next);
    setPage(1);
  }

  const tabs: { id: Tab; label: string; badge?: number }[] = [
    { id: "pengumuman", label: "Pengumuman" },
    ...(manager
      ? [
          {
            id: "persetujuan" as const,
            label: "Persetujuan",
            badge: pendingApprovalCount,
          },
        ]
      : []),
    { id: "galeri", label: "Galeri foto" },
  ];

  return (
    <div className="space-y-6">
      {activeNotice && (
        <QueryToast message={activeNotice.text} tone={activeNotice.tone} />
      )}

      <FadeIn>
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-zinc-200 pb-5">
          <div>
            <div className="flex items-center gap-2">
              <Badge variant="default">Informasi &amp; galeri</Badge>
              <Badge variant="outline" className="text-zinc-600">
                {scopeLabel}
              </Badge>
            </div>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-zinc-950">
              Informasi lingkungan
            </h1>
            <p className="mt-1 text-sm text-zinc-500">
              {manager
                ? "Kelola pengumuman, jadwal kegiatan, dan galeri foto warga."
                : "Pengumuman, jadwal kegiatan, dan galeri dari lingkungan Anda."}
            </p>
          </div>

          {manager && (
            <Button
              type="button"
              onClick={() => setShowForm((value) => !value)}
            >
              <Plus className="h-4 w-4" />
              {showForm
                ? "Tutup formulir"
                : tab === "galeri"
                  ? "Tambah foto"
                  : "Buat pengumuman"}
            </Button>
          )}
        </div>
      </FadeIn>

      <AnimatedCollapse open={showForm && manager}>
        <Card>
          <CardContent className="p-5 sm:p-6">
            <div className="mb-4">
              <h2 className="text-base font-semibold text-zinc-950">
                Buat informasi baru
              </h2>
              <p className="mt-0.5 text-xs text-zinc-500">
                Cakupan publikasi: {isAdmin ? "semua wilayah" : scopeLabel}.
              </p>
            </div>

            <form
              action={createInformationAction}
              encType="multipart/form-data"
              className="grid gap-4 sm:grid-cols-2"
            >
              <div className="space-y-1.5">
                <Label htmlFor="info-category">Jenis informasi</Label>
                <select
                  id="info-category"
                  name="category"
                  defaultValue={tab === "galeri" ? "galeri" : "pengumuman"}
                  required
                  className="h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-900 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                >
                  <option value="pengumuman">Pengumuman</option>
                  <option value="kegiatan">Jadwal kegiatan</option>
                  <option value="galeri">Galeri foto</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="info-title">Judul</Label>
                <Input
                  id="info-title"
                  name="title"
                  required
                  maxLength={160}
                  placeholder="Contoh: Rapat koordinasi warga"
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="info-body">Isi informasi</Label>
                <textarea
                  id="info-body"
                  name="body"
                  required
                  maxLength={5000}
                  rows={4}
                  className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  placeholder="Tulis detail pengumuman atau keterangan foto..."
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="info-event">
                  Tanggal kegiatan{" "}
                  <span className="font-normal text-zinc-400">
                    (untuk jadwal)
                  </span>
                </Label>
                <Input
                  id="info-event"
                  type="datetime-local"
                  name="event_at"
                  className="font-mono tabular-nums"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="info-image">
                  Foto{" "}
                  <span className="font-normal text-zinc-400">
                    (JPG, PNG, WEBP · maks. 5 MB)
                  </span>
                </Label>
                <input
                  id="info-image"
                  type="file"
                  name="image"
                  accept="image/jpeg,image/png,image/webp"
                  className="block h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs file:mr-3 file:rounded-md file:border-0 file:bg-blue-50 file:px-2.5 file:py-1 file:text-xs file:font-medium file:text-primary"
                />
              </div>

              <label className="flex items-center gap-2 text-xs font-medium text-zinc-700">
                <input
                  type="checkbox"
                  name="is_important"
                  className="h-4 w-4 rounded border-zinc-300 text-primary"
                />
                Tandai penting / darurat
              </label>

              <label className="flex items-center gap-2 text-xs font-medium text-zinc-700">
                <input
                  type="checkbox"
                  name="is_published"
                  defaultChecked
                  className="h-4 w-4 rounded border-zinc-300 text-primary"
                />
                Langsung tampil untuk warga
              </label>

              <p className="text-xs leading-relaxed text-amber-700 sm:col-span-2">
                Pengumuman yang ditandai penting/darurat menjadi draft sampai
                disetujui pengurus.
              </p>

              <div className="flex justify-end gap-2 sm:col-span-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowForm(false)}
                >
                  Batal
                </Button>
                <Button type="submit">Simpan</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </AnimatedCollapse>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="tablist"
          aria-label="Kategori informasi"
          className="inline-flex rounded-xl border border-zinc-200 bg-zinc-100/80 p-1"
        >
          {tabs.map((t) => {
            const selected = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => changeTab(t.id)}
                className={cn(
                  "relative inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors",
                  selected
                    ? "text-zinc-950"
                    : "text-zinc-500 hover:text-zinc-800",
                )}
              >
                {selected && <AnimatedTabPill layoutId="active-tab-pill" />}
                <span className="relative z-10">{t.label}</span>
                {t.badge !== undefined && t.badge > 0 && (
                  <Badge variant="destructive" className="relative z-10 px-1.5 py-0 text-[10px]">
                    {t.badge}
                  </Badge>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(tab === "persetujuan"
            ? (["semua"] as const)
            : tab === "galeri"
              ? (["semua", "penting"] as const)
              : (["semua", "pengumuman", "kegiatan", "penting"] as const)
          ).map((value) => {
            const label =
              value === "semua"
                ? "Semua"
                : value === "penting"
                  ? "Penting"
                  : CATEGORY_LABEL[value];
            return (
              <Button
                key={value}
                type="button"
                variant={filter === value ? "default" : "outline"}
                size="sm"
                onClick={() => changeFilter(value)}
              >
                {label}
              </Button>
            );
          })}

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <Input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Cari informasi..."
              className="pl-9"
            />
          </div>
        </div>
      </div>

      {pageItems.length ? (
        <div className="grid items-start gap-5 md:grid-cols-2">
          {masonryColumns
            .filter((column) => column.length > 0)
            .map((column, columnIndex) => (
              <div key={columnIndex} className="grid content-start gap-5">
                {column.map((item) => {
                  const canManage =
                    manager &&
                    (isAdmin ||
                      (item.rw === rw &&
                        item.rw !== null &&
                        (role === "rw" || item.rt === rt)));
                  return (
                    <ContentCard
                      key={item.id}
                      item={item}
                      manager={manager}
                      canManage={canManage}
                      onPreview={setPreviewItem}
                      onEdit={setEditingItem}
                    />
                  );
                })}
              </div>
            ))}
        </div>
      ) : (
        <Card className="border-dashed">
          <CardContent className="px-6 py-16 text-center">
            {tab === "galeri" ? (
              <ImageIcon className="mx-auto h-9 w-9 text-zinc-300" />
            ) : tab === "persetujuan" ? (
              <Check className="mx-auto h-9 w-9 text-zinc-300" />
            ) : (
              <Megaphone className="mx-auto h-9 w-9 text-zinc-300" />
            )}
            <h2 className="mt-3 text-sm font-semibold text-zinc-900">
              {tab === "persetujuan"
                ? "Tidak ada persetujuan yang menunggu"
                : "Belum ada informasi"}
            </h2>
            <p className="mt-1 text-xs text-zinc-500">
              {search
                ? "Coba kata kunci lain."
                : tab === "persetujuan"
                  ? "Pengumuman penting/darurat yang menunggu persetujuan akan muncul di sini."
                  : "Informasi yang sesuai akan muncul di sini."}
            </p>
          </CardContent>
        </Card>
      )}

      {pageCount > 1 && (
        <nav
          aria-label="Halaman informasi"
          className="flex items-center justify-center gap-2 pt-2"
        >
          <Button
            type="button"
            variant="outline"
            size="icon"
            disabled={page === 1}
            onClick={() => setPage((value) => value - 1)}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          {Array.from({ length: pageCount }, (_, index) => index + 1).map(
            (number) => (
              <Button
                key={number}
                type="button"
                variant={page === number ? "default" : "outline"}
                size="icon"
                onClick={() => setPage(number)}
                className="font-mono tabular-nums"
              >
                {number}
              </Button>
            ),
          )}
          <Button
            type="button"
            variant="outline"
            size="icon"
            disabled={page === pageCount}
            onClick={() => setPage((value) => value + 1)}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </nav>
      )}

      {/* Lightbox Galeri Dialog */}
      <Dialog
        open={Boolean(previewItem?.image_path)}
        onOpenChange={(open) => {
          if (!open) setPreviewItem(null);
        }}
      >
        <DialogContent className="max-w-4xl border-zinc-800 bg-zinc-950 p-4 text-white sm:p-6">
          <DialogHeader>
            <DialogTitle className="text-white">
              {previewItem?.title}
            </DialogTitle>
          </DialogHeader>
          {previewItem?.image_path && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={previewItem.image_path}
              alt={previewItem.title}
              className="mx-auto max-h-[78vh] w-full rounded-lg object-contain"
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Informasi Dialog */}
      <Dialog
        open={Boolean(editingItem)}
        onOpenChange={(open) => {
          if (!open) setEditingItem(null);
        }}
      >
        <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              Edit {editingItem ? CATEGORY_LABEL[editingItem.category] : ""}
            </DialogTitle>
          </DialogHeader>
          {editingItem && (
            <form
              action={updateInformationAction}
              encType="multipart/form-data"
              className="grid gap-4"
            >
              <input type="hidden" name="id" value={editingItem.id} />
              <div className="space-y-1.5">
                <Label htmlFor="edit-info-title">Judul</Label>
                <Input
                  id="edit-info-title"
                  name="title"
                  required
                  maxLength={160}
                  defaultValue={editingItem.title}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-info-body">Isi informasi</Label>
                <textarea
                  id="edit-info-body"
                  name="body"
                  required
                  maxLength={5000}
                  rows={5}
                  defaultValue={editingItem.body}
                  className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
              {editingItem.category === "kegiatan" && (
                <div className="space-y-1.5">
                  <Label htmlFor="edit-info-event">Tanggal kegiatan</Label>
                  <Input
                    id="edit-info-event"
                    type="datetime-local"
                    name="event_at"
                    required
                    defaultValue={editingItem.event_at?.replace(" ", "T")}
                    className="font-mono tabular-nums"
                  />
                </div>
              )}
              <label className="flex items-center gap-2 text-xs font-medium text-zinc-700">
                <input
                  type="checkbox"
                  name="is_important"
                  defaultChecked={editingItem.is_important}
                  className="h-4 w-4 rounded border-zinc-300 text-primary"
                />
                Tandai penting / darurat
              </label>
              {editingItem.category === "pengumuman" && (
                <p className="-mt-2 text-xs text-amber-700">
                  Perubahan pada pengumuman penting akan meminta persetujuan
                  ulang sebelum tampil untuk warga.
                </p>
              )}
              <div className="space-y-1.5">
                <Label htmlFor="edit-info-image">
                  Ganti foto{" "}
                  <span className="font-normal text-zinc-400">
                    (opsional, JPG/PNG/WEBP maks. 5 MB)
                  </span>
                </Label>
                <input
                  id="edit-info-image"
                  type="file"
                  name="image"
                  accept="image/jpeg,image/png,image/webp"
                  className="block h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditingItem(null)}
                >
                  Batal
                </Button>
                <Button type="submit">Simpan perubahan</Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
