# Panduan mengembangkan

Untuk melanjutkan atau mengubah aplikasi ini. Penjelasan tiap fungsi dan alasannya ada di [kode.md](kode.md).

## Mulai

1. Pasang dan jalankan aplikasinya, lihat [README](../README.md#menjalankan-di-laptop).
2. Baca [Peta besar](kode.md#peta-besar) dan [Alur](kode.md#alur) di `kode.md`. Itu cukup untuk tahu harus membuka file mana.
3. Ubah kodenya. Halaman di browser ikut berubah tanpa menyalakan ulang server, kecuali setelah mengubah tabel database.
4. Sebelum commit, jalankan:

```sh
npm test
npm run typecheck
npm run lint
```

## Mau mengubah sesuatu?

| Yang diubah | Buka |
|---|---|
| Rumus pembagian | `src/lib/split.ts`, lalu test-nya |
| Rumus utang | `src/lib/settle.ts`, lalu test-nya |
| Pesan error atau batas input | `src/lib/validation.ts` |
| Pesan WhatsApp | `src/lib/share-text.ts` |
| Warna dan animasi | `src/app/globals.css` |
| Isi formulir pengeluaran | `src/components/expense-form.tsx`, dan `readExpenseForm` kalau ada kolom baru |
| Kolom database | `src/db/schema.ts`, lalu `npm run db:generate` |

## Contoh: menambah catatan di pengeluaran

Contoh ini melewati semua lapisan, jadi bisa ditiru untuk fitur lain.

**1. Tabel.** Di `src/db/schema.ts`, tambahkan kolom di `expenses`:

```ts
note: text("note").notNull().default(""),
```

`default("")` perlu karena pengeluaran lama belum punya catatan.

**2. Migrasi.** Jalankan `npm run db:generate`, lalu nyalakan ulang server. Muncul file SQL baru di `drizzle/`, dan file itu ikut di-commit.

**3. Pemeriksaan input.** Di `src/lib/validation.ts`, tambahkan aturannya di `expenseInput`:

```ts
note: z.string().trim().max(200, "Catatan maksimal 200 huruf").optional(),
```

Lalu ambil isinya dari formulir di `readExpenseForm`:

```ts
note: form.get("note"),
```

**4. Formulir.** Di `src/components/expense-form.tsx`, tambahkan isiannya. `name` harus sama dengan yang dibaca di langkah 3:

```tsx
<label className="block font-medium">
  Catatan
  <input
    name="note"
    maxLength={200}
    defaultValue={expense?.note}
    className="field"
  />
</label>
```

**5. Halaman edit.** Di `src/app/g/[id]/edit/[expenseId]/page.tsx`, tambahkan di `expense`. Kalau lupa, catatan lama terhapus saat pengeluaran diedit:

```tsx
note: expense.note,
```

**6. Tampilan.** Di `src/app/g/[id]/page.tsx`, tampilkan di bawah "Dibayar ...":

```tsx
{expense.note && <p className="text-sm">{expense.note}</p>}
```

**7. Test.** Di `src/db/queries.test.ts`, simpan pengeluaran dengan `note`, lalu pastikan `getGroup` mengembalikan isi yang sama.

`queries.ts` tidak perlu diubah, karena `saveExpense` menyimpan semua kolom dari `expenseInput`. `actions.ts` juga tidak, karena cuma meneruskan. Fitur dengan tombol baru, misalnya mengganti nama grup, perlu satu fungsi baru di masing-masing file itu.

## Database

- **Data lokal ada di folder `.pglite`**, dan tidak ikut ke Git.
- **Mulai dari kosong:** matikan server, hapus folder `.pglite`, lalu nyalakan lagi. Semua grup di laptop hilang.
- **Jangan ubah file lama di `drizzle/`.** Database yang sudah menjalankannya tidak akan menjalankannya lagi. Ubah `schema.ts`, lalu buat migrasi baru.
- **Hati-hati menghapus atau mengganti nama kolom.** Isinya bisa ikut hilang. Baca dulu file SQL yang dibuat sebelum menyalakan ulang server.

## Test

Test ada di sebelah file yang dites, dan test database memakai database kosong di memori. Yang dites adalah hitungan, pemeriksaan input, dan query. Tampilan dan tombol belum punya test, jadi coba sendiri di browser.

Menjalankan satu file saja:

```sh
npx vitest run src/lib/split.test.ts
```

## Kalau ada masalah

| Masalah | Yang dilakukan |
|---|---|
| Muncul `Failed query` setelah mengubah `schema.ts` | Jalankan `npm run db:generate`, lalu nyalakan ulang server |
| Database lokal gagal dibuka | Pastikan cuma ada satu server yang jalan. PGlite cuma boleh dibuka satu program |
| Animasi tidak muncul | Nyalakan efek animasi di pengaturan Windows. Aplikasi mengikuti pengaturan itu |

## Yang belum ada

- **Login.** Siapa pun yang punya link bisa mengubah grup. Paket `better-auth` sudah terpasang untuk ini, tapi belum dipakai di kode.
- **Mengganti nama grup atau anggota,** dan menghapusnya.
- **Menghapus grup lama otomatis.** Untuk sekarang jumlahnya dibatasi di `validation.ts`.
- **Versi online.** Pengaturannya sudah disiapkan tapi belum pernah dicoba, lihat [README](../README.md#online).
