# 🎨 DESIGN.md — Xarela V2 Clean Fintech Design System

> [!IMPORTANT]
> **ATURAN MUTLAK TOKEN:**
> **DILARANG KERAS MEMAKAI WARNA HEX (`#...`) ATAU NILAI PX (`...px`) LANGSUNG DI KODE ANTARMUKA.**
> Setiap class styling wajib menggunakan token terstandarisasi dari `@theme inline` Tailwind CSS v4 di `src/app/globals.css`. Nilai arbitrary seperti `text-[#0f172a]` atau `w-[320px]` dilarang karena merusak konsistensi desain jangka panjang.

---

## 🏛️ 1. Filosofi & Arah Visual: Clean Minimalist Fintech

Xarela V2 mengadopsi estetika **Clean Fintech Kelas Dunia** yang terinspirasi dari produk terdepan seperti **Mercury**, **Ramp**, dan **Wise**.

### Ciri Khas Utama:
1. **Latar Terang Bersih (Light-First Default):**
   - Kanvas utama menggunakan putih bersih murni (`#ffffff`) dengan variasi latar latar belakang modul/sidebar menggunakan off-white netral (`oklch(0.985 0 0)` / slate-50).
   - Menggantikan bayangan (*drop shadows*) yang tebal dengan garis pembatas halus 1px padat (`border-border`) agar antarmuka terlihat tajam, presisi, dan terstruktur.
2. **Opsi Mode Gelap yang Tenang (Refined Dark Mode):**
   - Bukan hitam pekat legam berkilau neon. Menggunakan palet slate-zinc gelap (`oklch(0.12 0 0)` dan `oklch(0.16 0 0)`) dengan kontras teks yang lembut agar mata pengguna tidak cepat lelah saat sesi analisis panjang.
3. **Hirarki Angka Finansial Besar & Tegas:**
   - Saldo kas dan kekayaan bersih (*net worth*) disajikan dengan ukuran besar (`text-3xl` s.d. `text-5xl`), bobot tebal (`font-bold` / `font-semibold`), dan tracking ketat (`tracking-tight`).
   - Semua digit angka wajib memakai angka tabular (`tabular-nums`) agar baris angka sejajar rapi vertikal.
4. **Disiplin Satu Warna Aksen:**
   - Menggunakan satu warna aksen utama berwibawa: **Deep Slate Navy / Executive Cobalt** untuk elemen interaktif primer. Warna tidak dihamburkan secara berlebihan untuk menjaga rasa aman dan terpercaya (*trust & stability*).

---

## 🎯 2. Palet Warna Semantik & Desain Token

### A. Token Warna Inti (`globals.css`)

| Token Tailwind | Fungsi Penggunaan | Light Mode (OKLCH) | Dark Mode (OKLCH) |
|---|---|---|---|
| `bg-background` / `text-foreground` | Kanvas halaman utama & teks dasar | `oklch(1 0 0)` (Putih) / `oklch(0.145 0 0)` | `oklch(0.11 0 0)` / `oklch(0.985 0 0)` |
| `bg-card` / `text-card-foreground` | Kontainer kartu bento & modul | `oklch(1 0 0)` / `oklch(0.145 0 0)` | `oklch(0.15 0 0)` / `oklch(0.985 0 0)` |
| `bg-muted` / `text-muted-foreground` | Latar belakang sekunder & teks bantuan | `oklch(0.975 0 0)` / `oklch(0.50 0 0)` | `oklch(0.19 0 0)` / `oklch(0.68 0 0)` |
| `border-border` | Garis pembatas kartu & pemisah tabel | `oklch(0.92 0 0)` (1px solid) | `oklch(0.24 0 0)` (1px solid) |
| `bg-primary` / `text-primary-foreground` | Tombol CTA utama & aksi penting | `oklch(0.18 0.04 260)` (Navy) / `oklch(1 0 0)` | `oklch(0.98 0 0)` / `oklch(0.12 0 0)` |
| `bg-secondary` / `text-secondary-foreground` | Tombol sekunder & filter tab | `oklch(0.96 0 0)` / `oklch(0.20 0 0)` | `oklch(0.22 0 0)` / `oklch(0.98 0 0)` |
| `ring-ring` | Focus ring aksesibilitas keyboard | `oklch(0.40 0.08 260)` | `oklch(0.65 0.08 260)` |

### B. Warna Semantik Finansial (Status-Driven)

Warna hanya boleh digunakan untuk mengomunikasikan arti fungsional finansial secara eksplisit:

- **Pemasukan / Pertumbuhan / Aman (Positive):**
  - Light: `text-emerald-700 bg-emerald-50 border-emerald-200`
  - Dark: `text-emerald-400 bg-emerald-950/40 border-emerald-900/50`
  - Digunakan untuk: Saldo bertambah, keuntungan portofolio (+%), anggaran aman.
- **Pengeluaran / Penurunan / Kritis (Negative):**
  - Light: `text-rose-700 bg-rose-50 border-rose-200`
  - Dark: `text-rose-400 bg-rose-950/40 border-rose-900/50`
  - Digunakan untuk: Uang keluar, kerugian portofolio (-%), anggaran melebihi batas.
- **Peringatan / Jatuh Tempo Segera (Warning):**
  - Light: `text-amber-800 bg-amber-50 border-amber-200`
  - Dark: `text-amber-300 bg-amber-950/40 border-amber-900/50`
  - Digunakan untuk: Tagihan langganan jatuh tempo < 3 hari, anggaran mendekati 90%.
- **Netral / Informasi (Neutral):**
  - Light: `text-slate-700 bg-slate-100 border-slate-200`
  - Dark: `text-slate-300 bg-slate-800 border-slate-700`

---

## 🔤 3. Tipografi & Hirarki Skala Teks

Sistem tipografi menggunakan **Geist Sans** untuk teks bacaan dan label antarmuka, serta **Geist Mono** untuk representasi data finansial.

### Skala Tipografi:

| Peran Tipografi | Class Tailwind | Ukuran / Line Height | Karakteristik |
|---|---|---|---|
| **Saldo Utama (Display Large)** | `text-4xl md:text-5xl font-bold tracking-tight tabular-nums` | 36px / 48px | Nilai Net Worth & Saldo Kas Total |
| **Metrik Modul (Display Medium)** | `text-2xl md:text-3xl font-semibold tracking-tight tabular-nums` | 24px / 30px | Saldo kartu dompet & total kategori |
| **Sub-Metrik (Display Small)** | `text-xl font-semibold tracking-tight tabular-nums` | 20px / 26px | Nilai baris tabel & sub-total |
| **Judul Halaman (Page Title)** | `text-2xl font-bold tracking-tight text-foreground` | 24px / 32px | Header setiap halaman |
| **Judul Kartu (Card Header)** | `text-base font-semibold text-foreground` | 16px / 24px | Header BentoCard |
| **Teks Dasar (Body Text)** | `text-sm font-normal text-foreground leading-relaxed` | 14px / 20px | Deskripsi transaksi & modal |
| **Label & Helper (Sub-text)** | `text-xs font-medium text-muted-foreground` | 12px / 16px | Tanggal, kategori, caption |
| **Badge & Tag Status** | `text-xs font-semibold px-2 py-0.5 rounded-full` | 11px / 14px | Status berhasil/pending/gagal |

> [!TIP]
> **Selalu sertakan `tabular-nums`** pada setiap elemen teks yang menampilkan digit moneter atau persentase, agar saat nilai bertambah atau berkurang, layout angka tidak goyang.

---

## 📏 4. Spacing, Radius, dan Elevasi

### A. Sistem Grid & Spacing (Kelipatan 4px)
- **Komponen Kecil (Button, Badge, Input):** `gap-1.5`, `gap-2`, `px-3 py-1.5`, `px-4 py-2`
- **Internal Padding Kartu:** `p-5` atau `p-6` (20px s.d. 24px ruang bernapas)
- **Grid Antar Kartu:** `gap-4` (16px) pada mobile, `gap-6` (24px) pada desktop
- **Padding Halaman:** `p-4 md:p-8 max-w-7xl mx-auto`

### B. Skala Radius Konsisten
- `rounded-xs`: 4px (Tag kecil, kursor indikator)
- `rounded-sm`: 6px (Input field, badge)
- `rounded-md`: 8px (Tombol aksi, dropdown item)
- `rounded-lg`: 12px (Kartu bento, dialog modal)
- `rounded-xl`: 16px (Kontainer panel utama)
- `rounded-full`: Pill filter tabs & avatar bulat

### C. Elevasi & Bayangan (Border Over Shadow)
- **Elemen Permukaan Rata (Flat Cards):** `border border-border shadow-none` (Clean look).
- **Elemen Mengambang (Dropdown, Dialog, Popover):** `border border-border shadow-md` (Memberi kedalaman hanya saat mengambang di atas konten lain).

---

## 💻 5. Spesifikasi `@theme` Tailwind CSS v4 di `globals.css`

Berikut adalah token konfigurasi `@theme inline` yang diterapkan pada `src/app/globals.css`:

```css
@import "tailwindcss";
@import "tw-animate-css";
@import "shadcn/tailwind.css";

@custom-variant dark (&:is(.dark *));

@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --font-sans: var(--font-geist-sans);
  --font-mono: var(--font-geist-mono);
  --font-heading: var(--font-geist-sans);

  --color-card: var(--card);
  --color-card-foreground: var(--card-foreground);
  --color-popover: var(--popover);
  --color-popover-foreground: var(--popover-foreground);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --color-secondary: var(--secondary);
  --color-secondary-foreground: var(--secondary-foreground);
  --color-muted: var(--muted);
  --color-muted-foreground: var(--muted-foreground);
  --color-accent: var(--accent);
  --color-accent-foreground: var(--accent-foreground);
  --color-destructive: var(--destructive);
  --color-destructive-foreground: var(--destructive-foreground);
  --color-border: var(--border);
  --color-input: var(--input);
  --color-ring: var(--ring);

  --color-sidebar: var(--sidebar);
  --color-sidebar-foreground: var(--sidebar-foreground);
  --color-sidebar-primary: var(--sidebar-primary);
  --color-sidebar-primary-foreground: var(--sidebar-primary-foreground);
  --color-sidebar-accent: var(--sidebar-accent);
  --color-sidebar-accent-foreground: var(--sidebar-accent-foreground);
  --color-sidebar-border: var(--sidebar-border);
  --color-sidebar-ring: var(--sidebar-ring);

  --radius-sm: calc(var(--radius) - 4px);
  --radius-md: calc(var(--radius) - 2px);
  --radius-lg: var(--radius);
  --radius-xl: calc(var(--radius) + 4px);
}

:root {
  --radius: 0.625rem;
  --background: oklch(1 0 0);              /* Putih Bersih */
  --foreground: oklch(0.145 0 0);           /* Slate 950 */
  --card: oklch(1 0 0);                     /* Putih Murni */
  --card-foreground: oklch(0.145 0 0);
  --popover: oklch(1 0 0);
  --popover-foreground: oklch(0.145 0 0);
  --primary: oklch(0.18 0.04 260);          /* Deep Slate Navy */
  --primary-foreground: oklch(0.985 0 0);
  --secondary: oklch(0.965 0 0);            /* Soft Off-White */
  --secondary-foreground: oklch(0.18 0 0);
  --muted: oklch(0.97 0 0);
  --muted-foreground: oklch(0.50 0 0);      /* Kontras AA >= 4.5:1 */
  --accent: oklch(0.965 0 0);
  --accent-foreground: oklch(0.18 0 0);
  --destructive: oklch(0.577 0.245 27.325); /* Rose 600 */
  --destructive-foreground: oklch(0.985 0 0);
  --border: oklch(0.92 0 0);                /* Garis Halus 1px */
  --input: oklch(0.92 0 0);
  --ring: oklch(0.40 0.08 260);
  --sidebar: oklch(0.985 0 0);              /* Sidebar Off-White */
  --sidebar-foreground: oklch(0.145 0 0);
  --sidebar-primary: oklch(0.18 0.04 260);
  --sidebar-primary-foreground: oklch(0.985 0 0);
  --sidebar-accent: oklch(0.95 0 0);
  --sidebar-accent-foreground: oklch(0.18 0 0);
  --sidebar-border: oklch(0.92 0 0);
  --sidebar-ring: oklch(0.40 0.08 260);
}

.dark {
  --background: oklch(0.11 0 0);            /* Charcoal Netral */
  --foreground: oklch(0.985 0 0);
  --card: oklch(0.15 0 0);                  /* Kartu Sedikit Lebih Terang */
  --card-foreground: oklch(0.985 0 0);
  --popover: oklch(0.15 0 0);
  --popover-foreground: oklch(0.985 0 0);
  --primary: oklch(0.985 0 0);
  --primary-foreground: oklch(0.11 0 0);
  --secondary: oklch(0.20 0 0);
  --secondary-foreground: oklch(0.985 0 0);
  --muted: oklch(0.20 0 0);
  --muted-foreground: oklch(0.68 0 0);
  --accent: oklch(0.20 0 0);
  --accent-foreground: oklch(0.985 0 0);
  --destructive: oklch(0.60 0.22 25);
  --destructive-foreground: oklch(0.985 0 0);
  --border: oklch(0.24 0 0);                /* Border Dark Halus */
  --input: oklch(0.24 0 0);
  --ring: oklch(0.65 0.08 260);
  --sidebar: oklch(0.13 0 0);
  --sidebar-foreground: oklch(0.985 0 0);
  --sidebar-primary: oklch(0.985 0 0);
  --sidebar-primary-foreground: oklch(0.11 0 0);
  --sidebar-accent: oklch(0.20 0 0);
  --sidebar-accent-foreground: oklch(0.985 0 0);
  --sidebar-border: oklch(0.24 0 0);
  --sidebar-ring: oklch(0.65 0.08 260);
}
```

---

## ♿ 6. Standar Aksesibilitas (WCAG AA)

1. **Rasio Kontras Teks:** Semua teks reguler wajib memiliki rasio kontras minimal **4.5:1** terhadap latar belakangnya. Teks ukuran besar (≥ 18px atau bold ≥ 14px) minimal **3:1**.
2. **Indikator Non-Warna:** Dilarang mengandalkan warna semata untuk menandai status finansial. Selalu kombinasikan dengan simbol (+/-), teks status (*"Berhasil"*, *"Tertunda"*), atau ikon representatif.
3. **Navigasi Keyboard:** Setiap tombol, input, dan link interaktif wajib menampilkan outline cincin fokus yang tegas saat diakses melalui tab keyboard (`focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2`).
