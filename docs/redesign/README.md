# Redesign SIWARGA

Folder ini berisi bahan untuk merancang ulang tampilan SIWARGA.

| File | Isi |
| --- | --- |
| [`current-ui.md`](./current-ui.md) | Audit tampilan yang ada: token visual, layout, inventaris layar, kekuatan, masalah, dan batasan. |
| [`prompt-claude.md`](./prompt-claude.md) | Prompt siap salin ke Claude untuk membuat prototipe redesign HTML/CSS, plus prompt handoff ke Codex. |

## Alur yang disarankan

1. Baca `current-ui.md` untuk memahami kondisi awal.
2. Salin prompt di `prompt-claude.md` ke Claude (Artifact/Code).
3. Tinjau hasil HTML/CSS. Minta revisi sampai arah visualnya cocok.
4. Gunakan **Lampiran: Prompt Handoff ke Codex** di bagian bawah
   `prompt-claude.md` untuk memindahkan hasil desain ke aplikasi Next.js.
5. Implementasikan bertahap: layout → komponen UI → halaman prioritas → halaman
   lainnya.

## Prinsip singkat

- Pertahankan semua fitur, route, peran, dan alur bisnis.
- Satu warna aksi utama; merah hanya untuk risiko.
- Status selalu teks + ikon, bukan warna saja.
- Mobile-first untuk warga; tabel menjadi baris berlabel di HP.
- Hilangkan hero gradient, card soup, dan label 9px.
