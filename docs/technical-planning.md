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

#### 3. Struktur Folder & Aset Visual
- Semua kode logis berada di dalam folder `src/`.
- Folder esensial: `src/app`, `src/components`, `src/lib`, `src/actions`, dan `src/db`.
- **PENTING (Aset Visual):** Agen harus meminta *user* memberikan gambar Logo Xarela Transparan dan Avatar Profil yang telah disiapkan, lalu menyimpannya di folder `public/assets/`.

### Tahapan Implementasi (Langkah demi Langkah)

1. Jalankan inisialisasi awal Next.js dengan flag lengkap: TypeScript, Tailwind, ESLint, dan App Router. Gunakan opsi alias impor (`@/*`).
2. Bersihkan styling bawaan di file `src/app/globals.css`, hanya tinggalkan direktif `@tailwind`.
3. Jalankan `npx shadcn-ui@latest init` dan konfigurasikan style default serta warna dominan (*slate/zinc*).
4. Install library tema `next-themes`. Buat `ThemeProvider` dan bungkus children pada file `src/app/layout.tsx`.
5. Siapkan struktur folder seperti `src/actions` dan `src/db`. Buat juga folder `public/assets/` dan simpan file logo transparan serta avatar profil dari user.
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
- **Catatan Penting Caching:** Pastikan data harga kripto dan saldo bersifat dinamis. Matikan caching Next.js yang agresif dengan menambahkan `export const dynamic = 'force-dynamic'` pada route atau page yang menampilkan data tersebut.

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

## Issue 07 - Subscriptions Auto-Pay (Background Jobs)

- Repo: xarela-v2
- Title: Auto-pay subscription rollover via Inngest/Trigger.dev

### Spesifikasi Kebutuhan

#### 1. Model Langganan
- Tabel `subscriptions` mencakup parameter harga jatuh tempo dan siklus penagihan.

#### 2. Background Job Engine
- Karena Next.js tidak memiliki cron bawaan yang andal untuk proses panjang, gunakan **Inngest** atau **Trigger.dev** untuk mengurus *background jobs* otomatis (seperti auto-pay & sinkronisasi kripto).

### Tahapan Implementasi (Langkah demi Langkah)

1. Tambahkan tabel `subscriptions` ke *schema.ts* yang menampung kolom `next_billing_date` dan `amount`. Jalankan push ke database.
2. Inisialisasi library Inngest atau Trigger.dev di proyek Next.js.
3. Buat fungsi *background job* yang terjadwal (*cron schedule*) untuk memproses langganan.
4. Di dalam job, buat query pencarian ke tabel langganan di mana kondisinya `next_billing_date <= NOW()`.
5. Iterasi semua hasil; masukkan transaksi tagihan (EXPENSE) satu per satu dan mundurkan tanggal penagihan langganan sebanyak +1 bulan.
6. Kembalikan log sukses agar dapat dipantau di dashboard Inngest/Trigger.dev.

### Acceptance Criteria
- Eksekusi sukses men-generate tagihan dan saldo pengguna berkurang secara asinkron.
- Job dapat berjalan melebihi batas *timeout* standar fungsi serverless (Vercel) tanpa terputus.

---

## Issue 08 - Main Dashboard Layout & Bento Grid Structure

- Repo: xarela-v2
- Title: Implement Main Dashboard Layout with Bento Grid Design

### Spesifikasi Kebutuhan

#### 1. Arsitektur Halaman
- Buat layout utama untuk `/dashboard` yang diakses setelah user login.
- Menggunakan pola **Bento Grid Layout** seperti yang didefinisikan pada referensi desain.

#### 2. Visual & Tema
- Terapkan **Dark Mode** secara default dengan background `zinc-950`.
- Kontainer modul (Bento Box) menggunakan background `zinc-900` dengan border tipis transparan (`border-white/10`).
- Pastikan font (Geist/Inter) telah terkonfigurasi dengan benar untuk metrik angka.

### Tahapan Implementasi (Langkah demi Langkah)

1. Buat file layout baru `src/app/(dashboard)/layout.tsx` yang memuat Sidebar/Navbar navigasi.
2. Buat file `src/app/(dashboard)/page.tsx` untuk menyusun kerangka grid (gunakan utility Tailwind grid, misalnya `grid-cols-1 md:grid-cols-3 lg:grid-cols-4`).
3. Buat komponen reusable `BentoCard` di `src/components/shared/BentoCard.tsx` yang membungkus konten dengan style `bg-zinc-900 rounded-xl border border-white/10 p-4`.
4. Ingat untuk me-*mention* `@[docs/frontend-design-guidelines.md]` di prompt agar agen menggunakan palet warna yang presisi.
5. **PENTING (Aset Visual):** Pasang Logo Xarela transparan (dari `public/assets/logo.png`) di pojok kiri atas *navbar*, dan pasang Avatar Pengguna bergaris neon di menu profil pojok kanan atas.

### Acceptance Criteria
- Halaman dashboard merender Bento Grid dengan sempurna secara responsif (mobile, tablet, desktop).
- Tidak ada bayangan (*drop shadow*) berat; tampilan flat, clean, dan dark sesuai desain.

---

## Issue 09 - Wallet Balance Card & Transaction History UI

- Repo: xarela-v2
- Title: Build Wallet Balance Card and Transaction List Components

### Spesifikasi Kebutuhan

#### 1. Saldo Utama (Wallet Balance)
- Komponen yang menampilkan total saldo saat ini.
- Memiliki tombol interaktif "Adjust Balance" (warna sekunder/aksen, misal `blue-500`) yang membuka modal *Smart Balance Adjustment*.

#### 2. Riwayat Transaksi (Transaction History)
- Daftar bergulir yang menampilkan transaksi terbaru.
- Menggunakan skema fungsional: teks nominal hijau (`emerald-500`) untuk INCOME dan merah (`rose-500`) untuk EXPENSE.

### Tahapan Implementasi (Langkah demi Langkah)

1. Generate komponen `Button`, `Dialog/Modal`, dan `Table` dari shadcn/ui.
2. Buat komponen `BalanceCard.tsx` dan hubungkan dengan aksi penyesuaian saldo.
3. Buat komponen `TransactionList.tsx` untuk menampilkan daftar transaksi menggunakan tabel atau list HTML sederhana dengan tipografi yang sejajar.
4. Terapkan warna fungsional sesuai nilai tipe transaksi.
5. **PENTING (Aset Visual):** Terapkan *Background Texture* ombak neon hijau-biru (dari user) sebagai latar belakang transparan/samar di dalam `BalanceCard.tsx` agar terlihat sangat premium.

### Acceptance Criteria
- Angka pada saldo dan riwayat transaksi terbaca rapi, rata, dan presisi.
- Warna hijau/merah tampil sesuai tipe pengeluaran atau pemasukan.

---

## Issue 10 - Tremor Charts for Cash Flow & Net Worth Analysis

- Repo: xarela-v2
- Title: Integrate Tremor Charts for Financial Analytics

### Spesifikasi Kebutuhan

#### 1. Grafik Analitik
- Menampilkan grafik tren harga/saldo (Net Worth) menggunakan komponen `LineChart` dari Tremor.
- Menampilkan grafik pengeluaran bulanan menggunakan `BarChart` dari Tremor.

#### 2. Interaktivitas
- Grafik harus mendukung efek *hover* yang menunjukkan detail angka pada titik tertentu.
- Sinkronisasi dengan *Dark Mode* bawaan Tremor agar serasi dengan *background* `zinc-950`.

### Tahapan Implementasi (Langkah demi Langkah)

1. Install pustaka `tremor` sesuai dokumentasinya di Next.js App Router.
2. Buat komponen `NetWorthChart.tsx` menggunakan `LineChart`.
3. Buat komponen `ExpenseBarChart.tsx` menggunakan `BarChart`.
4. Letakkan komponen-komponen ini di dalam `BentoCard` pada halaman `/dashboard`.

### Acceptance Criteria
- Grafik dapat dirender tanpa error hidrasi (hydration error) di sisi klien.
- Tampilan grafik terlihat premium dan membaur dengan latar gelap antarmuka.

---

## Issue 11 - Subscriptions Monitor & Budget Tracker UI

- Repo: xarela-v2
- Title: Create Subscriptions Monitor and Budget Tracker UI

### Spesifikasi Kebutuhan

#### 1. Pemantau Langganan
- Daftar layanan berlangganan (contoh: Netflix, Spotify) beserta tanggal jatuh tempo.

#### 2. Tracker Anggaran (Budget)
- Menggunakan komponen visual seperti `ProgressBar` (dari Tremor atau shadcn/ui) untuk menunjukkan seberapa dekat pengeluaran dengan limit bulanan.
- Jika mendekati limit atau melebihi (over-budget), ubah warna indikator menjadi `rose-500`.

### Tahapan Implementasi (Langkah demi Langkah)

1. Generate komponen `Progress` dari shadcn/ui atau gunakan bawaan Tremor.
2. Buat komponen `SubscriptionList.tsx` untuk menampilkan daftar jatuh tempo terdekat.
3. Buat komponen `BudgetTracker.tsx` dengan bar indikator warna dinamis (Hijau aman, Kuning waspada, Merah bahaya).
4. Integrasikan ke dalam grid dashboard utama.

### Acceptance Criteria
- Progress bar anggaran menunjukkan indikator warna yang benar sesuai persentase pengeluaran.
- Komponen tersusun rapi di dalam sistem Bento Grid tanpa tumpang tindih.

---

## Issue 12 - AI Financial Assistant (Natural Language Insights)

- Repo: xarela-v2
- Title: Integrate AI Assistant for Financial Insights

### Spesifikasi Kebutuhan

#### 1. AI Integration
- Menggunakan OpenAI API atau Google Gemini API via Next.js Route Handlers.
- Fitur chat interaktif di dalam *dashboard* bagi user untuk menanyakan analisis pengeluaran (misal: "Apakah pengeluaran saya bulan ini wajar?").

#### 2. Context-Aware AI
- AI harus diberi konteks data transaksi user secara anonim/terfilter, agar AI dapat merangkum metrik pengeluaran dengan relevan.

### Tahapan Implementasi (Langkah demi Langkah)

1. Pasang library `ai` (Vercel AI SDK) dan provider AI (misal `@ai-sdk/openai` atau `@ai-sdk/google`).
2. Buat endpoint khusus `src/app/api/chat/route.ts` yang mampu membaca riwayat transaksi user dari database melalui *Server Actions/Drizzle*.
3. Implementasikan antarmuka chat (input & response box) di dalam Bento Grid menggunakan `shadcn/ui`.
4. Render *stream* respon teks dari AI secara *real-time*.

### Acceptance Criteria
- User dapat mengetik pertanyaan finansial dan mendapatkan jawaban yang relevan berdasarkan saldo dan histori pengeluaran aktual mereka.
- Proses merender jawaban berlangsung mulus dan *streaming*.

---

## Issue 13 - Progressive Web App (PWA) Configuration

- Repo: xarela-v2
- Title: Enable PWA and Mobile Installation

### Spesifikasi Kebutuhan

#### 1. PWA Setup
- Xarela harus dapat diinstal di *home screen* smartphone (Android/iOS) selayaknya aplikasi *native*.
- Menyediakan file `manifest.json` dan *service worker* untuk pengalaman *offline-ready* yang basic.

### Tahapan Implementasi (Langkah demi Langkah)

1. Pasang package plugin PWA (seperti `@ducanh2912/next-pwa` yang kompatibel dengan App Router).
2. Konfigurasi `next.config.mjs` untuk membungkus sistem build dengan *plugin* PWA.
3. Buat dan siapkan *icons* dengan berbagai ukuran (192x192, 512x512) di folder `public/`.
4. Buat file `manifest.json` yang mendeskripsikan nama aplikasi, tema (*dark/zinc-950*), dan orientasi layar.
5. **PENTING (Aset Visual):** Gunakan Ikon Aplikasi berlatar gelap yang telah disiapkan *user* sebagai ikon utama instalasi PWA di file *manifest*.

### Acceptance Criteria
- Browser mengenali web sebagai PWA dan memunculkan prompt "Add to Home Screen".
- Saat diluncurkan dari *home screen* di mobile, aplikasi berjalan *full-screen* tanpa UI browser bawaan.

---

## Issue 14 - End-to-End (E2E) Testing

- Repo: xarela-v2
- Title: Setup E2E Testing with Playwright

### Spesifikasi Kebutuhan

#### 1. Automated Testing Framework
- Menjamin stabilitas fitur inti (Login, Tambah Transaksi, *Adjust Balance*) dari regresi bug.
- Pengujian dilakukan dengan mensimulasikan klik dan input user di browser asli secara otomatis.

### Tahapan Implementasi (Langkah demi Langkah)

1. Instalasi **Playwright** (`npm init playwright@latest`) di dalam monorepo.
2. Buat direktori pengujian `tests/e2e/`.
3. Tulis *test case* `auth.spec.ts` untuk memastikan login credentials berhasil mengarahkan user ke `/dashboard`.
4. Tulis *test case* `transaction.spec.ts` untuk mensimulasikan penambahan *Expense* dan mengecek apakah angka di *Wallet Balance* berkurang.
5. Jalankan `npx playwright test` untuk memverifikasi.

### Acceptance Criteria
- Seluruh pengujian inti lulus tanpa error.
- Proses pengujian tidak merusak database produksi (menggunakan environment test atau mock data).

---

## Issue 15 - CI/CD Pipeline & Production Monitoring

- Repo: xarela-v2
- Title: Configure GitHub Actions CI/CD and Sentry

### Spesifikasi Kebutuhan

#### 1. CI/CD Workflow
- Otomatisasi pengujian dan linting setiap kali ada Pull Request atau Push ke branch `main`.

#### 2. Error Tracking
- Menangkap error *runtime* di *production* agar developer dapat memperbaiki masalah tanpa harus dikomplain pengguna.

### Tahapan Implementasi (Langkah demi Langkah)

1. Buat folder `.github/workflows/` dan tambahkan file `main.yml` untuk GitHub Actions.
2. Konfigurasikan file yaml tersebut agar menjalankan `npm run lint`, pengecekan TypeScript `tsc`, dan *E2E testing*.
3. Buka akun Sentry, buat proyek Next.js, dan ikuti instruksi instalasi (`npx @sentry/wizard@latest -i nextjs`).
4. Pastikan variabel lingkungan (env) diletakkan di GitHub Secrets dan Vercel Dashboard.

### Acceptance Criteria
- Status cek (*green checkmark*) muncul di GitHub Pull Request bila kode bersih dari bug.
- Jika ada komponen UI yang melempar error di versi *production*, log error dan *stack trace* terekam secara utuh di dashboard Sentry.
