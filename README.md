# Patoenk-ngan

Aplikasi web untuk mencatat pengeluaran bareng dan melihat siapa bayar ke siapa. Cocok untuk liburan, makan bareng, atau patungan kos.

![Halaman grup: utang, daftar pengeluaran, dan formulir](docs/group.png)

## Fitur

- **Dua cara membagi:** rata, atau sesuai pesanan tiap orang. Pajak, ongkir, dan diskon ikut dibagi sesuai besar pesanan.
- **Siapa bayar ke siapa** dihitung otomatis, dengan jumlah transfer yang sedikit.
- **Tandai lunas**, dan bisa dibatalkan kalau salah.
- **Tambah, edit, dan hapus pengeluaran.** Bagian tiap orang sudah terlihat sebelum disimpan.
- **Bagikan** ringkasan ke WhatsApp atau salin link grup.
- **Nyaman di HP dan laptop.**

Belum ada login. Siapa pun yang punya link grup bisa melihat dan mengubah isinya.

| Halaman utama | Sesuai pesanan, di HP |
|---|---|
| <img src="docs/home.png" alt="Halaman utama dengan contoh struk" width="560"> | <img src="docs/phone.png" alt="Formulir dengan harga pesanan tiap orang" width="220"> |

## Teknologi

| Bagian | Yang dipakai |
|---|---|
| Web dan backend | Next.js (App Router, Server Actions), React, TypeScript |
| Database | PostgreSQL lewat Drizzle ORM. Di laptop memakai PGlite, yaitu Postgres yang jalan di dalam Node.js |
| Pemeriksaan input | Zod |
| Tampilan | Tailwind CSS |
| Test | Vitest |

## Menjalankan

Perlu Node.js 24. Database lokal sudah ikut terpasang, jadi tidak perlu memasang PostgreSQL atau Docker.

```sh
npm install
npm run dev
```

Buka <http://localhost:3000>. Tabel database dibuat dan diperbarui otomatis saat server menyala. Tekan `Ctrl+C` untuk berhenti.

| Perintah | Fungsi |
|---|---|
| `npm test` | Menjalankan semua test |
| `npm run typecheck` | Memeriksa tipe TypeScript |
| `npm run lint` | Memeriksa gaya dan kesalahan umum |
| `npm run build` | Membuat versi produksi |
| `npm run db:generate` | Membuat migrasi setelah `src/db/schema.ts` berubah, lalu nyalakan ulang server |

## Cara utang dihitung

Contoh dari gambar di atas:

| Pengeluaran | Dibayar | Bagian Dimas | Bagian Budi | Bagian Sari |
|---|---|---|---|---|
| Hotel 900.000 | Dimas | 300.000 | 300.000 | 300.000 |
| Bensin 150.000 | Sari | 50.000 | 50.000 | 50.000 |
| Makan malam 110.000 | Budi | 44.000 | 38.500 | 27.500 |

1. **Bagi tiap pengeluaran.** Pesanan makan malam 40.000, 35.000, dan 25.000, jadi totalnya 100.000. Pajak 10.000 dibagi dengan perbandingan yang sama.
2. **Hitung saldo tiap orang:** yang sudah dibayar dikurangi bagiannya. Dimas +506.000, Budi -278.500, Sari -227.500.
3. **Pasangkan** utang terbesar dengan piutang terbesar, ulangi sampai semua saldo 0. Hasilnya Budi bayar 278.500 dan Sari bayar 227.500, keduanya ke Dimas.

Tiap langkah membereskan minimal satu orang, jadi grup berisi _n_ orang butuh paling banyak _n_ - 1 transfer. Itu sedikit, tapi tidak selalu yang paling sedikit.

Kodenya ada di [`split.ts`](src/lib/split.ts) dan [`settle.ts`](src/lib/settle.ts), terpisah dari web dan database supaya mudah dites.

## Database

```mermaid
erDiagram
    groups ||--o{ members : "punya"
    groups ||--o{ expenses : "punya"
    groups ||--o{ payments : "punya"
    members ||--o{ expenses : "membayar"
    expenses ||--|{ expense_shares : "dibagi jadi"
    members ||--o{ expense_shares : "menanggung"
    members ||--o{ payments : "mengirim dan menerima"
```

Utang tidak disimpan, tapi selalu dihitung dari `expenses` dan `payments`. Jadi setelah pengeluaran diedit, utangnya tidak mungkin tertinggal.

## Keputusan penting

- **Uang selalu bilangan bulat rupiah**, tanpa desimal. Sisa pembagian diberikan ke anggota pertama: 100 dibagi 3 menjadi 34, 33, 33, jadi totalnya selalu pas.
- **Klik dobel "Tandai lunas" tidak tercatat dua kali.** Grup dikunci dulu di database, lalu utangnya dicek ulang sebelum disimpan.
- **Data dari browser tidak langsung dipercaya.** Input diperiksa dengan Zod, dan pembayar harus benar-benar anggota grup itu.
- **Link grup memakai UUID acak**, jadi tidak bisa ditebak dengan mengganti angka di alamat.
- **Ada batas supaya database gratis tidak penuh:** 100 grup baru per 24 jam, dan tiap grup maksimal 50 anggota dan 500 pengeluaran.

## Susunan kode

```
src/app/         halaman, dan actions.ts yang menerima formulir
src/components/  bagian tampilan, seperti formulir pengeluaran
src/db/          tabel dan semua query
src/lib/         perhitungan dan pemeriksaan input
drizzle/         migrasi database
```

Penjelasan tiap fungsi, alurnya, dan alasannya ada di [docs/kode.md](docs/kode.md).

Test ada di sebelah file yang dites, misalnya `settle.test.ts`. Test database memakai PGlite di memori, jadi tidak menyentuh data asli.

## Online

Disiapkan untuk Vercel dan Neon, tapi belum dipasang.

Kalau `DATABASE_URL` diisi, aplikasi memakai database Postgres itu, bukan database lokal. Isi di pengaturan Vercel, jangan di kode. Jangan taruh juga di `.env` laptop, supaya percobaan di laptop tidak masuk ke data online. Tabel online diperbarui otomatis tiap kali deploy, lihat [`vercel.json`](vercel.json).
