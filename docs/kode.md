# Penjelasan kode

Tiap fungsi buat apa, dipanggil dari mana, lanjut ke mana, dan kenapa dibuat begitu.

Mulai dari [Alur](#alur), karena di situ kelihatan bagaimana semuanya tersambung. Bagian [Fungsi per file](#fungsi-per-file) dipakai untuk mencari satu fungsi tertentu.

## Peta besar

```
Browser           src/components   formulir dan tombol
   |  kirim formulir
Server            src/app/actions.ts   periksa input, panggil query, segarkan halaman
   |
Query             src/db/queries.ts   baca dan tulis database
   |                    \
Database          schema.ts    src/lib   hitung bagian dan utang
```

Aturannya: tiap lapisan cuma mengurus satu hal.

- `components` tidak pernah menyentuh database.
- `actions.ts` tidak berisi SQL, dan tidak menghitung uang.
- `queries.ts` satu-satunya tempat query, jadi kalau datanya salah, carinya di situ.
- `lib` tidak tahu soal web atau database. Isinya hitungan biasa, jadi gampang dites.

## Alur

### Membuka halaman grup

1. Browser membuka `/g/<id>`. Next.js menjalankan `GroupPage` di server.
2. `GroupPage` memanggil `getGroup(id)`.
3. `getGroup` mengambil grup, anggota, pengeluaran, bagian, dan pembayaran dari database.
4. `split` menghitung bagian tiap orang di tiap pengeluaran.
5. `settle` menghitung siapa bayar ke siapa.
6. `GroupPage` menampilkan hasilnya. Kalau grupnya tidak ada, `notFound()` menampilkan `not-found.tsx`.

**Kenapa di server?** Database cuma bisa dibuka dari server. Browser menerima halaman yang sudah jadi, jadi tidak perlu membuat API terpisah untuk mengambil data.

### Menyimpan pengeluaran

1. Pengguna mengisi `ExpenseForm`. Tiap ketikan memicu `Preview`, yang menghitung bagian dengan `split`. Ini masih di browser, belum ada yang disimpan.
2. Tombol Simpan ditekan. `ActionForm` mengumpulkan isian, mengunci formulir, lalu memanggil `addExpense`.
3. `addExpense` berjalan di server. `readExpenseForm` merapikan isian, lalu `expenseInput` memeriksanya.
   - Kalau salah, pesan errornya dikembalikan dan `ActionForm` menampilkannya. Isian tidak hilang.
4. `saveExpense` memeriksa bahwa semua orangnya anggota grup itu, lalu menyimpan ke `expenses` dan `expense_shares`.
5. `revalidatePath` meminta Next.js membuat ulang halaman grup, jadi utang terbaru langsung muncul.
6. `ActionForm` mengosongkan formulir.

**Kenapa dihitung dua kali, di browser dan di server?** Di browser supaya hasilnya langsung terlihat. Yang dipakai tetap hitungan server, karena isi browser bisa diubah siapa saja. Keduanya memakai `split` yang sama, jadi hasilnya tidak mungkin beda.

### Mengedit pengeluaran

Hampir sama dengan menyimpan. Halamannya `EditExpensePage`, formulirnya tetap `ExpenseForm`, dan query-nya tetap `saveExpense`, tapi diberi `expenseId`. Setelah tersimpan, `redirect` kembali ke halaman grup.

Bagian lama di `expense_shares` dihapus dulu, lalu diganti yang baru. Itu lebih sederhana daripada mencari siapa yang ditambah, diubah, atau dikeluarkan.

### Menandai lunas

1. Tombol "Tandai lunas" memanggil `markPaid` dengan utang yang tampil di layar.
2. `insertPayment` mengunci grup dengan `lockGroup`, lalu menghitung ulang utangnya lewat `getGroup`.
3. Kalau utang itu masih ada dan jumlahnya sama, pembayaran disimpan ke `payments`.
4. Kalau sudah berubah, misalnya karena teman sudah menekannya duluan, tidak ada yang disimpan dan muncul pesan "Datanya sudah berubah".

**Kenapa harus dikunci?** Tanpa kunci, dua klik bersamaan bisa sama-sama melihat utangnya masih ada, lalu tercatat dua kali. Dengan kunci, yang kedua menunggu, lalu melihat utangnya sudah lunas.

**Kenapa pembayaran ikut dihitung sebagai pengeluaran?** Budi bayar 50.000 ke Dimas efeknya sama dengan Budi membayar sesuatu yang cuma dipakai Dimas. Jadi `settle` tidak perlu kode khusus untuk pembayaran.

## Fungsi per file

### [`src/lib/split.ts`](../src/lib/split.ts): bagi satu pengeluaran

| Fungsi | Buat apa | Dipanggil dari | Hasil |
|---|---|---|---|
| `split(members, amount, shares)` | Membagi satu jumlah sesuai `weight` tiap orang | `getGroup`, `settle`, `Preview` | Jumlah rupiah per orang |

- **Kenapa `weight`?** Satu rumus cukup untuk dua cara membagi. Bagi rata: semua orang `1`. Sesuai pesanan: `weight` adalah harga pesanannya. Pajak dan diskon otomatis terbagi dengan perbandingan yang sama.
- **Kenapa `BigInt`?** Jumlah dikali `weight` bisa lebih besar dari batas aman angka biasa di JavaScript, dan hasilnya bisa meleset.
- **Kenapa ada `leftover`?** Pembagian dibulatkan ke bawah, jadi bisa sisa beberapa rupiah. Sisanya diberikan satu per satu ke anggota pertama supaya totalnya pas.

### [`src/lib/settle.ts`](../src/lib/settle.ts): siapa bayar ke siapa

| Fungsi | Buat apa | Dipanggil dari | Hasil |
|---|---|---|---|
| `settle(members, expenses)` | Mengubah semua pengeluaran menjadi daftar transfer | `getGroup`, `ExampleReceipt` | `{ from, to, amount }[]` |
| `getBalances(members, expenses)` | Saldo tiap orang: yang dibayar dikurangi bagiannya | `settle` | Positif berarti uangnya kembali, negatif berarti masih utang |

- **Kenapa utang terbesar ke piutang terbesar?** Tiap langkah pasti membereskan minimal satu orang, jadi paling banyak _n_ - 1 transfer. Mencari yang benar-benar paling sedikit jauh lebih rumit, dan untuk grup teman bedanya kecil.

### [`src/lib/validation.ts`](../src/lib/validation.ts): periksa input

| Nama | Buat apa | Dipakai oleh |
|---|---|---|
| `memberName` | Nama anggota: tidak kosong, maksimal 50 huruf | `addMember`, `groupInput` |
| `groupInput` | Nama grup dan anggota, satu nama per baris, tidak boleh kembar | `createGroup` |
| `rupiahText` | Mengubah teks `50.000` menjadi angka `50000` | `expenseInput` |
| `expenseInput` | Seluruh isi satu pengeluaran | `addExpense`, `editExpense`, `Preview` |
| `readExpenseForm(form)` | Merapikan isian formulir ke bentuk yang diminta `expenseInput` | `addExpense`, `editExpense`, `Preview` |
| `MAX_MEMBERS`, `MAX_EXPENSES` | Batas per grup, supaya database gratis tidak penuh | `queries.ts`, `actions.ts` |
| `MAX_NEW_GROUPS_PER_DAY` | Batas grup baru dalam 24 jam, dari semua pengunjung | `insertGroup` |

- **Kenapa Zod?** Satu aturan dipakai untuk memeriksa, mengubah teks menjadi angka, memberi pesan error, dan membuat tipe TypeScript (`GroupInput`, `ExpenseInput`).
- **Kenapa `50.5` ditolak?** Bisa berarti 50 ribu atau 50 koma 5. Untuk uang, lebih baik ditolak daripada salah tebak.

### [`src/lib/`](../src/lib) lainnya

| Fungsi | Buat apa | Dipanggil dari |
|---|---|---|
| `rupiah(amount)` | `150000` menjadi `Rp 150.000` | Semua tampilan jumlah |
| `thousands(amount)` | `150000` menjadi `150.000`, untuk kolom isian | `ExpenseForm` |
| `shareText(summary, url)` | Menyusun pesan WhatsApp | `ShareButtons` |
| `groupPath(groupId)` | Alamat halaman grup yang pendek, misalnya `/g/c6e217fa639e` | `actions.ts`, halaman grup dan edit, `RecentGroups` |
| `idRange(link)` | Kebalikannya: ID terkecil dan terbesar yang cocok dengan link itu | `getGroup` |
| `parseGroups(text)` | Membaca daftar grup dari browser. Data rusak dianggap kosong | `RememberGroup`, `RecentGroups` |
| `addGroup(groups, group)` | Menaruh grup di urutan teratas tanpa dobel, maksimal 20 | `RememberGroup` |

### [`src/app/actions.ts`](../src/app/actions.ts): pintu masuk ke server

Semua fungsi di sini adalah Server Action: ditulis seperti fungsi biasa, dipanggil dari browser, tapi berjalan di server.

| Fungsi | Lanjut ke | Setelah itu |
|---|---|---|
| `createGroup(form)` | `insertGroup` | Pindah ke halaman grup baru |
| `addMember(groupId, form)` | `insertMember` | Halaman grup disegarkan |
| `addExpense(groupId, form)` | `saveExpense` | Halaman grup disegarkan |
| `editExpense(groupId, expenseId, form)` | `saveExpense` dengan `expenseId` | Kembali ke halaman grup |
| `removeExpense(groupId, expenseId)` | `deleteExpense` | Halaman grup disegarkan |
| `markPaid(groupId, transfer)` | `insertPayment` | Halaman grup disegarkan |
| `undoPayment(groupId, paymentId)` | `deletePayment` | Halaman grup disegarkan |

- **Hasilnya selalu sama bentuknya:** pesan error, atau `undefined` kalau berhasil. Karena itu satu `ActionForm` cukup untuk semua formulir.
- **`.bind(null, group.id)`** di halaman mengisi `groupId` duluan, jadi formulir tinggal mengirim isiannya.
- **Kenapa Server Action, bukan API?** Yang memakai cuma web ini sendiri, jadi tidak perlu membuat alamat API dan `fetch` untuk tiap tombol.

### [`src/db/queries.ts`](../src/db/queries.ts): baca dan tulis database

| Fungsi | Buat apa | Hasil |
|---|---|---|
| `getGroup(link, connection?)` | Mengambil semua isi halaman grup, termasuk hitungan utang | Data grup, atau `undefined` |
| `insertGroup(input)` | Menyimpan grup dan anggotanya sekaligus | ID grup baru, atau `undefined` kalau batas hariannya habis |
| `lockGroup(tx, groupId)` | Membuat perubahan lain di grup yang sama menunggu giliran | - |
| `insertMember(groupId, name)` | Menambah satu anggota | `"saved"`, `"duplicate"`, atau `"full"` |
| `saveExpense(groupId, input, expenseId?)` | Menambah pengeluaran, atau mengganti kalau ada `expenseId` | `"saved"`, `"missing"`, atau `"full"` |
| `deleteExpense(groupId, expenseId)` | Menghapus pengeluaran beserta bagiannya | - |
| `insertPayment(groupId, transfer)` | Mencatat utang yang lunas, setelah dicek ulang | `true`, atau `false` kalau utangnya sudah berubah |
| `deletePayment(groupId, paymentId)` | Membatalkan tanda lunas | - |

- **Kenapa `transaction`?** Beberapa perubahan harus berhasil semua atau batal semua. Tanpa itu, bisa ada pengeluaran yang tersimpan tanpa daftar siapa yang ikut.
- **Kenapa `groupId` selalu ikut dicek saat menghapus?** Supaya orang tidak bisa menghapus data grup lain lewat link grupnya sendiri.
- **Kenapa link dicek dengan `idRange` dulu?** Postgres memberi error untuk teks yang bukan UUID. Dengan dicek dulu, link yang salah ketik menampilkan halaman "tidak ditemukan".
- **Kenapa link cuma 12 huruf dan angka?** Supaya pendek waktu dibagikan. Itu bagian depan ID grup, jadi tidak perlu kolom baru: `getGroup` mencari ID yang depannya sama. Link lama yang panjang tetap bisa dibuka, lalu dialihkan ke yang pendek.

### [`src/db/schema.ts`](../src/db/schema.ts): bentuk tabel

| Tabel | Isi |
|---|---|
| `groups` | Grup. 12 huruf dan angka pertama ID-nya jadi link |
| `members` | Anggota. Nama tidak boleh sama dalam satu grup |
| `expenses` | Pengeluaran: untuk apa, berapa, siapa yang bayar |
| `expenseShares` | Siapa yang ikut di satu pengeluaran, dan `weight`-nya |
| `payments` | Utang yang sudah ditandai lunas |

- **Kenapa `expenseShares` tabel sendiri?** Satu pengeluaran bisa dibagi ke banyak orang, dan satu orang ikut banyak pengeluaran.
- **`onDelete: "cascade"`** membuat database sendiri yang menghapus bagiannya saat pengeluaran dihapus.

Setelah file ini diubah, jalankan `npm run db:generate`, lalu nyalakan ulang server.

### [`src/db/client.ts`](../src/db/client.ts) dan [`src/instrumentation.ts`](../src/instrumentation.ts): sambungan database

| Fungsi | Buat apa | Dijalankan |
|---|---|---|
| `connect()` | Memilih database: Postgres kalau `DATABASE_URL` diisi, selain itu PGlite di folder `.pglite` | Sekali, saat `db` pertama kali dipakai |
| `register()` | Memperbarui tabel lokal dari folder `drizzle/` | Oleh Next.js, sekali saat server menyala |

- **Kenapa `db` disimpan di `globalThis`?** Saat `npm run dev`, file dimuat ulang tiap kali diedit. Tanpa itu, sambungan baru terus dibuat, padahal PGlite cuma boleh satu per folder.

### [`src/components/`](../src/components): bagian tampilan

| Komponen | Buat apa | Dipakai di |
|---|---|---|
| `ActionForm` | Mengirim formulir, menampilkan error, mencegah klik dobel, dan bertanya lewat pop up sebelum menghapus | Semua formulir dan tombol simpan |
| `ExpenseForm` | Formulir pengeluaran, untuk menambah dan mengedit | Halaman grup dan halaman edit |
| `Preview` | Menampilkan bagian tiap orang sebelum disimpan | `ExpenseForm` |
| `BackLink` | Tombol "Kembali" di atas halaman | Halaman grup dan halaman edit |
| `ShareButtons` | Tombol WhatsApp dan salin link | Halaman grup |
| `RememberGroup` | Mencatat grup yang dibuka ke browser. Tidak menampilkan apa-apa | Halaman grup |
| `RecentGroups` | Daftar grup yang pernah dibuka | Halaman utama |
| `ExampleReceipt` | Contoh struk, dihitung dengan `settle` asli | Halaman utama |
| `Avatar` | Lingkaran berwarna dengan huruf pertama nama | Halaman grup |

- **Kenapa `ActionForm` memakai `onSubmit`, bukan `<form action>`?** React mengosongkan formulir setelah `action` selesai, termasuk saat hasilnya pesan error. Dengan `onSubmit`, isian baru dikosongkan kalau berhasil.
- **Kenapa pop up-nya memakai `<dialog>`?** Itu bawaan browser, jadi tombol Esc, urutan Tab, dan latar gelapnya sudah diurus tanpa library tambahan.
- **Kenapa ada `unstable_rethrow`?** `redirect()` bekerja dengan melempar error khusus. Error itu harus diteruskan ke Next.js, bukan dianggap gagal menyimpan.
- **Kenapa `"use client"` cuma di beberapa file?** Cuma yang butuh klik, ketikan, atau penyimpanan browser yang dikirim sebagai JavaScript. Sisanya dibuat di server.
- **Kenapa `useSyncExternalStore` di `RecentGroups`?** Daftarnya ada di `localStorage`, dan server tidak punya itu. Hook ini memakai daftar kosong di server, lalu membaca yang asli di browser.

### [`src/app/`](../src/app): halaman

| Komponen | Alamat | File |
|---|---|---|
| `Home` | `/` | [`page.tsx`](../src/app/page.tsx) |
| `GroupPage` | `/g/<id>` | [`g/[id]/page.tsx`](../src/app/g/%5Bid%5D/page.tsx) |
| `EditExpensePage` | `/g/<id>/edit/<expenseId>` | [`g/[id]/edit/[expenseId]/page.tsx`](../src/app/g/%5Bid%5D/edit/%5BexpenseId%5D/page.tsx) |
| `NotFound` | Link yang salah | [`not-found.tsx`](../src/app/not-found.tsx) |
| `RootLayout` | Membungkus semua halaman: font dan judul | [`layout.tsx`](../src/app/layout.tsx) |

Nama folder menentukan alamatnya. `[id]` berarti bagian itu berubah-ubah. Warna, struk, dan animasi ada di [`globals.css`](../src/app/globals.css).

## Kenapa memakai alat ini

| Alat | Alasannya |
|---|---|
| Next.js | Tampilan dan backend dalam satu project dan satu bahasa |
| TypeScript | Salah tipe ketahuan sebelum aplikasi dijalankan |
| PostgreSQL | Datanya saling berhubungan, dan perlu transaksi serta kunci supaya uang tidak salah catat |
| PGlite | Postgres tanpa memasang apa pun, jadi query di laptop dan online sama |
| Drizzle | Query mirip SQL tapi tipenya ikut diperiksa, dan migrasinya dibuat otomatis |
| Zod | Aturan input ditulis sekali, dipakai di browser dan server |
| Vitest | Menjalankan test TypeScript tanpa banyak pengaturan |

Mau mengubah atau menambah sesuatu? Lanjut ke [Panduan mengembangkan](mengembangkan.md).
