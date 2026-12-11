# Prompt Redesign SIWARGA untuk Claude (HTML/CSS)

**Cara pakai:** salin seluruh teks mulai dari `# PROMPT` sampai akhir ke Claude.
Untuk Claude.ai, gunakan mode Artifact/Code. Untuk Claude Code, jalankan di folder
kosong bernama `siwarga-redesign/`. Setelah Claude selesai, gunakan bagian
**Lampiran: prompt handoff ke Codex** di paling bawah untuk memindahkan hasilnya
ke aplikasi Next.js.

---

# PROMPT

## Peran

Kamu adalah design lead sekaligus frontend engineer senior di studio yang dikenal
membuat antarmuka dengan karakter kuat, bukan template. Tugasmu merancang ulang
**SIWARGA** — aplikasi administrasi warga Indonesia — menjadi prototipe
**HTML + CSS statis** yang high-fidelity, responsif, dan siap dipindahkan ke
Next.js + Tailwind.

Jangan membuat aplikasi React. Jangan memakai framework CSS. Fokus pada HTML
semantik, CSS modern (custom properties, grid, flexbox, `clamp()`), dan vanilla
JavaScript minimal hanya untuk interaksi prototipe (tab, modal, dropdown, toggle,
filter demo). Hasil harus bisa dibuka langsung di browser tanpa build step.

Jangan menunggu jawaban atau klarifikasi. Ambil keputusan desain sendiri, catat
asumsinya di akhir, dan selesaikan prototipe.

## Konteks produk

SIWARGA (Sistem Informasi Administrasi Warga) dipakai di lingkungan RT/RW:

- **Warga** — mengajukan surat, membayar iuran (Midtrans/QRIS/VA atau tunai),
  melihat pengumuman, memantau CCTV, melapor, dan melaporkan tamu.
- **Pengurus RT/RW** — memverifikasi surat berurutan **RT → RW → Admin**,
  mengelola kas dan iuran, data warga, informasi/galeri, CCTV, dan laporan.
- **Admin** — melihat semua wilayah, mengelola pengguna, serta menerbitkan surat
  final.

Pengguna utama membuka dari **HP Android kelas menengah**, sering di luar ruangan,
dengan koneksi yang tidak selalu cepat. Pengurus juga memakai laptop untuk
pekerjaan tabel. Seluruh copy UI memakai **Bahasa Indonesia**.

Tiga pekerjaan utama UI:

1. Menjawab "apa yang harus saya lakukan sekarang?" dalam 5 detik.
2. Membuat status uang, surat, dan laporan terbaca tanpa membuka detail.
3. Membuat aksi berisiko (verifikasi, tolak, hapus, batalkan) aman dan jelas.

## Kondisi saat ini yang harus diperbaiki

Baseline aplikasi:

- Next.js 16 App Router, React 19, Tailwind v3, framer-motion, font Geist.
- Desktop: sidebar kiri 256px gelap (`slate-950`), header sticky 64px putih blur,
  konten `max-w-7xl`.
- Mobile: bottom nav putih blur dengan label 9px dan ikon 20px.
- Palet: latar `slate-50`, kartu putih `rounded-2xl` + `shadow-sm`, aksi utama
  `blue-600`.
- Status: emerald (lunas/sukses), rose (gagal/pengeluaran), amber (belum bayar),
  sky (menunggu), violet (tamu), indigo (admin).
- Dashboard per peran memakai hero gradient + blob + pola grid, lalu grid kartu
  modul.
- Tabel keuangan/iuran memakai `min-width` 720–980px dan scroll horizontal di HP.
- Semua konten dibungkus kartu putih dengan radius dan shadow yang sama.
- Banyak label 9–11px dan metadata `slate-400/500`.
- Motion: fade-up saat mount, stagger saat scroll, hover lift.

Masalah yang harus diselesaikan:

- Terasa seperti template SaaS generik; identitas warga/lingkungan tidak terasa.
- Hero dekoratif memakan layar HP; aksi penting tenggelam.
- Card soup: hirarki datar, semua hal terlihat sama penting.
- Tabel tidak nyaman di HP; aksi utama berada di ujung kanan.
- Kontras dan ukuran teks terlalu kecil.
- Warna aksi tidak konsisten (biru, slate, amber, violet, emerald).
- Status terlalu bergantung pada warna.
- Form panjang tanpa pengelompokan.
- Bottom nav bisa mencapai 8 item.
- Empty state generik.
- Menu "Manajemen Pengguna" tidak terlihat di sidebar admin.

## Arah desain: "Buku Warga"

Bayangkan **buku catatan lingkungan yang dirawat rapi**: buku kas, buku tamu,
papan pengumuman, dan lembar surat yang distempel. Bukan nostalgia atau
skeuomorphism; terjemahkan ke UI modern yang tenang, terpercaya, dan tegas.

Prinsip:

1. **Kerjakan, bukan dekorasi.** Setiap elemen membantu tugas. Tidak ada hero
   gradient, blob, atau pola dekoratif.
2. **Satu buku, banyak halaman.** Navigasi terasa seperti tab/index buku, bukan
   sidebar SaaS. Konsisten lintas peran.
3. **Status seperti stempel.** Status selalu teks + ikon/bentuk, bukan warna saja.
   Merah hanya untuk risiko.
4. **Angka adalah tokoh utama.** Saldo, tunggakan, dan jumlah antrean ditampilkan
   dengan tipografi tabular dan hierarki kuat, tanpa kartu gradient.
5. **Mobile first untuk warga.** Tabel berubah menjadi baris berlabel; aksi utama
   dalam jangkauan jempol.
6. **Tenang dan tegas.** Banyak ruang kosong, garis tipis, sedikit bayangan. Satu
   warna aksi utama.

### Token yang harus dipakai

Boleh dihaluskan, tetapi jangan mengganti arahnya.

**Warna**

- `--paper: #F4F6F2` — latar halaman, hijau-abu pucat (bukan krem)
- `--surface: #FFFFFF`
- `--ink: #14231F` — teks utama
- `--ink-soft: #4B5B55` — teks sekunder
- `--line: #D8E0DA` — garis/ledger
- `--primary: #0B4F4A` — teal-ink, aksi utama dan navigasi aktif
- `--primary-soft: #DCEAE6`
- `--accent: #D98A1F` — marigold, fokus/perhatian (bukan CTA utama)
- `--danger: #B3261E` — stempel merah, tunggakan/penolakan
- `--success: #2F6B4F`
- `--pending: #3E6E8E`

**Tipografi**

- Display/judul: **Bricolage Grotesque** (600/700), ukuran `clamp()`, tracking rapat.
- UI/body: **Plus Jakarta Sans** (400/500/600/700).
- Angka uang: Plus Jakarta Sans dengan `font-variant-numeric: tabular-nums`.
- Jangan memakai monospace untuk label kecil. Jangan memakai semua-kapital untuk
  eyebrow/label.

**Bentuk**

- Radius utama 10px; panel besar 14px; hindari 24px+.
- Garis 1px `--line`; shadow hanya untuk elemen mengambang (modal/dropdown), bukan
  semua kartu.
- Motif ledger: header tabel dengan garis bawah tebal, baris zebra sangat halus,
  angka rata kanan.

**Layout**

- Desktop: rail kiri 236px berwarna `--ink` atau `--paper` dengan tab index;
  konten maksimal 1200px; grid 12 kolom.
- Mobile: bottom nav maksimal 5 item + "Lainnya"; target sentuh minimal 44px.
- Gunakan `min-width: 0`, `overflow-wrap`, dan `clamp()`; tidak boleh ada
  horizontal scroll pada lebar 360px.

### Hindari secara eksplisit

Ini adalah tanda desain AI yang generik dan tidak boleh muncul:

- Hero gradient + blob + grid pattern.
- Grid kartu identik dengan radius dan shadow yang sama.
- Eyebrow semua kapital bertracking lebar di atas setiap judul.
- Label monospace untuk metadata.
- Rangkaian "A · B · C" dengan middle dot.
- Panah "→" ditempel di setiap link/tombol.
- Krem + serif + terracotta.
- Emoji sebagai ikon.
- Dark mode opsional; jangan buat jika mengorbankan kualitas light mode.

## Layar yang harus dibuat

### Batch 1 — wajib, buat paling matang

1. `login.html` — split screen. Kiri foto/ilustrasi lingkungan + kutipan singkat;
   kanan form. Di mobile: form saja dengan masthead ringkas.
2. `dashboard-warga.html` — prioritas: tagihan berikutnya, status surat,
   pengumuman, aksi cepat (Bayar, Ajukan Surat, Lapor, Profil).
3. `dashboard-pengurus.html` — antrean kerja: verifikasi surat, iuran menunggu,
   laporan baru, saldo kas; region switcher; ringkasan. Satu layar untuk RT/RW/Admin;
   tampilkan variasi peran lewat chip, bukan tiga layar identik.
4. `keuangan.html` — Buku Kas: ringkasan saldo/pemasukan/pengeluaran, filter,
   tabel ledger, aksi kuitansi/edit/hapus.
5. `iuran-warga.html` — daftar tagihan, status, aksi bayar/kuitansi; mobile-first.

### Batch 2 — lanjutkan jika konteks cukup

6. `layanan.html` — pengajuan surat + kartu riwayat + alur persetujuan
   RT → RW → Admin (numbered steps sah karena memang berurutan).
7. `warga.html` — data warga: pencarian, filter wilayah, tabel desktop / kartu
   mobile, aksi.
8. `informasi.html` — pengumuman/kegiatan/galeri + tab + kartu artikel.
9. `cctv.html` — grid kamera 16:9, status aktif, lightbox.
10. `laporan.html` — laporan warga & tamu wajib lapor, status, eskalasi.
11. `profil.html` — data kependudukan terkunci + permintaan perubahan.
12. `pengguna.html` — manajemen akun (admin).
13. `kuitansi.html` — kuitansi siap cetak (A5/A4), QR, print CSS.

### State yang harus terlihat

Untuk setiap layar, tampilkan:

- default dengan data realistis,
- kosong (empty) yang mengarahkan ke aksi,
- loading skeleton (minimal satu contoh),
- error dan success notice,
- modal konfirmasi untuk aksi berisiko (minimal di keuangan/iuran).

## Data dummy

Gunakan data Indonesia yang masuk akal, bukan lorem ipsum:

- Nama: "Siti Rahmawati", "Budi Santoso", "Ahmad Fauzi", "Dewi Lestari",
  "Rudi Hartono".
- Wilayah: RW 004 / RT 002, RW 004 / RT 003.
- Iuran: "Iuran Keamanan" Rp50.000, "Iuran Kebersihan" Rp35.000,
  "Iuran Kas RT" Rp25.000.
- Periode: "November 2026", "Desember 2026".
- Surat: "Surat Pengantar SKCK", "Surat Keterangan Domisili",
  "Surat Pengantar Nikah".
- Tanggal: `1 Des 2026`. Uang: `Rp1.250.000`.

## Deliverable dan struktur file

Jika memakai Claude Code / editor file:

```
siwarga-redesign/
  index.html          # indeks: design tokens, komponen, link ke semua layar
  styles.css          # seluruh style, token di :root
  app.js              # hanya interaksi prototipe
  login.html
  dashboard-warga.html
  dashboard-pengurus.html
  keuangan.html
  iuran-warga.html
  layanan.html
  warga.html
  informasi.html
  cctv.html
  laporan.html
  profil.html
  pengguna.html
  kuitansi.html
```

Jika memakai Claude.ai Artifact (satu file):

- Buat `siwarga-prototype.html` berisi semua layar, dengan switcher layar tetap di
  atas (bukan landing page). CSS di `<style>`.
- Pastikan tetap bisa di-scroll dan tidak ada layout shift.
- Tetap ikuti token dan prinsip di atas.

## Aturan implementasi

- HTML5 semantik: `header`, `nav`, `main`, `section`, `table`, `form`,
  `dialog`/`role="dialog"`.
- CSS custom properties untuk semua warna, spacing, radius, dan shadow.
- Mobile-first; breakpoint minimal 640px, 1024px, 1280px.
- Fokus keyboard terlihat (`:focus-visible`), kontras teks minimal 4.5:1, target
  sentuh minimal 44px.
- Hormati `prefers-reduced-motion`.
- Ikon inline SVG stroke 1.5–1.75, ukuran 16/20/24. Tidak memakai icon font/CDN.
- Google Fonts boleh lewat `<link>`; sediakan fallback system.
- Tidak ada gambar eksternal. Untuk foto/ilustrasi, gunakan gradien halus, pola
  SVG, atau placeholder berlabel.
- Tabel memakai `caption`/`scope`; di mobile ubah menjadi daftar `dl`/kartu
  berlabel tanpa scroll horizontal.
- Form memakai label eksplisit, pesan error di dekat field, dan `aria-describedby`.
- Print CSS untuk kuitansi: sembunyikan nav/aksi, aman hitam-putih, ukuran A5/A4.
- Nama kelas konsisten dan mudah dipetakan ke komponen React (mis.
  `.page-header`, `.ledger`, `.stat`, `.stamp`, `.field`). Hindari utility-class
  salad.

## Proses kerja

1. Di awal jawaban, tulis **rencana desain ringkas**: 6 warna, 2 typeface + peran,
   konsep layout (sertakan ASCII wireframe 1 layar desktop + 1 mobile), dan 3
   keputusan yang membuat arah ini spesifik untuk SIWARGA.
2. Kritik rencana itu sendiri: tandai bagian yang masih terasa seperti template
   dashboard generik, lalu perbaiki sebelum coding. Sebutkan apa yang diubah dan
   mengapa.
3. Bangun `styles.css` + `index.html` (design system) terlebih dahulu.
4. Bangun Batch 1. Setelah selesai, ringkas komponen yang bisa dipakai ulang.
5. Lanjut Batch 2.
6. Akhiri dengan:
   - daftar file,
   - catatan keputusan desain,
   - daftar komponen yang siap dijadikan komponen React,
   - hal yang sengaja tidak dilakukan.

## Kriteria selesai

- Semua layar Batch 1 bisa dibuka dan konsisten.
- Tidak ada horizontal scroll pada lebar 360px.
- Tidak ada teks konten di bawah 12px; teks utama 14–16px.
- Semua status punya teks + ikon, bukan warna saja.
- Aksi utama setiap layar terlihat tanpa scroll di mobile (kecuali form panjang).
- Tabel terasa seperti buku kas, bukan tabel admin generik.
- Desain tidak bisa ditukar dengan template dashboard SaaS mana pun.

---

# Lampiran: Prompt Handoff ke Codex

Gunakan prompt ini setelah prototipe HTML/CSS dari Claude selesai dan disetujui.
Ganti `[FOLDER_PROTOTIPE]` dengan lokasi hasil Claude.

> Kamu bekerja di repo Next.js 16 + React 19 + TypeScript + Tailwind v3 milik
> SIWARGA. Tugasmu mengimplementasikan redesign dari prototipe HTML/CSS di
> `[FOLDER_PROTOTIPE]` ke aplikasi yang ada, **tanpa mengubah logika bisnis,
> route, server action, validasi, atau akses berbasis peran**.
>
> Langkah:
>
> 1. Baca `docs/redesign/current-ui.md` dan seluruh prototipe HTML/CSS.
> 2. Petakan token desain prototipe ke `tailwind.config.js` dan `globals.css`
>    (warna, font, radius, shadow). Pertahankan Tailwind v3.
> 3. Buat komponen UI reusable di `src/components/ui/` (mis. `PageHeader`,
>    `Stat`, `Stamp`, `LedgerTable`, `EmptyState`, `Field`, `Modal`,
>    `MobileListRow`) dan gunakan di halaman-halaman terkait.
> 4. Implementasikan ulang layout dashboard: sidebar desktop, bottom nav mobile
>    maksimal 5 item + "Lainnya", header. Pastikan "Manajemen Pengguna" muncul
>    untuk admin.
> 5. Terapkan halaman demi halaman, mulai dari login, dashboard warga, dashboard
>    pengurus, keuangan, iuran warga. Jangan mengubah query/data.
> 6. Ganti tabel padat dengan komponen responsif: tabel ledger di desktop, baris
>    berlabel di mobile. Pertahankan filter, pagination, dan aksi yang ada.
> 7. Pertahankan semua state: notice, error, empty, modal konfirmasi, print
>    kuitansi, dan `prefers-reduced-motion`.
> 8. Jangan menambah dependency baru kecuali disetujui. Gunakan ikon yang sudah
>    ada di `src/components/icons.tsx`; tambahkan ikon baru hanya jika perlu.
> 9. Jalankan `npm run lint` dan `npm run build`; perbaiki error sebelum selesai.
> 10. Akhiri dengan ringkasan file yang diubah dan daftar halaman yang belum
>     dimigrasikan.
