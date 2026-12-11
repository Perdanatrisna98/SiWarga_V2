# Audit Tampilan SIWARGA — Kondisi Saat Ini

Dokumen ini merangkum tampilan aplikasi **SIWARGA** apa adanya, sebelum redesign.
Sumber: `src/app`, `src/components`, `src/lib/roles.ts`, `src/app/globals.css`, dan
`tailwind.config.js`. Tanggal audit: 1 Desember 2026.

Gunakan dokumen ini sebagai konteks "before" saat memberikan brief redesign ke
Claude, Codex, atau desainer lain.

---

## 1. Ringkasan

SIWARGA adalah aplikasi administrasi warga dengan empat peran: **Admin**, **RT**,
**RW**, dan **Warga**. Tampilannya mengikuti pola dashboard SaaS modern:
sidebar gelap di desktop, bottom navigation di mobile, latar `slate-50`, kartu
putih `rounded-2xl` dengan `shadow-sm`, dan warna aksi utama biru (`blue-600`).

Dashboard tiap peran dibedakan lewat **hero gradient** (indigo untuk Admin, sky
untuk RT, emerald untuk RW, amber–rose untuk Warga) berisi sapaan, tanggal, dan
deskripsi peran. Di bawahnya ada grid kartu modul, panel informasi akun, dan
empty state "Aktivitas terbaru".

Halaman fitur memakai pola yang konsisten: judul halaman + eyebrow biru, tombol
aksi utama, kartu statistik, filter bar, lalu tabel atau grid kartu. Beberapa
halaman operasional yang padat (keuangan, iuran, data warga, pengguna) memakai
tabel dengan lebar minimum 720–980px sehingga harus di-scroll horizontal di HP.

---

## 2. Stack dan fondasi visual

| Aspek | Nilai saat ini |
| --- | --- |
| Framework | Next.js 16 App Router, React 19, TypeScript |
| Styling | Tailwind CSS v3 + PostCSS (bukan v4 karena path mengandung `#`) |
| Animasi | framer-motion 14 |
| Font | Geist Sans (UI) dan Geist Mono (angka/nomor) via `next/font/google` |
| Latar halaman | `#f8fafc` (`slate-50`) |
| Teks utama | `#0f172a` (`slate-900`) |
| Aksi utama | `#2563eb` (`blue-600`), hover `#1d4ed8` (`blue-700`) |
| Aksi sekunder | `#0f172a` (`slate-900`) untuk tombol filter, `white` + border untuk tombol netral |
| Sidebar desktop | `#020617` (`slate-950`), lebar 256px (`w-64`) |
| Header | sticky, tinggi 64px (`h-16`), putih 85% + `backdrop-blur` |
| Border | `#e2e8f0` (`slate-200`) |
| Sukses / lunas | `emerald` (`#059669`, latar `emerald-50`) |
| Bahaya / pengeluaran | `rose` (`#e11d48`, latar `rose-50`) |
| Peringatan / belum bayar | `amber` (`#f59e0b`, latar `amber-50`) |
| Menunggu verifikasi | `sky` (`#0284c7`, latar `sky-50`) |
| Tamu wajib lapor | `violet` (`#7c3aed`) |
| Admin | `indigo` (`#4f46e5`) |
| Radius | 8px (`rounded-lg`), 12px (`rounded-xl`), 16px (`rounded-2xl`), 24px (`rounded-3xl`) |
| Shadow | `shadow-sm` untuk kartu, `shadow-lg` berwarna untuk CTA, `shadow-xl` untuk modal |
| Motion | fade-up 0.4–0.45s, easing `cubic-bezier(0.22, 1, 0.36, 1)`, stagger 0.08s |
| Print | `aside`, `header`, `nav` disembunyikan; `main` tanpa padding; kuitansi siap cetak |

### Gradient hero per peran

| Peran | Gradient |
| --- | --- |
| Admin | `indigo-500 → indigo-600 → violet-700` |
| RT | `sky-500 → sky-600 → blue-700` |
| RW | `emerald-500 → emerald-600 → teal-700` |
| Warga | `amber-500 → orange-500 → rose-600` |

Hero dihiasi blob putih blur yang bergerak pelan dan pola grid putih 32px
dengan opasitas 7%.

---

## 3. Anatomi layout

### Desktop (≥1024px)

```
┌──────────────────┬──────────────────────────────────────────────────┐
│  LOGO SIWARGA    │  header: "Dashboard / <role>"       [chip] [avatar] │
│                  ├──────────────────────────────────────────────────┤
│  Menu utama      │                                                  │
│  ▸ Dashboard     │  Judul halaman + deskripsi         [CTA utama]    │
│                  │                                                  │
│  DATA WARGA      │  ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐     │
│  ▸ Data RT       │  │ stat   │ │ stat   │ │ stat   │ │ stat   │     │
│  ▸ Data RW       │  └────────┘ └────────┘ └────────┘ └────────┘     │
│  ▸ Warga         │                                                  │
│                  │  ┌────────────────────────────────────────────┐  │
│  KEUANGAN        │  │ filter bar                                 │  │
│  ▸ ...           │  ├────────────────────────────────────────────┤  │
│                  │  │ tabel / grid kartu                         │  │
│  ┌────────────┐  │  │                                            │  │
│  │ user card  │  │  └────────────────────────────────────────────┘  │
│  │ [Keluar]   │  │                                                  │
│  └────────────┘  │                                                  │
└──────────────────┴──────────────────────────────────────────────────┘
```

- Sidebar `fixed inset-y-0 left-0 w-64`, `z-30`, `bg-slate-950`, `px-4 py-6`.
- Logo memakai `LogoLight` (kotak putih + wordmark putih).
- Menu memakai `NavLink` dengan state aktif `bg-white/10 text-white ring-1 ring-white/10`.
- Kartu akun di bawah sidebar berisi avatar inisial, nama, email, wilayah, dan
  tombol **Keluar**.
- Header sticky `top-0 z-20`, `bg-white/85 backdrop-blur`, berisi label peran,
  chip peran, avatar, dan nama/email (nama hanya tampil di `xl`).
- Main `mx-auto w-full max-w-7xl px-4 pb-28 pt-6 sm:px-6 lg:px-8 lg:py-8`.

### Mobile (<1024px)

```
┌──────────────────────────────────┐
│ Logo        [chip peran] [avatar]│  header sticky
├──────────────────────────────────┤
│ Judul halaman                    │
│ [CTA utama]                      │
│ ┌────────────┐ ┌────────────┐    │
│ │ stat       │ │ stat       │    │
│ └────────────┘ └────────────┘    │
│ ┌──────────────────────────────┐ │
│ │ tabel (scroll horizontal)    │ │
│ └──────────────────────────────┘ │
│                                  │
├──────────────────────────────────┤
│ 🏠     🧾     📄     🚨     ⎋    │  bottom nav (fixed)
└──────────────────────────────────┘
```

- Bottom nav `fixed inset-x-0 bottom-0 z-30`, putih 95% + blur, border atas,
  shadow lembut.
- Item memakai ikon 20px + label 9px; state aktif `bg-blue-50 text-blue-600`.
- Padding bawah memakai `env(safe-area-inset-bottom)`.
- Jumlah item mengikuti modul per peran, sehingga bisa sangat banyak (Warga
  memiliki 6 modul + Dashboard + Keluar = 8 item).

---

## 4. Inventaris layar

| Layar | Route utama | Peran | Isi utama |
| --- | --- | --- | --- |
| Login | `/login` | Publik | Split screen: foto banner + overlay gelap + tagline di kiri; logo, "Selamat Datang", email, password, CTA biru, link daftar di kanan. |
| Register | `/register` | Publik | Sama seperti login, dengan field tambahan dan CTA daftar. |
| Dashboard per peran | `/dashboard/[role]` | Semua | Hero gradient + blob + grid, chip peran, sapaan, tanggal; grid kartu modul dengan ikon dan pill "Buka"; panel informasi akun; catatan keamanan; empty state aktivitas. |
| Keuangan (Buku Kas) | `/dashboard/[role]/keuangan` | Admin, RT, RW | Eyebrow biru, judul, deskripsi, chip wilayah, CTA "Catat Kas"; tab "Kas" / "Iuran & Verifikasi"; 4 kartu statistik (saldo, pemasukan, pengeluaran, jumlah transaksi); filter (cari, jenis, kategori, tanggal dari–sampai); tabel buku kas; pagination. |
| Form kas | `/keuangan/baru`, `/keuangan/[id]/edit` | Admin, RT, RW | Form transaksi: jenis, nominal, kategori, tanggal, keterangan, wilayah. |
| Kuitansi kas | `/keuangan/[id]/kuitansi` | Admin, RT, RW | Kuitansi siap cetak, tombol print. |
| Iuran pengurus | `/dashboard/[role]/iuran` | Admin, RT, RW | Statistik, tab, filter (cari warga/NIK, status, jenis, periode), tabel tagihan (warga, iuran, nominal, jatuh tempo, status, aksi), verifikasi/batalkan, pagination. |
| Jenis iuran | `/iuran/jenis` | Admin, RT, RW | Daftar jenis iuran, form tambah/edit (bulanan/sekali, nominal, cakupan wilayah). |
| Generate tagihan | `/iuran/generate` | Admin, RT, RW | Form pembuatan tagihan massal untuk periode tertentu. |
| Verifikasi iuran | `/iuran/[id]/verifikasi` | Admin, RT, RW | Detail tagihan + bukti bayar + aksi verifikasi/tolak. |
| Kuitansi iuran | `/iuran/[id]/kuitansi` | Admin, RT, RW | Kuitansi dengan header gelap, nomor, QR, area tanda tangan, print. |
| Iuran warga | `/dashboard/warga/iuran` | Warga | 5 kartu statistik (total tagihan, dibayar, menunggu, belum, tunggakan); filter status; tabel tagihan; aksi Bayar/Kuitansi/Batalkan; pagination. |
| Pembayaran Midtrans | `/dashboard/warga/iuran/[id]/bayar` | Warga | Pilihan QRIS / Virtual Account, instruksi pembayaran, status. |
| Layanan surat | `/dashboard/[role]/layanan` | Semua | Header dengan ikon, label wilayah, badge petugas; form "Ajukan surat baru" untuk warga; kartu pengajuan (status, judul, deskripsi, metadata, catatan petugas, link surat bertanda tangan/QR); form keputusan petugas (nomor surat, catatan, tolak/setujui). |
| Verifikasi surat | `/dashboard/[role]/verifikasi-surat` | Admin, RT, RW | Header, urutan verifikasi RT → RW → Admin, jumlah antrean, kartu verifikasi dengan data pemohon dan aksi setujui/tolak. |
| Data warga | `/dashboard/[role]/warga` | Admin, RT, RW | Statistik, pencarian, filter RT/RW/status, tabel data warga (nama, NIK, wilayah, status, aksi), tambah/edit/hapus. |
| Form warga | `/warga/baru`, `/warga/[id]/edit` | Admin, RT, RW | Form panjang: identitas, domisili, kontak, status kependudukan. |
| Profil warga | `/dashboard/[role]/profil` | Warga | Badge "Data terkunci"/"Sekali isi"; kartu info; dua panel detail (Identitas, Domisili & Kontak); kartu permintaan perubahan. |
| Informasi & galeri | `/dashboard/[role]/informasi` | Semua | Header + CTA "Buat Pengumuman"/"Tambah Foto"; form pembuatan; tab Pengumuman/Kegiatan/Galeri/Persetujuan; filter kategori + pencarian; kartu artikel dengan cover, chip kategori/status, penulis, aksi; pagination; modal edit; lightbox foto. |
| CCTV | `/dashboard/[role]/cctv` | Semua | Header + CTA "Tambah Kamera"; form kamera; grid kartu 16:9 (MJPEG/HLS/embed), status aktif, lokasi, deskripsi, jenis stream, wilayah, toggle/edit/hapus; lightbox fullscreen; modal edit. |
| Laporan | `/dashboard/[role]/laporan` | Semua | Header; form "Buat laporan" dan "Tamu wajib lapor"; grid kartu laporan dengan status, jenis, wilayah, catatan tindak lanjut, riwayat eskalasi, form follow-up/eskalasi. |
| Pengguna | `/dashboard/[role]/pengguna` | Admin | Tabel akun pengurus, pencarian/filter, tambah/edit/hapus, penautan NIK warga, pengaturan role dan wilayah. |
| Data RT / RW | `/dashboard/admin/rt`, `/dashboard/admin/rw` | Admin | Daftar wilayah dan pengurus. |
| Verifikasi surat publik | `/verifikasi-surat/[token]` | Publik | Halaman verifikasi dokumen via token/QR. |

Catatan: tombol **Manajemen Pengguna** tidak terlihat di sidebar admin pada
`src/app/dashboard/layout.tsx`; halaman hanya bisa dicapai lewat URL langsung.
Ini perlu diperbaiki di redesign.

---

## 5. Komponen dan pola yang berulang

- **Page header**: eyebrow biru 10px uppercase + `h1` 24px bold + deskripsi
  `text-sm slate-500`, kadang dengan chip wilayah dan CTA di kanan.
- **Stat card**: kotak putih, ikon 36px dalam kotak berwarna, angka bold di
  kanan, label 11px di bawah.
- **Filter bar**: satu baris input/select/date + tombol "Filter" (slate-900) dan
  "Reset" (outline).
- **Tabel**: header `bg-slate-50/80` 10px uppercase, baris `divide-y`, hover
  `bg-slate-50/70`, aksi ikon 32px di kanan, pagination "Sebelumnya/Berikutnya".
- **Badge status**: pill `rounded-full` + `ring-1`, teks 9–10px uppercase.
- **Form field**: label 12–13px semibold, input `rounded-lg`/`rounded-xl` border
  slate-200, fokus `border-blue-500` + `ring-4 ring-blue-500/10`.
- **Notice**: banner `rounded-xl` dengan border + ikon, varian sukses/error/info.
- **Empty state**: kotak dashed atau ikon dalam lingkaran, judul, deskripsi, CTA.
- **Modal**: overlay `bg-slate-950/60 backdrop-blur-sm`, panel putih
  `rounded-2xl shadow-2xl`, close button.
- **Motion**: `FadeIn`, `Stagger`, `StaggerItem`, `PressableButton`, `PulseDot`,
  `FloatingBlob`, `Spinner`, `PageTransition`.

---

## 6. Yang sudah baik dan harus dipertahankan

1. **Konsistensi dasar** — spacing, radius, border, badge, dan form field seragam.
2. **Navigasi sadar peran** — menu dibangun dari `ROLE_META`, sehingga tiap peran
   hanya melihat modul yang relevan.
3. **Aksesibilitas dasar** — banyak `aria-label`, `aria-disabled`, `focus-visible`,
   `useReducedMotion`, dan tabel semantik.
4. **Print styles** — kuitansi sudah ramah cetak; navigasi disembunyikan.
5. **Copy berbahasa Indonesia yang jelas** — empty state menjelaskan langkah
   berikutnya, bukan sekadar "No data".
6. **Animasi tidak berlebihan** — durasi pendek, easing konsisten, menghormati
   preferensi reduced motion.
7. **Pemisahan data dan tampilan** — cocok untuk redesign tanpa mengubah logika.

---

## 7. Masalah dan peluang redesign

### Identitas dan hirarki

1. **Terasa generik.** Kombinasi `slate-50` + kartu putih + `blue-600` + gradient
   hero adalah default dashboard SaaS. Belum ada rasa "lingkungan warga Indonesia".
2. **Hero memakan layar.** Di HP, hero sapaan + blob + grid menghabiskan
   ~250–300px sebelum pengguna melihat tagihan, antrean, atau aksi penting.
3. **Card soup.** Ringkasan, filter, tabel, form, dan empty state semuanya dibungkus
   kartu putih dengan radius dan shadow yang sama. Semua terlihat sama penting.
4. **Warna aksi tidak konsisten.** Tombol utama bisa biru, slate-900, amber,
   violet, atau emerald tergantung halaman, sehingga pengguna tidak punya satu
   "warna kerja" yang bisa diandalkan.

### Keterbacaan dan mobile

5. **Tabel tidak mobile-friendly.** `min-w-[720px]` sampai `min-w-[980px]` memaksa
   scroll horizontal; kolom aksi berada paling kanan, jauh dari jempol.
6. **Teks terlalu kecil.** Banyak label 9–11px dan metadata `slate-400/500` di atas
   putih; sulit dibaca di HP di luar ruangan.
7. **Bottom nav terlalu padat.** Warga bisa mendapat 8 item dengan label 9px;
   target sentuh dan keterbacaan menurun.

### Status dan kepercayaan

8. **Status bergantung pada warna.** Pill status membedakan lunas/menunggu/belum
   terutama lewat warna; pengguna dengan buta warna bisa kesulitan.
9. **Aksi berisiko kurang tegas.** Verifikasi, tolak, hapus, dan batalkan memakai
   pola tombol yang mirip aksi biasa; perlu hierarki dan konfirmasi yang lebih jelas.

### Form dan alur

10. **Form panjang tanpa pengelompokan.** Data warga dan pengajuan surat berupa
    grid field panjang; belum ada section, progress, atau ringkasan sebelum kirim.
11. **Error dan notice mudah terlewat.** Banner berada di atas konten, jauh dari
    field yang bermasalah.
12. **Empty state generik.** Kotak dashed + ikon belum selalu mengarahkan ke aksi
    yang paling berguna.

### Navigasi dan penemuan fitur

13. **Manajemen Pengguna tidak muncul di sidebar admin** (lihat catatan di atas).
14. **Beberapa route duplikat/alias** (`/dashboard/rt/warga`, `/dashboard/rw/warga`,
    `/dashboard/warga/iuran/[id]/kuitansi`) membingungkan saat mendesain navigasi.
15. **Tidak ada indikator beban kerja** di navigasi (mis. jumlah surat menunggu
    verifikasi atau tagihan menunggak).

---

## 8. Arah perbaikan yang disarankan

- Ganti hero dekoratif dengan **ringkasan kerja hari ini**: antrean verifikasi,
  tagihan jatuh tempo, surat baru, saldo kas.
- Tetapkan **satu warna aksi utama** dan satu warna perhatian; merah hanya untuk
  risiko.
- Ubah tabel menjadi **ledger** yang punya hierarki jelas, dan menjadi **baris
  berlabel** di mobile (bukan scroll horizontal).
- Naikkan ukuran teks minimum dan kontras; hilangkan label 9px.
- Kelompokkan form ke dalam section dengan ringkasan sebelum submit.
- Buat status selalu **teks + ikon/bentuk**, bukan warna saja.
- Sederhanakan bottom nav menjadi maksimal 5 item + "Lainnya".
- Beri identitas visual yang berakar pada konteks warga: buku kas, papan
  pengumuman, stempel surat, dan tab index — bukan gradient SaaS.

---

## 9. Batasan yang tidak boleh berubah saat redesign

- Empat peran dan hak aksesnya.
- Semua fitur dan route yang sudah ada (boleh ditata ulang, jangan dihilangkan).
- Bahasa Indonesia dan istilah yang sudah dipakai pengguna (mis. "Pengajuan Surat",
  "Buku Kas", "Tunggakan").
- Alur persetujuan surat **RT → RW → Admin**.
- Pembayaran iuran via Midtrans (QRIS/VA) dan pembayaran tunai manual.
- Kuitansi yang bisa dicetak.
- Navigasi desktop sidebar + mobile bottom nav (boleh diubah bentuknya, tetapi
  pola aksesnya tetap).
- Semua validasi dan server action tetap berjalan saat nanti diimplementasikan.
