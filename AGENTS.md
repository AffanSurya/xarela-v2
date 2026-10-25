# 🤖 AGENTS.md — Panduan Kerja & Aturan Mutlak AI Agent (Xarela V2)

> [!IMPORTANT]
> **ATURAN WAJIB PALING PERTAMA:**
> **BACA SELURUH DOKUMEN DI FOLDER `docs/` TERLEBIH DAHULU SEBELUM MENGERJAKAN ATAU MENGUBAH UI.**
> Semua agen AI (Antigravity, Claude, Cursor, Copilot, dsb.) wajib mematuhi aturan di file ini dan dokumen pendukung di `docs/`.

---

## 📚 Dokumen Wajib Dibaca di `docs/`

Sebelum mulai menyentuh komponen, layout, atau halaman, baca dokumen acuan berikut:
1. **[`docs/DESIGN.md`](file:///docs/DESIGN.md)**: Design system Clean Fintech (terang dengan opsi gelap), token warna, skala tipografi, radius, dan aturan `@theme` Tailwind v4.
2. **[`docs/anti-slop.md`](file:///docs/anti-slop.md)**: Daftar pola terlarang (anti-patterns) dan standar wajib (4 state, kontras, `tabular-nums`).
3. **[`docs/components.md`](file:///docs/components.md)**: Inventaris lengkap seluruh komponen yang sudah ada dan aturan *reuse-first*.
4. **[`docs/pages.md`](file:///docs/pages.md)**: Spesifikasi per halaman (PRD UI), data finansial yang tampil, aksi pengguna, dan format realistis Indonesia.
5. **[`docs/references/README.md`](file:///docs/references/README.md)**: Acuan visual (Mercury, Ramp, Wise, Linear) dan alur verifikasi pengujian Playwright.

---

## 🛠️ 1. Technical Stack Resmi

| Layer | Teknologi & Versi | Catatan Khusus |
|---|---|---|
| **Framework** | Next.js 15 (App Router, React 19) | Server Components default, Client Components (`"use client"`) hanya jika interaktif |
| **Package Manager** | **Bun** | **Wajib** pakai `bun` dan `bunx`. DILARANG `npm`, `npx`, `pnpm`, `yarn` |
| **Styling** | **Tailwind CSS v4** + `@tailwindcss/postcss` | Konfigurasi CSS-first di `src/app/globals.css` via `@theme inline` |
| **Component Primitives** | **shadcn/ui** (New York style) | Terletak di `src/components/ui/` |
| **Visualisasi Data** | **Tremor** (`@tremor/react`) + Recharts | Chart finansial, donat alokasi, metric tracker |
| **Database & ORM** | PostgreSQL + **Drizzle ORM** | Type-safe queries, host di Neon Serverless |
| **Autentikasi** | Better-Auth / NextAuth | Konfigurasi di `src/lib/auth.ts` |
| **Validasi Data** | **Zod** | Validasi payload server-side pada semua aksi |
| **Mutasi Data** | **Server Actions** (`"use server"`) | **DILARANG** membuat API Route untuk aksi CRUD internal |
| **Font** | Geist Sans + Geist Mono | Angka moneter wajib memakai Geist Mono / `tabular-nums` |

---

## 🚫 2. Larangan Keras (Non-Negotiable Guardrails)

1. **Dilarang Menambah Library Baru Tanpa Bertanya:** Jangan pernah menjalankan `bun add <package>` sebelum meminta izin dan menjelaskan alasannya kepada pengguna. Maksimalkan apa yang sudah terpasang.
2. **Dilarang Mengubah Skema Database:** Jangan mengubah file `src/lib/db/schema.ts` atau membuat migrasi DB baru tanpa instruksi eksplisit.
3. **Dilarang Mengubah Konfigurasi Auth:** Jangan mengubah file `src/lib/auth.ts` atau alur sesi tanpa konfirmasi.
4. **Dilarang Memakai NPM / Yarn / PNPM:** Selalu gunakan `bun` dan `bunx`.
5. **Dilarang Hardcode Warna Hex atau Nilai Px Langsung:**
   - ❌ `text-[#0f172a]`, `bg-[#f8fafc]`, `h-[34px]`, `p-[18px]`, `border-[#e2e8f0]`
   - ✅ `text-foreground`, `bg-background`, `h-9`, `p-4`, `border-border`
   - Hanya gunakan token semantik dari `@theme` di `src/app/globals.css`.
6. **Dilarang Membuat Komponen Baru Jika yang Lama Sudah Cukup:** Selalu periksa `docs/components.md`. Pakai ulang `BentoCard`, `Button`, `Table`, `Dialog`, dsb.
7. **Dilarang Membuat API Route Baru untuk Aksi Internal:** Semua create/update/delete internal wajib melalui Server Actions di `src/actions/` dengan format response standar:
   ```typescript
   type ActionResponse<T> =
     | { success: true; data?: T }
     | { success: false; error: { code: string; message: string; fields?: Record<string, string> } };
   ```
8. **Dilarang Menggunakan Data Palsu / Slop:** Jangan gunakan "Lorem ipsum", "10x Faster", atau angka bulat tidak realistis seperti "Rp 100.000.000" berulang. Gunakan data realistis Indonesia sesuai `docs/pages.md`.

---

## 🎨 3. Prinsip Desain Clean Fintech (Mercury, Ramp, Wise)

- **Tema Terang sebagai Default (Light-First):** Latar belakang putih bersih (`oklch(1 0 0)`) atau off-white netral (`oklch(0.985 0 0)`), pembatas kartu 1px halus (`border-border`), bayangan sangat halus dan minim.
- **Opsi Mode Gelap (Dark Mode):** Gelap tenang netral (`oklch(0.09 0 0)` hingga `oklch(0.145 0 0)`), bukan hitam legam berkilau neon.
- **Satu Warna Aksen Utama:** Slate Navy / Deep Cobalt yang berwibawa dan terpercaya.
- **Warna Semantik Fungsional:**
  - Pemasukan / Pertumbuhan / Safe: `emerald-600` (Light) / `emerald-500` (Dark)
  - Pengeluaran / Penurunan / Over-budget: `rose-600` (Light) / `rose-500` (Dark)
  - Peringatan / Jatuh Tempo: `amber-600` (Light) / `amber-500` (Dark)
- **Angka Finansial Besar & Tebal:** Angka metrik kas utama wajib berukuran besar (`text-3xl` s.d. `text-5xl`), tebal (`font-semibold` / `font-bold`), dengan `tabular-nums` dan `tracking-tight`.

---

## 📁 4. Struktur Folder Proyek

```
xarela-v2/
├── AGENTS.md                  # Panduan utama ini
├── CLAUDE.md                  # Referensi cepat perintah & panduan Claude
├── docs/                      # Dokumentasi arsitektur & perencanaan UI
│   ├── DESIGN.md              # Design system, token Tailwind v4, tipografi, warna
│   ├── pages.md               # PRD spesifikasi per halaman & data realistis ID
│   ├── anti-slop.md           # Pola terlarang dan pola wajib
│   ├── components.md          # Inventaris komponen dan contoh pemakaian
│   └── references/            # Catatan referensi visual & alur verifikasi
│       └── README.md
├── src/
│   ├── app/                   # Next.js App Router
│   │   ├── (auth)/            # sign-in, sign-up, onboarding
│   │   ├── (dashboard)/       # layout dashboard + sidebar
│   │   │   └── dashboard/     # Halaman-halaman fitur finansial
│   │   │       ├── wallets/
│   │   │       ├── transactions/
│   │   │       ├── subscriptions/
│   │   │       ├── wealth/
│   │   │       ├── crypto/
│   │   │       ├── stocks/
│   │   │       ├── mutual-funds/
│   │   │       ├── calendar/
│   │   │       ├── advisor/
│   │   │       └── settings/
│   │   ├── globals.css        # CSS Tailwind v4 & @theme tokens
│   │   └── layout.tsx
│   ├── components/
│   │   ├── ui/                # shadcn/ui primitives (Button, Table, Dialog, etc.)
│   │   ├── shared/            # BentoCard, EmptyState, CategoryIcon, dsb.
│   │   ├── dashboard/         # BalanceCard, TransactionList, BudgetTracker, dsb.
│   │   ├── wealth/            # SavingsGoals, DebtTracker, PassiveIncome
│   │   ├── crypto/            # CryptoChart, AddCryptoAssetModal
│   │   ├── stocks/            # StockTransactionModal, DividendModal
│   │   └── mutual-funds/      # MutualFundAllocationChart, AddMutualFundModal
│   ├── actions/               # Server Actions (mutasi data)
│   ├── lib/                   # Database, auth, utilitas helper
│   │   ├── db/                # Schema Drizzle & query
│   │   ├── auth.ts            # Konfigurasi autentikasi
│   │   └── utils.ts           # Format mata uang & cn() helper
│   └── types/                 # TypeScript type definitions
```

---

## ⚡ 5. Perintah Validasi & Build

Jalankan perintah ini menggunakan **Bun**:

```bash
# Menjalankan development server
bun run dev

# Memeriksa type errors TypeScript (wajib sebelum selesai)
bun run typecheck

# Memeriksa kualitas kode & standar linting (wajib)
bun run lint

# Build untuk memastikan tidak ada error bundle produksi
bun run build

# Utilitas Database (hanya jika diinstruksikan)
bun run db:push
bun run db:studio
```

---

## 🔄 6. Alur Kerja Bertahap (Micro-Workflows)

Agar hasil pengerjaan memiliki kualitas tertinggi dan tidak mengalami degradasi kode:

1. **Satu Halaman / Komponen Per Prompt:** Jangan mencoba merombak seluruh aplikasi sekaligus dalam satu prompt. Selesaikan satu halaman atau satu set komponen terkait hingga sempurna.
2. **Cek Inventaris:** Periksa `docs/components.md` sebelum mulai menulis JSX baru.
3. **Validasi Kualitas Kode:** Jalankan `bun run typecheck && bun run lint` setiap kali menyelesaikan suatu fitur atau halaman.
4. **Verifikasi Visual:** Bandingkan hasil dengan `docs/anti-slop.md` dan pastikan layout rapi pada lebar layar desktop (1440px) dan mobile (375px).
5. **Commit Git:** Buat commit git yang jelas di setiap tahap pekerjaan yang telah diverifikasi dan berfungsi baik.
