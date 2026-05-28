# 🏗 System Architecture Document: Xarela v2

## 1. High-Level Architecture (Arsitektur Tingkat Tinggi)

Xarela v2 mengadopsi arsitektur **Monolith Modern / Serverless Fullstack** menggunakan **Next.js 15**. Hal ini memungkinkan satu repositori (monorepo) menangani Frontend (UI) sekaligus Backend (API & Server Logic) tanpa perlu memisahkan service. Pendekatan ini mempercepat siklus pengembangan dan menyederhanakan *deployment*.

```mermaid
graph TD
    Client[Client / Browser / Mobile Web]
    Vercel[Vercel Serverless Platform]
    NextJS[Next.js App Router]
    ServerActions[Next.js Server Actions]
    Auth[Auth.js / NextAuth]
    Drizzle[Drizzle ORM]
    DB[(PostgreSQL Database)]

    Client <-->|HTTPS| Vercel
    Vercel --> NextJS
    NextJS -->|Client Components| Client
    NextJS <--> Auth
    NextJS --> ServerActions
    ServerActions <--> Drizzle
    Drizzle <-->|TCP/Connection Pooling| DB
```

### Komponen Utama:
1. **Client**: Aplikasi di-render di browser (React 19 Client Components) untuk UI interaktif, animasi, dan *state management* lokal.
2. **Next.js App (Server)**: Merender *React Server Components* secara dinamis di server, menghemat ukuran *bundle JavaScript* di sisi *client*.
3. **Server Actions**: Menggantikan REST API tradisional. Frontend memanggil fungsi backend secara langsung untuk mutasi data (Create, Update, Delete) tanpa memerlukan `fetch` ke endpoint terpisah.
4. **Auth.js**: Menangani sistem sesi, JWT, OAuth (Google), dan integrasi keamanan langsung di sisi server.
5. **Drizzle ORM & PostgreSQL**: Database relasional untuk menjamin integritas finansial (ACID compliance) dengan ORM tipe-aman (TypeScript), memberikan auto-complete skema pada saat penulisan kode.

---

## 2. Struktur Direktori (Directory Architecture)

Proyek ini akan diorganisasikan dengan prinsip **Feature-based & Modularity** di dalam folder `src`:

```text
xarela-v2/
├── public/                 # Aset statis (gambar, favicon)
├── src/
│   ├── actions/            # (Backend) Server Actions (Transaksi, Auth, Budget, dll.)
│   ├── app/                # (Frontend) Next.js App Router
│   │   ├── (auth)/         # Grup routing untuk login/register (Route Protection)
│   │   ├── (dashboard)/    # Grup routing utama setelah login
│   │   │   ├── budget/
│   │   │   ├── subscriptions/
│   │   │   └── wallet/
│   │   ├── api/            # Route handlers untuk webhook eksternal / cron job
│   │   ├── layout.tsx      # Root layout (Provider otentikasi, font, metadata)
│   │   └── page.tsx        # Landing Page
│   ├── components/         # Komponen React (Reusable)
│   │   ├── ui/             # Komponen dasar shadcn/ui (Button, Input, Card)
│   │   └── shared/         # Komponen kompleks gabungan (TransactionModal, Chart)
│   ├── db/                 # (Database) Konfigurasi Drizzle & PostgreSQL
│   │   ├── schema.ts       # Definisi tabel (Users, Transactions, dll)
│   │   ├── migrate.ts      # Script migrasi skema database
│   │   └── index.ts        # Instance database utama
│   ├── lib/                # (Utils) Fungsi utility, format uang (Rupiah), kalkulator
│   └── types/              # (Types) Global TypeScript definitions / Interface
├── drizzle.config.ts       # Konfigurasi Drizzle Kit
├── tailwind.config.ts      # Konfigurasi Styling Tailwind
└── middleware.ts           # Route protection (cek status login global)
```

---

## 3. Data Flow (Alur Data)

Contoh alur data saat pengguna **Menambahkan Transaksi Pengeluaran**:

1. **User (Client)**: Mengisi form "Beli Kopi Rp25.000" di UI antarmuka (Client Component).
2. **Validasi Lokal**: Menjalankan validasi form menggunakan `zod` dan `react-hook-form` secara *real-time* di browser.
3. **Server Action Invocation**: Memanggil fungsi `createTransactionAction(data)` di *background*.
4. **Server Action (Backend)**:
   - Memverifikasi *session* melalui Auth.js (memastikan user yang request valid).
   - Memvalidasi ulang *payload* di sisi server menggunakan *schema* `zod` yang sama (menjamin keamanan dari manipulasi).
   - Menjalankan instruksi database via **Drizzle ORM**:
     - Membuka `db.transaction()` (Database Transaction).
     - Menjalankan `INSERT` ke tabel `transactions`.
     - Menjalankan `UPDATE` saldo di tabel `wallets` (mengurangi Rp25.000).
     - *Commit* transaksi. (Jika ada yang gagal, otomatis di-*rollback*).
5. **Revalidation**: Server Action memanggil `revalidatePath('/dashboard')` untuk membersihkan *cache* rute.
6. **UI Update**: Halaman langsung diperbarui dengan saldo yang baru tanpa perlu di-*refresh* manual.

---

## 4. Gambaran Skema Database (Entity Relationship)

Sistem finansial membutuhkan integritas data yang sangat ketat. Skema akan diimplementasikan pada `schema.ts`:

- **Users**: Menyimpan profil pengguna.
- **Accounts & Sessions**: Standar Auth.js untuk manajemen login sosial OAuth.
- **Wallets (Dompet)**: Entitas tempat penyimpanan saldo. (Satu pengguna bisa punya banyak: Dompet Tunai, Rekening BCA, Dompet Bersama).
- **Categories (Kategori)**: Klasifikasi transaksi (Makanan, Gaji). Terdapat tipe bawaan (*default*) dan bisa dikustomisasi (*custom*).
- **Transactions (Transaksi)**: Tabel operasional arus kas.
  - Tipe transaksi: `INCOME` (Pemasukan), `EXPENSE` (Pengeluaran), `TRANSFER` (Pindah dana antar dompet), `ADJUSTMENT` (Penyesuaian AI).
- **Budgets (Anggaran)**: Menyimpan target batas limit pengeluaran bulanan per kategori.
- **Subscriptions (Langganan)**: Mencatat tagihan berulang, siklus (Bulanan/Tahunan), dan tanggal jatuh tempo berikutnya.
- **Debts (Utang-Piutang)**: Manajemen dana dipinjamkan, terelasi dengan tabel *Transactions* untuk pencatatan cicilan/pengembalian otomatis.

---

## 5. Infrastruktur & Deployment

Arsitektur infrastruktur dirancang berbasis *Serverless* agar dapat terskala otomatis menyesuaikan trafik dan bebas perawatan server manual (*Zero Maintenance*).

1. **Hosting Aplikasi & Edge Network**: **Vercel**
   - Menangani *Server Components*, CDN aset statis, dan eksekusi *Server Actions*.
   - **Vercel Edge Middleware** akan digunakan untuk mengecek kredensial pengguna secara ultra-cepat sebelum mereka dapat memuat halaman *dashboard*.
2. **Hosting Database (PostgreSQL)**: **Supabase** / **Neon.tech**
   - Menyediakan fitur *Connection Pooling* bawaan (pgBouncer). Hal ini sangat krusial karena *Serverless Functions* di Vercel bisa membuka koneksi berulang kali. Tanpa *pooling*, database bisa kolaps akibat kehabisan kuota koneksi.
3. **Background Jobs (Otomatisasi Tagihan)**: **Vercel Cron Jobs**
   - Vercel akan secara otomatis menembak endpoint (misalnya `/api/cron/process-subscriptions`) setiap pukul 00:00 untuk melakukan pemotongan tagihan langganan otomatis.
4. **Storage (Masa Depan untuk OCR Struk)**: **Vercel Blob** atau **Supabase Storage**.

---

## 6. Mengatasi Kelemahan Next.js

Meskipun Next.js sangat kuat untuk fullstack, ada beberapa batasan bawaan yang harus diatasi dengan pedoman khusus:

### 1. Masalah Background Jobs (Auto-pay & Sinkronisasi Kripto)
- **Masalah:** Next.js tidak memiliki fitur Cron/Queue Background Jobs internal yang sekuat framework seperti Laravel. Proses yang berjalan lama atau di latar belakang (seperti tagihan otomatis) bisa terputus (timeout) pada lingkungan serverless.
- **Solusi AI & Infrastruktur:** Saat memberikan prompt kepada agen, secara eksplisit instruksikan: *"Gunakan Inngest atau Trigger.dev untuk mengurus background jobs otomatis di Next.js"*. Agen AI akan mengkonfigurasi boilerplate dan workflow engine ini dengan seketika, memungkinkan eksekusi job yang andal dan terjadwal di luar siklus request/response.

### 2. Masalah Caching yang Terlalu Agresif (Ribet)
- **Masalah:** Next.js App Router (secara default) menerapkan sistem caching yang sangat agresif. Hal ini bisa menyebabkan data yang sangat fluktuatif seperti saldo dompet (wallet balance) dan harga kripto (crypto prices) menampilkan angka lama (stale data).
- **Solusi AI & Infrastruktur:** Agen AI modern sudah memahami kelemahan ini. Kamu cukup mengingatkan di dalam instruksi/issue: *"Pastikan data harga kripto dan saldo bersifat dinamis, matikan caching"*. Agen akan secara otomatis menambahkan direktif seperti `export const dynamic = 'force-dynamic'` atau konfigurasi `revalidate` pada route handler/page yang membutuhkan pembaruan real-time.
