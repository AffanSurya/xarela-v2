# 🛡️ anti-slop.md — Standar Mutu Fintech & Daftar Pola Terlarang (Xarela V2)

> [!IMPORTANT]
> **ANTI-SLOP CHECKLIST:**
> Dokumen ini adalah filter kualitas absolut. Setiap antarmuka yang dibuat oleh AI agent wajib lolos seluruh kriteria di dokumen ini sebelum dinyatakan selesai. Pola-pola murahan dan klise bawaan AI (**"AI Slop"**) dilarang keras masuk ke dalam kode Xarela V2.

---

## 🚫 1. Daftar Pola Terlarang (Banned Patterns)

Berikut adalah 9 dosa besar desain yang **DILARANG KERAS** di seluruh halaman dan komponen:

### 1. Gradien Ungu-Pink Generik (*The AI Purple Wash*)
- ❌ **Dilarang:** Latar belakang gradien ungu, violet, atau fuchsia (`bg-gradient-to-r from-purple-600 to-indigo-600`), atau efek pendaran warna-warni (*glow effects*) di belakang kartu.
- ✅ **Wajib:** Latar belakang putih bersih (`bg-background`) atau abu-abu sangat muda netral (`bg-muted`/`bg-secondary`). Gunakan kontras border 1px yang tajam.

### 2. Emoji Sebagai Ikon Fungsional
- ❌ **Dilarang:** Menggunakan emoji seperti 💰, 💳, 🚀, 📈, 💸, 🔥, 👍 pada tombol, sidebar menu, badge, atau kartu transaksi.
- ✅ **Wajib:** Gunakan ikon SVG profesional dari **`lucide-react`** (misal: `Wallet`, `CreditCard`, `TrendingUp`, `ArrowUpRight`, `Receipt`, `ShieldCheck`) dengan ukuran seragam (`h-4 w-4` atau `h-5 w-5`) dan stroke width konsisten (`strokeWidth={1.75}`).

### 3. Layout Hero Rata Tengah dengan 3 Kartu Mengambang
- ❌ **Dilarang:** Pola landing page klise: headline besar di tengah + sub-headline abu-abu + 2 tombol sejajar + 3 kartu fitur identik berjajar di bawahnya.
- ✅ **Wajib:** Layout berbasis data nyata, asymmetric dashboard bento grid, metrik kas langsung terlihat, atau arsitektur visual berorientasi produktivitas layaknya Mercury/Ramp.

### 4. Glassmorphism & Backdrop Blur Berlebihan
- ❌ **Dilarang:** Efek kartu kaca transparan bertumpuk (`backdrop-blur-xl bg-white/10`) yang membuat teks finansial berbayang, sulit dibaca, dan membebani rendering browser.
- ✅ **Wajib:** Kartu padat dengan kontras tinggi (`bg-card text-card-foreground border border-border`). Elemen tembus pandang hanya diizinkan untuk modal overlay (`bg-black/50 backdrop-blur-xs`).

### 5. Angka, Metrik, & Copy Palsu
- ❌ **Dilarang:** Menggunakan slogan generik (*"10x Faster Financial Growth"*, *"99.9% Uptime"*, *"Hemat 500% Pengeluaran"*), teks *"Lorem Ipsum"*, atau nominal fiktif bulat yang seragam (*Rp 100.000.000* di semua dompet).
- ✅ **Wajib:** Gunakan data finansial realistis dengan angka tidak bulat (misal: `Rp 24.350.000`, `Rp 48.500`, `-Rp 120.000`) dan nama merchant lokal Indonesia nyata sesuai panduan di `docs/pages.md`.

### 6. Inkonsistensi Radius & Shadow
- ❌ **Dilarang:** Mencampur aduk `rounded-3xl` pada kartu, `rounded-none` pada tombol, dan `rounded-md` pada input di satu layar yang sama; dilarang menggunakan drop shadow hitam pekat (`shadow-2xl`).
- ✅ **Wajib:** Skala radius terpadu (`rounded-sm` untuk tag, `rounded-md` untuk tombol/input, `rounded-lg` untuk kartu). Andalkan `border border-border` 1px solid daripada shadow.

### 7. Hover State yang Menurunkan Kontras
- ❌ **Dilarang:** Efek hover tombol atau link yang membuat warna teks menjadi abu-abu lebih terang atau memudar.
- ✅ **Wajib:** Efek hover harus mempertegas interaktivitas: latar belakang sedikit lebih gelap/terang (`hover:bg-muted/80`), penambahan underline halus, atau sedikit pergeseran border.

### 8. Dekorasi Kartun SVG Tanpa Makna
- ❌ **Dilarang:** Memasang ilustrasi kartun vektor manusia datar (*flat vector illustrations / undraw*) yang memakan ruang tanpa memberikan informasi apapun.
- ✅ **Wajib:** Gantilah dengan visualisasi data fungsional: grafik tren riil, sparkline mini, indikator progress, atau daftar aktivitas terkini.

### 9. Hardcode Hex & Pixel Arbitrary
- ❌ **Dilarang:** `text-[#333333]`, `bg-[#0f172a]`, `w-[327px]`, `p-[19px]`.
- ✅ **Wajib:** Gunakan utility token Tailwind: `text-foreground`, `bg-card`, `w-80`, `p-5`.

---

## ✅ 2. Standar Pola Wajib (Required Craft Standards)

Setiap modul dan halaman finansial **WAJIB** memenuhi checklist berikut:

### A. Penanganan 4 State Lengkap (The 4 Complete States)
Setiap komponen data (tabel transaksi, kartu dompet, grafik anggaran, daftar langganan) wajib memiliki 4 state:
1. **Default Loaded State:** Tampilan antarmuka saat data lengkap dan terisi dengan benar.
2. **Loading Skeleton State:** Menggunakan skeleton loader (`src/components/dashboard/DashboardSkeletons.tsx` atau `Skeleton` shadcn) dengan dimensi dan bentuk yang mencerminkan komponen aslinya. Dilarang menggunakan spinner layar penuh.
3. **Empty State Informatif:** Bila tidak ada data, wajib menampilkan komponen `EmptyState` (`src/components/shared/EmptyState.tsx`) dengan:
   - Ikon yang relevan (misal `Receipt` untuk transaksi).
   - Judul & penjelasan singkat mengapa data kosong (misal *"Belum ada transaksi bulan ini"*).
   - Tombol Call-to-Action (CTA) langsung untuk menambahkan data pertama kali (misal *"Catat Transaksi Pertama"*).
4. **Error / Destructive State:** Jika pengambilan data gagal, tampilkan pesan kesalahan manusiawi dengan tombol coba lagi (*"Coba Muat Ulang"*).

### B. Angka Tabular Monospaced (`tabular-nums`)
- Semua saldo, harga aset, persentase return, dan nominal pada tabel transaksi **WAJIB** memiliki class:
  ```html
  <span class="font-mono tabular-nums tracking-tight">Rp 14.850.000</span>
  ```
- Angka tabular memastikan setiap digit (0-9) memiliki lebar horizontal yang identik, sehingga deretan angka pada kolom tabel tidak bergeser atau berantakan saat nilainya berubah.

### C. Aksesibilitas Kontras & Focus State
- **Kontras Teks:** Seluruh teks harus memenuhi standar WCAG AA (rasio kontras minimal 4.5:1 untuk teks normal). Teks abu-abu tidak boleh terlalu tipis sehingga sulit dibaca.
- **Focus Ring Keyboard:** Semua elemen tombol, input form, checkbox, dan switch wajib memiliki cincin fokus yang terlihat jelas saat diakses lewat keyboard:
  ```css
  focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2
  ```

### D. Formatting Mata Uang Indonesia Realistis
- Wajib menggunakan utility helper terpusat:
  ```typescript
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
  ```
- Tampilkan dengan awalan `Rp` dan pemisah ribuan berupa titik (`Rp 250.000`), bukan format dolar atau angka mentah tanpa pemisah.

### E. Desain Bebas Horizontal Overflow (Mobile 375px)
- Seluruh halaman harus nyaman digunakan di layar ponsel terkecil (375px lebar viewport).
- Tabel transaksi pada layar kecil wajib memanfaatkan scrolling horizontal halus (`overflow-x-auto`) atau kartu ringkasan berbasis daftar (*stacked card list*).

---

## 📋 3. Lembar Periksa Mandiri (Self-Check Before Handoff)

Sebelum menyerahkan hasil pengerjaan, tanyakan pada diri sendiri:

- [ ] Apakah ada warna hex `#...` atau nilai arbitrary `px` yang tertinggal?
- [ ] Apakah ada emoji yang digunakan sebagai ikon antarmuka?
- [ ] Apakah semua angka finansial sudah menggunakan `tabular-nums`?
- [ ] Apakah empty state sudah menyediakan tombol CTA untuk membuat data pertama?
- [ ] Apakah loading skeleton sudah dipasang untuk mencegah layout shift (*CLS*)?
- [ ] Apakah rasio kontras teks nyaman dibaca lama dan memenuhi WCAG AA?
- [ ] Apakah tampilan mobile (375px) tidak ada teks terpotong atau horizontal scroll yang tidak diinginkan?
