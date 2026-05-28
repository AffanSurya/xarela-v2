# 📄 Product Requirements Document (PRD): Xarela v2

## 1. Pendahuluan
**Xarela v2** adalah aplikasi manajemen finansial personal dan kolaboratif yang dirancang untuk memberikan kontrol penuh atas arus kas, anggaran, dan investasi pengguna. Dengan mengusung arsitektur modern fullstack, Xarela v2 menawarkan pengalaman pengguna yang mulus, aman, dan cerdas.

## 2. Teknologi & Stack
Sesuai dengan rekomendasi, proyek ini akan dibangun menggunakan:
- **Framework & Backend**: Next.js 15 (React 19) dengan App Router & Server Actions.
- **Bahasa Pemrograman**: TypeScript (Tipe-aman dari frontend hingga database).
- **Database & ORM**: PostgreSQL dipasangkan dengan Drizzle ORM (untuk performa optimal dan ringan).
- **Autentikasi**: Auth.js (NextAuth) untuk login sosial dan kredensial.
- **Styling**: Tailwind CSS (standar Next.js) + shadcn/ui untuk komponen antarmuka yang modern, responsif, dan kaya estetika.
- **Deployment**: Vercel.

## 3. Fitur Utama & Pengembangan

### 3.1 🔐 Keamanan & Autentikasi Inti
- **Single Sign-On & Kredensial**: Login email/password dan integrasi Google.
- **Otorisasi Berbasis Sesi**: Pengamanan data finansial dengan sesi persisten di database.
- **2FA (Two-Factor Authentication)**: Lapisan keamanan ekstra menggunakan TOTP (Google Authenticator).

### 3.2 💸 Manajemen Arus Kas Harian (Daily Cash Flow)
- **Pencatatan Transaksi Cepat**: UI/UX minim friksi.
- **Kategorisasi Dinamis**: Pengelompokan transaksi yang fleksibel.
- **🤖 Smart Balance Adjustment (Rekonsiliasi AI)**: Penyesuaian otomatis jika ada selisih saldo fisik dan aplikasi (fitur auto-adjustment).
- **[Tambahan] OCR / Scan Struk**: Deteksi otomatis nominal dan kategori dari foto struk belanja untuk mempercepat input transaksi.

### 3.3 📊 Anggaran & Analisis (Budgeting & Analytics)
- **Batas Anggaran Bulanan**: Notifikasi limit per kategori.
- **📈 Komparasi Historis**: Analisis perbandingan (MoM - Month over Month).
- **Pemisahan Debit vs Kredit**: Laporan arus kas nyata vs liabilitas.
- **[Tambahan] AI Insights**: Rekomendasi proaktif jika ada tren pemborosan yang tidak disadari pengguna.

### 3.4 💼 Isolasi Kekayaan & Investasi (Independent Wealth Tracker)
- **Pemisahan Aset Fleksibel**: Pemisahan jelas antara "Dompet Harian" dan "Portofolio Investasi".
- **Isolasi Volatilitas**: Fluktuasi investasi tidak merusak metrik anggaran pengeluaran harian, namun tetap terhitung di Total Kekayaan (Net Worth).
- **Pelacakan Nilai Real-Time**: Integrasi API eksternal untuk menarik valuasi terkini saham, reksa dana, atau kripto.

### 3.5 🔄 Manajemen Langganan & Tagihan
- **Dashboard Terpusat**: Tampilan visual semua langganan aktif.
- **🤖 Auto-pay & Rollover**: Pencatatan otomatis ke arus kas pada hari H jatuh tempo, dan memperbarui jadwal penagihan selanjutnya.

### 3.6 🤝 Kolaborasi Finansial & Pinjaman
- **Dompet Kolaborasi (Shared Wallet)**: Ruang khusus untuk manajemen keuangan rumah tangga / pasangan.
- **Pelacak Utang-Piutang**: Manajemen dana yang dipinjamkan, lengkap dengan log cicilan cepat yang mengembalikan dana ke saldo utama secara otomatis.
- **[Tambahan] Split Bill (Bagi Tagihan)**: Mempermudah penagihan bersama secara proporsional.

### 3.7 ⚙️ Otomatisasi & Sistem Peringatan
- **Peringatan Over-Budget**: Indikator warna dan notifikasi realtime saat pengeluaran mendekati atau melampaui batas anggaran.
- **Pengingat Tagihan**: In-app alert sebelum jatuh tempo tiba.

### 3.8 🎨 UI/UX (Aesthetics & Engagement)
- **Desain Premium**: Penggunaan glassmorphism, micro-animations, transisi halus, warna-warna elegan yang memberi kesan profesional dan "hidup".
- **Financial Badges (Gamifikasi)**: Sistem *reward* kecil/lencana jika pengguna berhasil menekan pengeluaran di bawah budget berbulan-bulan.

## 4. Fase Pengembangan (Roadmap)
1. **Fase 1**: Inisialisasi Proyek (Next.js, Tailwind, Shadcn), Setup Database (Drizzle ORM + PostgreSQL), & Autentikasi (Auth.js).
2. **Fase 2**: Core Cash Flow (Dompet Utama, Kategori, Transaksi) & Smart Balance Adjustment.
3. **Fase 3**: Sistem Budgeting (Batas Anggaran) dan Dashboard Laporan Historis/Analitik.
4. **Fase 4**: Pelacakan Investasi & Valuasi Real-Time.
5. **Fase 5**: Manajemen Langganan, Tagihan Jatuh Tempo Otomatis & Utang-Piutang.
6. **Fase 6**: Kolaborasi Shared Wallet & Fitur Pelengkap UI/UX Premium.
