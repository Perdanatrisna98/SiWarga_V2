# SIWARGA

**SIWARGA — Sistem Informasi Administrasi Warga** adalah aplikasi web untuk
mengelola administrasi warga dengan empat peran pengguna: **Admin**, **RT**,
**RW**, dan **Warga**.

Aplikasi dibangun dengan Next.js 16 (App Router), TypeScript, Tailwind CSS,
MySQL, dan autentikasi berbasis cookie sesi (JWT).

## Fitur

- Login dengan pembagian dashboard sesuai role.
- Register publik yang otomatis membuat akun dengan role **Warga**.
- Proteksi halaman dashboard melalui proxy dan validasi sesi di server.
- Logout yang menghapus sesi dan mengembalikan pengguna ke halaman login.
- Password disimpan sebagai hash bcrypt.
- CRUD data warga (tambah, lihat, cari, filter, edit, hapus) untuk role
  **Admin**, **RT**, dan **RW**.
- Pembatasan data warga berdasarkan wilayah: **RW** hanya melihat RW miliknya,
  **RT** hanya melihat RT/RW miliknya, sedangkan **Admin** melihat semua
  wilayah.
- Manajemen pengguna khusus **Admin**: tambah, edit, hapus akun, serta atur role
  dan wilayah akses RW/RT.
- Admin dapat menautkan akun **Warga** ke data warga yang sudah ada melalui NIK.
  Perubahan wilayah pada akun warga dan data warga yang tertaut otomatis
  disinkronkan agar warga tampil di RT/RW yang benar.
- Saat menghapus akun **Warga**, Admin dapat memilih apakah data warga yang
  tertaut ikut dihapus atau tetap disimpan tanpa akun.
- Profil warga mandiri: akun **Warga** dapat mengisi data kependudukannya sendiri
  satu kali tanpa harus ditambahkan RT lebih dahulu.
- Setelah pengisian pertama, data warga terkunci. Warga dapat mengirim permintaan
  perubahan, lalu **RT/RW** meninjau dan mengedit data tersebut.
- Kelola keuangan dan iuran untuk **Admin**, **RT**, dan **RW**:
  - Catat kas pemasukan/pengeluaran beserta kategori, wilayah, dan keterangan.
  - Ringkasan saldo, total pemasukan, total pengeluaran, dan jumlah transaksi.
  - Kuitansi kas yang dapat dicetak untuk setiap transaksi.
  - Kelola jenis iuran (bulanan/sekali), nominal, dan cakupan wilayah.
  - Buat tagihan otomatis untuk seluruh warga aktif pada periode tertentu.
  - Verifikasi pembayaran iuran; pemasukan kas dan kuitansi dibuat otomatis.
  - Batalkan verifikasi bila terjadi kekeliruan; transaksi kas terkait ikut
    dihapus.
- Akun **Warga** dapat memantau tagihan iuran sendiri, melihat status
  pembayaran, dan mencetak kuitansi yang sudah lunas.
- Pembayaran iuran warga secara online menggunakan **Midtrans Sandbox Core API**.
  Warga memilih QRIS atau Virtual Account dan mendapat instruksi pembayaran
  langsung di halaman SiWarga. Setelah pembayaran dikonfirmasi, status tagihan,
  pemasukan kas, dan kuitansi dibuat otomatis. Pengurus tetap dapat mencatat
  pembayaran tunai manual.
- Pengurus dapat mengelola **pengumuman, jadwal kegiatan, dan galeri foto**.
  Informasi dibatasi ke wilayah RT/RW terkait dan dapat diterbitkan sebagai
  draft atau langsung ditampilkan kepada warga.
- CCTV menampilkan siaran langsung untuk warga. Admin dan RW dapat merekam
  sumber kamera langsung dari server; RT dapat memutar riwayat rekaman sesuai
  wilayahnya. Proses FFmpeg terus merekam ketika tab CCTV ditinggalkan. Untuk
  MJPEG/HLS, URL stream dipakai sebagai sumber rekaman; untuk embed atau RTSP,
  isi URL sumber rekaman langsung pada pengaturan kamera. Server SIWARGA harus
  dapat menjangkau kamera/NVR, dan disk server di `data/cctv-recordings` harus
  persisten.

## Prasyarat

- Node.js 20 atau lebih baru.
- MySQL dari Laragon yang sedang berjalan (default `127.0.0.1:3306`).
- Server SIWARGA harus berada di jaringan yang dapat menjangkau kamera/NVR untuk
  perekaman langsung. `npm install` memasang binary FFmpeg yang dipakai perekam.

## Menjalankan Aplikasi

```bash
# 1. Install dependency
npm install

# 2. Salin konfigurasi environment
copy .env.example .env.local     # Windows
# cp .env.example .env.local     # macOS/Linux

# 3. Buat database + tabel + akun demo
npm run db:init

# 4. Jalankan development server
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000).

Sesuaikan `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, dan `DB_NAME` pada
`.env.local` bila konfigurasi MySQL Anda berbeda. Ganti juga `AUTH_SECRET`
dengan nilai acak yang panjang sebelum digunakan di production. Jika aplikasi
diakses melalui HTTPS, set `AUTH_COOKIE_SECURE=true`.

Persetujuan surat berjalan berurutan melalui RT, RW, lalu Admin. Atur
`SURAT_SIGNING_SECRET` dengan secret acak yang stabil dan `NEXT_PUBLIC_APP_URL`
dengan alamat aplikasi agar QR verifikasi dapat dibuka dari perangkat lain.
Jalankan `npm run db:layanan` untuk menambahkan kolom persetujuan dan segel
digital pada database yang sudah ada.

## Akun Utama

Dibuat otomatis oleh `npm run db:init`:

| Role  | Email               | Password | Wilayah       |
| ----- | ------------------- | -------- | ------------- |
| Admin | `admin@siwarga.com` | `123456` | Semua wilayah |

Akun **Warga** dibuat melalui halaman `/register` dan otomatis mendapat role
`warga`. Setelah login, warga melengkapi data kependudukannya melalui menu
**Profil Saya** dan hanya dapat menyimpan sekali. Admin dapat mengubah wilayah
akun melalui menu **Manajemen Pengguna**. Untuk menautkan akun warga ke data
warga lama, isi kolom **NIK Data Warga** saat menambah atau mengedit akun; NIK
yang sama akan menautkan kedua data dan menyinkronkan wilayahnya.

## Perintah

| Perintah              | Keterangan                                              |
| --------------------- | ------------------------------------------------------- |
| `npm run dev`         | Menjalankan development server                          |
| `npm run build`       | Membuat production build                                |
| `npm run start`       | Menjalankan hasil production build                      |
| `npm run lint`        | Menjalankan ESLint                                      |
| `npm run db:init`     | Membuat database, tabel `users`/`warga`, dan akun demo  |
| `npm run db:warga`    | Membuat/menyiapkan tabel `warga` + kolom profil mandiri |
| `npm run db:pengguna` | Menambah kolom wilayah `rw`/`rt` pada tabel `users`     |
| `npm run db:informasi` | Membuat tabel informasi, jadwal, dan galeri warga |
| `npm run db:cctv` | Menyiapkan kamera, URL sumber langsung, dan riwayat rekaman CCTV |
| `npm run db:keuangan` | Membuat tabel keuangan, jenis iuran, dan tagihan iuran  |
| `npm run db:layanan` | Menyiapkan tabel pengajuan surat dan tanda tangan digital |

## Pembayaran Midtrans Sandbox

Pembayaran iuran warga memakai **Midtrans Core API Sandbox** agar instruksi QRIS
dan Virtual Account dapat ditampilkan langsung di halaman SiWarga. Sebelum
mencoba pembayaran:

1. Buat akun/merchant di [Midtrans Sandbox](https://dashboard.sandbox.midtrans.com).
2. Buka **Settings → Access Keys**, lalu salin **Server Key** dan **Client Key**.
3. Isi `.env.local`:

   ```env
   MIDTRANS_SERVER_KEY=SB-Mid-server-...
   MIDTRANS_CLIENT_KEY=SB-Mid-client-...
   MIDTRANS_IS_PRODUCTION=false
   NEXT_PUBLIC_APP_URL=http://localhost:3000
   ```

4. Jalankan ulang `npm run dev`.
5. Di dashboard Midtrans, set **Payment Notification URL** ke
   `https://domain-anda.com/api/midtrans/notification`. Untuk pengembangan di
   localhost, gunakan tunnel seperti ngrok/cloudflared agar notifikasi Midtrans
   dapat menjangkau aplikasi. Tanpa webhook, status pembayaran tetap dicek saat
   browser kembali ke halaman aplikasi melalui `/api/midtrans/finish`.

Setelah pembayaran berhasil, `iuran_tagihan` menjadi **lunas**, transaksi
pemasukan kategori **Iuran** dibuat di `keuangan_transaksi`, dan kuitansi dapat
dicetak. Pembayaran tunai manual tetap dapat dicatat pengurus melalui tombol
**Catat Bayar** pada menu iuran.

## Struktur Singkat

```
scripts/init-db.mjs             Inisialisasi database & seed akun
scripts/init-warga.mjs          Membuat tabel warga saja
scripts/init-pengguna.mjs       Migrasi kolom wilayah pada tabel users
scripts/init-keuangan.mjs       Membuat tabel keuangan & iuran
scripts/keuangan-table.mjs      Definisi SQL tabel keuangan & iuran
scripts/users-region.mjs        Skema users & migrasi wilayah
scripts/warga-table.mjs         Definisi SQL tabel warga
src/app/(auth)/                 Halaman login dan register
src/app/dashboard/              Layout dan dashboard per role
src/app/dashboard/[role]/warga/ Halaman CRUD data warga
src/app/dashboard/[role]/keuangan/ Halaman kas dan kuitansi kas
src/app/dashboard/[role]/iuran/ Halaman iuran, verifikasi, jenis, kuitansi
src/app/dashboard/warga/iuran/  Halaman iuran, pembayaran Midtrans & kuitansi warga
src/app/dashboard/[role]/cctv/  Pengaturan dan pemantauan CCTV per wilayah
src/app/api/midtrans/           Webhook notifikasi & redirect pembayaran Midtrans
src/app/dashboard/[role]/profil/ Halaman profil mandiri warga
src/app/dashboard/[role]/pengguna/ Halaman manajemen pengguna (admin)
src/components/warga-form.tsx   Form tambah/edit data warga
src/components/pengguna-form.tsx Form tambah/edit pengguna
src/components/keuangan-form.tsx Form catat/edit transaksi kas
src/components/iuran-jenis-form.tsx Form jenis iuran
src/components/generate-tagihan-form.tsx Form buat tagihan iuran
src/lib/actions/auth.ts         Server action login, register, logout
src/lib/actions/warga.ts        Server action CRUD data warga
src/lib/actions/warga-profile.ts Server action profil mandiri warga
src/lib/actions/pengguna.ts     Server action CRUD pengguna
src/lib/actions/keuangan.ts     Server action transaksi kas
src/lib/actions/iuran.ts        Server action iuran & verifikasi bayar
src/lib/warga.ts                Query data warga
src/lib/keuangan.ts             Query transaksi kas
src/lib/iuran.ts                Query jenis iuran & tagihan
src/lib/midtrans.ts             Integrasi Core API & verifikasi notifikasi Midtrans
src/lib/warga-access.ts         Aturan akses wilayah data warga
src/lib/keuangan-access.ts      Aturan akses pengelola keuangan
src/lib/warga-validation.ts     Validasi input data warga
src/lib/keuangan-validation.ts  Validasi input transaksi kas
src/lib/iuran-validation.ts     Validasi jenis iuran & tagihan
src/lib/warga-types.ts          Tipe & label data warga
src/lib/keuangan-types.ts       Tipe & label keuangan
src/lib/iuran-types.ts          Tipe & label iuran
src/lib/pengguna.ts             Query data pengguna
src/lib/pengguna-types.ts       Tipe data pengguna
src/lib/auth.ts                 Helper sesi server (validasi ke database)
src/lib/session.ts              JWT & cookie sesi
src/lib/roles.ts                Definisi role dan konten dashboard
src/proxy.ts                    Proteksi route dashboard
```

## Catatan

Project ini berada pada path yang mengandung karakter `#`. Tailwind CSS v4 dan
Turbopack memiliki masalah kompatibilitas dengan karakter tersebut, sehingga
project menggunakan Tailwind CSS v3 + PostCSS yang stabil pada path ini.

Untuk database yang sudah ada sebelum fitur wilayah, jalankan
`npm run db:pengguna`. Perintah ini menambahkan kolom `rw` dan `rt` tanpa
mengubah password akun demo. Akun RT/RW lama yang belum memiliki wilayah akan
diatur ke **RW 001** (dan **RT 001** untuk akun RT), lalu dapat disesuaikan
Admin melalui menu **Manajemen Pengguna**.

Untuk database yang sudah ada sebelum fitur profil mandiri warga, jalankan
`npm run db:warga`. Perintah ini menambahkan kolom `user_id` dan
`edit_requested_at` pada tabel `warga` tanpa menghapus data warga yang sudah
ada. Setelah itu akun warga dapat mengisi profilnya sekali melalui menu
**Profil Saya**; perubahan berikutnya dilakukan oleh RT/RW sesuai wilayah.

Untuk database yang sudah ada sebelum fitur keuangan dan iuran, jalankan
`npm run db:keuangan`. Perintah ini membuat tabel `keuangan_transaksi`,
`iuran_jenis`, dan `iuran_tagihan` tanpa mengubah data yang sudah ada. Perintah
ini juga menambahkan kolom pembayaran Midtrans pada database yang sudah punya
tabel iuran. Setelah itu menu **Keuangan & Iuran** tersedia untuk Admin, RT, dan
RW, sedangkan warga dapat membuka menu **Iuran Saya**.
