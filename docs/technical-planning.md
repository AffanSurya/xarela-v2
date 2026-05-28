# Technical Planning - GitHub Issues (Ordered)

Target audience: junior programmer or low-cost AI executor.
Scope: xarela-v2 (Next.js Fullstack Monorepo).
Order: setup -> database -> auth -> core services -> ui -> advanced features.

Catatan: Setiap issue di bawah ini berisi spesifikasi kebutuhan dan tahapan implementasi langkah demi langkah secara mendetail. Karena proyek ini mengadopsi ekosistem modern Next.js, arsitektur utamanya menggunakan **Server Actions** dan **React Server Components** sebagai pengganti REST API konvensional untuk internal.

## Server Actions Style (Global)

- Semua operasi mutasi data menggunakan Server Actions (diberi tanda `"use server"` di awal file/fungsi).
- Parameter input wajib divalidasi menggunakan library `zod` di sisi server sebelum menyentuh database.
- Return type standar untuk Server Actions:
```typescript
type ActionResponse<T> = 
  | { success: true; data?: T }
  | { success: false; error: { code: string; message: string; fields?: Record<string, string> } };
```
- Path segments untuk eksternal API/Route Handlers (seperti webhook atau cron): `/api/v1/...` (kebab-case).
- Penanganan Tanggal: selalu simpan sebagai UTC Timestamp atau format ISO 8601 di database.

---

## Issue 01 - Fullstack Repo Bootstrap

- Repo: xarela-v2
- Title: Initialize Next.js 15 project structure with Tailwind and shadcn/ui

### Spesifikasi Kebutuhan

#### 1. Inisialisasi Proyek
- Menggunakan kerangka kerja Next.js 15 (App Router).
- Diwajibkan memakai TypeScript untuk semua file (`.ts` / `.tsx`).
- Styling berbasis Tailwind CSS.

#### 2. UI Framework
- Konfigurasi `shadcn/ui` harus diinisialisasi agar komponen antarmuka dapat di-generate otomatis.
- Proyek mendukung Dark Mode (menggunakan `next-themes`).

#### 3. Struktur Folder Terorganisir
- Semua kode logis berada di dalam folder `src/`.
- Folder esensial: `src/app`, `src/components`, `src/lib`, `src/actions`, dan `src/db`.

### Tahapan Implementasi (Langkah demi Langkah)

1. Jalankan inisialisasi awal Next.js dengan flag lengkap: TypeScript, Tailwind, ESLint, dan App Router. Gunakan opsi alias impor (`@/*`).
2. Bersihkan styling bawaan di file `src/app/globals.css`, hanya tinggalkan direktif `@tailwind`.
3. Jalankan `npx shadcn-ui@latest init` dan konfigurasikan style default serta warna dominan (*slate/zinc*).
4. Install library tema `next-themes`. Buat `ThemeProvider` dan bungkus children pada file `src/app/layout.tsx`.
5. Siapkan struktur folder seperti `src/actions` (kosong) dan `src/db` (kosong).
6. Verifikasi via `npm run dev` untuk memastikan tidak ada error saat kompilasi.

### Acceptance Criteria
- Halaman awal me-render dengan sukses di browser.
- Alias impor `@/components` dan lainnya berfungsi.
- Toggle dark mode/light mode berhasil diterapkan di layout.

---

## Issue 02 - Database Setup and Drizzle ORM

- Repo: xarela-v2
- Title: Set up PostgreSQL database and Drizzle ORM

### Spesifikasi Kebutuhan

#### 1. Koneksi Database
- Aplikasi terkoneksi ke PostgreSQL.
- Menggunakan `drizzle-orm` untuk query tipe-aman.

#### 2. Skema Autentikasi
- Harus tersedia skema bawaan untuk manajemen pengguna sesuai standar Auth.js (tabel: `users`, `accounts`, `sessions`).

#### 3. Eksekusi Migrasi
- Menggunakan `drizzle-kit` untuk melakukan push ke skema database secara langsung.

### Tahapan Implementasi (Langkah demi Langkah)

1. Tambahkan dependencies: `drizzle-orm`, `pg`, `drizzle-kit`, dan `@types/pg`.
2. Buat file koneksi database `src/db/index.ts` yang membaca string koneksi dari environment variabel `DATABASE_URL`.
3. Buat file `src/db/schema.ts` dan definisikan skema tabel Auth.js secara presisi (referensi: dokumentasi Drizzle Adapter).
4. Tambahkan konfigurasi `drizzle.config.ts` di *root* proyek.
5. Daftarkan skrip pada `package.json`: `"db:generate": "drizzle-kit generate"` dan `"db:push": "drizzle-kit push"`.
6. Eksekusi migrasi ke PostgreSQL lokal dan verifikasi pembentukan tabel.

### Acceptance Criteria
- Perintah `npm run db:push` berhasil diselesaikan tanpa error.
- Tabel `users` beserta kolom turunannya terdaftar di database PostgreSQL.

---

## Issue 03 - Authentication Configuration (Auth.js)

- Repo: xarela-v2
- Title: Implement Auth.js with Google OAuth and Credentials

### Spesifikasi Kebutuhan

#### 1. Dukungan Provider
- Otentikasi menggunakan akun Google (OAuth).
- Otentikasi menggunakan pendaftaran Email/Password (Credentials).

#### 2. Integrasi Database
- Menggunakan `@auth/drizzle-adapter` agar sesi OAuth tersimpan langsung ke PostgreSQL.

#### 3. Proteksi Akses
- Halaman internal (contoh: `/dashboard`) tidak dapat diakses tanpa login.

### Tahapan Implementasi (Langkah demi Langkah)

1. Install package `next-auth@beta` (Auth.js versi 5) dan `bcryptjs`.
2. Buat file konfigurasi sentral `src/auth.ts`.
3. Definisikan provider Google dan Credentials. Untuk Credentials, buat fungsi `authorize()` yang mencocokkan hash password di DB dengan menggunakan *bcrypt compare*.
4. Konfigurasikan DrizzleAdapter untuk menyimpan profil OAuth secara persisten.
5. Buat Route Handler di `src/app/api/auth/[...nextauth]/route.ts`.
6. Terapkan Middleware di `src/middleware.ts` untuk mem-blok *guest user* agar diarahkan ke halaman `/login`.

### Acceptance Criteria
- Fungsi *login* dengan email palsu (mock) gagal jika kredensial salah, sukses jika benar.
- *Redirection* berfungsi otomatis jika user yang belum *login* mengakses `/dashboard`.

---

## Issue 04 - Core Financial Schema (Wallet, Category, Transaction)

- Repo: xarela-v2
- Title: Create database schema for core cash flow

### Spesifikasi Kebutuhan

#### 1. Tabel Wallets (Dompet)
- Kolom: `id`, `user_id`, `name`, `balance` (numeric/decimal), `is_default` (boolean), `created_at`.

#### 2. Tabel Categories (Kategori)
- Kolom: `id`, `user_id` (opsional untuk *default global*), `name`, `type` (Enum: INCOME, EXPENSE), `icon`.

#### 3. Tabel Transactions (Transaksi)
- Kolom: `id`, `wallet_id`, `category_id`, `amount`, `type`, `description`, `date`, `created_at`.
- *Constraint*: Saldo/`amount` tidak boleh negatif.

### Tahapan Implementasi (Langkah demi Langkah)

1. Tambahkan definisi tabel `wallets`, `categories`, dan `transactions` ke dalam file `src/db/schema.ts`.
2. Set aturan *Foreign Key* ke tabel `users` (Cascade Delete).
3. Buat definisi relasi (`relations`) untuk kemudahan pengambilan data terhubung (misal, memanggil transaksi sekaligus mendapatkan nama kategorinya).
4. Jalankan perintah migrasi `db:push`.

### Acceptance Criteria
- Tabel keuangan berhasil dipush ke database.
- Tipe objek (contoh: `SelectTransaction`) tersedia dan dapat di-*import* di dalam TypeScript.

---

## Issue 05 - Server Actions: Wallet & Transactions

- Repo: xarela-v2
- Title: Implement Server Actions for CRUD Cash Flow

### Spesifikasi Kebutuhan

#### 1. Validasi Input Keras
- Validasi form pengisian di backend memakai `zod`. `amount` wajib bertipe *positive number*.

#### 2. Transaksional Database (ACID)
- Saat menambah transaksi `EXPENSE`, sistem harus **mengurangi** nilai di `wallets.balance`.
- Keduanya (insert transaksi & update dompet) wajib dibungkus dalam metode `db.transaction()` agar jika satu gagal, maka di-*rollback* total.

#### 3. Cache Invalidation
- Mengupdate UI secara reaktif tanpa *page reload*.

### Tahapan Implementasi (Langkah demi Langkah)

1. Buat file `src/actions/transaction.ts` yang berisi `zod` schema: `CreateTransactionSchema`.
2. Implementasikan `createTransactionAction(data)`.
3. Verifikasi ketersediaan session melalui `auth()`.
4. Buka blokir `db.transaction(async (tx) => { ... })`.
5. Insert data ke tabel `transactions`.
6. Eksekusi query `UPDATE` ke tabel `wallets` untuk menyesuaikan sisa uang.
7. Akhiri fungsi dengan pemanggilan `revalidatePath('/dashboard')` untuk membersihkan *cache* Route Next.js.
8. Kembalikan response json status `success: true`.

### Acceptance Criteria
- Penambahan pengeluaran Rp50.000 otomatis mengubah saldo akhir pada database dompet bersangkutan.
- Operasi gagal akan mengembalikan pesan error `zod` ke antarmuka pengguna tanpa memutus aplikasi.

---

## Issue 06 - Smart Balance Adjustment Action

- Repo: xarela-v2
- Title: Implement AI-like one-click reconciliation

### Spesifikasi Kebutuhan

#### 1. Rekonsiliasi Otomatis
- Input utama adalah `actual_balance` (uang sesungguhnya di kantong user).
- Sistem membandingkannya dengan `recorded_balance` dan membuat log "penyesuaian" sendiri.

### Tahapan Implementasi (Langkah demi Langkah)

1. Tulis fungsi baru di `src/actions/wallet.ts` dengan nama `adjustWalletBalance(walletId, actualBalance)`.
2. Lakukan *SELECT* untuk mendapatkan saldo yang tercatat di database.
3. Hitung rumus: `difference = actualBalance - recordedBalance`. Jika selisihnya `0`, lewati eksekusi.
4. Tentukan tipe transaksi: Jika negatif, tipe = `EXPENSE`. Jika positif, tipe = `INCOME`.
5. Buat transaksi baru dengan label/kategori "Penyesuaian Saldo".
6. Langsung timpakan nilai pada `wallets.balance` menjadi `actualBalance`.
7. Bungkus instruksi no 4, 5, dan 6 dalam satu `db.transaction()`.
8. Panggil `revalidatePath`.

### Acceptance Criteria
- Jika saldo tercatat Rp100.000 dan *actual_balance* diketik Rp90.000, sistem merekam transaksi pengeluaran baru bernama "Penyesuaian" senilai Rp10.000.
- Saldo dompet berubah persis ke nominal Rp90.000.

---

## Issue 07 - Subscriptions Auto-Pay (Cron Setup)

- Repo: xarela-v2
- Title: Auto-pay subscription rollover via external cron

### Spesifikasi Kebutuhan

#### 1. Model Langganan
- Tabel `subscriptions` mencakup parameter harga jatuh tempo dan siklus penagihan.

#### 2. Vercel Cron Endpoint
- URL rahasia `/api/cron/process-subscriptions` untuk dieksekusi *scheduler* tanpa interaksi user.

### Tahapan Implementasi (Langkah demi Langkah)

1. Tambahkan tabel `subscriptions` ke *schema.ts* yang menampung kolom `next_billing_date` dan `amount`. Jalankan push ke database.
2. Buat direktori Route Handler `src/app/api/cron/process-subscriptions/route.ts`.
3. Lindungi endpoint dengan memastikan `Authorization: Bearer <CRON_SECRET>` valid (variabel env dari Vercel).
4. Buat query pencarian ke tabel langganan di mana kondisinya `next_billing_date <= NOW()`.
5. Iterasi semua hasil; masukkan transaksi tagihan (EXPENSE) satu per satu dan mundurkan tanggal penagihan langganan sebanyak +1 bulan.
6. Kembalikan respons `{ status: "ok", processedCount: x }`.

### Acceptance Criteria
- Request yang tidak mengirim otorisasi valid segera ditolak (status 401).
- Eksekusi sukses men-generate tagihan dan saldo pengguna berkurang secara asinkron tanpa login sama sekali.
