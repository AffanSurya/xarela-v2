# 📄 pages.md — Spesifikasi Per Halaman & Panduan Data Realistis (Xarela V2)

> [!IMPORTANT]
> **PANDUAN PRD UI & DATA REALISTIS:**
> Agent dilarang mengarang tata letak atau data fiktif saat membangun atau memperbarui halaman. Dokumen ini mendefinisikan tujuan, data yang wajib tampil, aksi pengguna, dan penanganan state untuk seluruh rute di Xarela V2.

---

## 🏛️ 1. Spesifikasi Rute & Halaman Dashboard

---

### 1. Dashboard Utama (`/dashboard`)
- **Tujuan:** Pusat komando finansial pengguna; menyajikan gambaran cepat kesehatan arus kas dan nilai kekayaan dalam 3 detik pertama.
- **Data yang Wajib Tampil:**
  - *Net Worth (Kekayaan Bersih):* Nilai total aset dikurangi total liabilitas (angka besar `text-4xl font-bold font-mono tabular-nums`).
  - *Saldo Kas Tersedia:* Total uang tunai dan rekening bank cair.
  - *Arus Kas Bulan Berjalan:* Total Pemasukan vs Total Pengeluaran (dengan indikator status surplus/defisit).
  - *Alokasi Aset Cepat:* Persentase Kas, Saham, Reksadana, dan Kripto.
  - *Status Anggaran Kritis:* 3 kategori dengan pemakaian anggaran tertinggi.
  - *Transaksi Terbaru:* 5 transaksi terakhir dengan tanggal, merchant, kategori, dan nominal.
- **Aksi Pengguna:**
  - Tombol aksi cepat: *"Tambah Transaksi"* (membuka `CreateTransactionModal`).
  - Toggle privasi: menyensor semua nominal saldo di halaman.
  - Filter rentang waktu: Bulan Ini, 3 Bulan Terakhir, Tahun Berjalan (YTD).
- **State Handling:**
  - *Loading:* `DashboardSkeletons.tsx` (kartu skeleton dengan tinggi proporsional).
  - *Empty:* Menampilkan banner onboarding yang memandu menghubungkan rekening bank pertama atau mencatat transaksi pertama.
  - *Error:* Card peringatan dengan tombol *"Muat Ulang Dashboard"*.

---

### 2. Dompet & Rekening (`/dashboard/wallets`)
- **Tujuan:** Mengelola multi-akun keuangan: rekening bank konvensional, bank digital, dompet elektronik (*e-wallet*), dan kas tunai.
- **Data yang Wajib Tampil:**
  - Total Saldo Gabungan Kas.
  - Kelompok Akun:
    - *Bank Konvensional & Digital* (BCA, Mandiri, Bank Jago, Blu).
    - *E-Wallet* (GoPay, OVO, DANA).
    - *Dompet Tunai* (Dompet Fisik, Brankas).
  - Per Kartu Dompet: Nama akun, institusi, nomor rekening tersensor (`•••• 4821`), saldo saat ini, tanggal rekonsiliasi terakhir.
- **Aksi Pengguna:**
  - Tambah Akun / Dompet Baru (`CreateWalletModal`).
  - Rekonsiliasi Saldo: Penyesuaian cepat saldo catatan dengan saldo asli di mobile banking (`ReconcileWalletModal`).
  - Bagikan Dompet (*Share Wallet*): Kolaborasi pencatatan bersama pasangan/tim.
  - Transfer Antar Dompet: Memindahkan dana tanpa mencatatnya sebagai pengeluaran/pemasukan ganda.
- **State Handling:**
  - *Empty:* Tampilan `EmptyState` dengan ilustrasi `Wallet` dan tombol *"Tambah Dompet Pertama"*.

---

### 3. Transaksi (`/dashboard/transactions`)
- **Tujuan:** Catatan audit komprehensif, pencarian, dan kategorisasi seluruh arus uang masuk dan keluar.
- **Data yang Wajib Tampil:**
  - Ringkasan Metrik: Total Pemasukan Terfilter, Total Pengeluaran Terfilter, Arus Kas Bersih.
  - Tabel Transaksi Paginated:
    - Tanggal & Waktu transaksi.
    - Deskripsi / Nama Merchant (dengan ikon kategori).
    - Kategori (Badge kecil).
    - Akun / Dompet Asal.
    - Nominal (+ hijau untuk pemasukan, - merah untuk pengeluaran).
    - Tombol aksi baris (Edit, Hapus, Detail).
- **Aksi Pengguna:**
  - Filter interaktif: Tanggal, Jenis (Semua / Pengeluaran / Pemasukan / Transfer), Kategori, dan Akun.
  - Pencarian teks instan (mencari nama merchant atau catatan).
  - Import Mutasi Bank via CSV (`CsvImportModal`).
  - Export data ke format CSV / Excel.
  - Tambah Transaksi Manual (`CreateTransactionModal`).
- **State Handling:**
  - *Empty:* Bila filter tidak menemukan data, tampilkan *"Tidak ada transaksi yang cocok dengan filter"*.

---

### 4. Kategori & Anggaran (`/dashboard/settings/categories`)
- **Tujuan:** Menetapkan batas pengeluaran bulanan per kategori dan memantau persentase batas aman.
- **Data yang Wajib Tampil:**
  - Ringkasan Anggaran: Total Anggaran Dialokasikan vs Total Terpakai.
  - Daftar Kategori: Nama kategori, ikon, batas anggaran (Rp), total terpakai bulan ini (Rp), persentase progress bar (`0% - 100%+`).
  - Status Indikator: Aman (< 75%), Waspada (75% - 90%), Bahaya / Over-budget (> 100%).
- **Aksi Pengguna:**
  - Tambah Kategori Baru beserta batas anggarannya (`CreateCategoryModal`).
  - Ubah batas anggaran bulanan.
  - Urutkan kategori (drag & drop atau tombol sorting).
- **State Handling:**
  - *Empty:* Tombol pasang *"Gunakan Kategori Finansial Rekomendasi"* (otomatis membuat kategori standar: Makanan, Belanja, Transport, Tagihan, dsb.).

---

### 5. Langganan & Tagihan Berulang (`/dashboard/subscriptions`)
- **Tujuan:** Melacak tagihan berkala bulanan dan tahunan agar tidak ada tagihan terlewat atau langganan yang tidak terpakai.
- **Data yang Wajib Tampil:**
  - Estimasi Pengeluaran Langganan Bulanan & Tahunan.
  - Tagihan Mendatang (*Upcoming Bills*): Tagihan yang jatuh tempo dalam 7 hari ke depan.
  - Daftar Langganan: Nama layanan (Netflix, Spotify, Google One, PLN), logo/ikon, siklus tagihan, nominal biaya, rekening pembayaran otomatis, status aktif/jeda.
- **Aksi Pengguna:**
  - Tambah Langganan Baru (`CreateSubscriptionModal`).
  - Tandai sudah dibayar untuk bulan ini.
  - Jeda / Berhenti Langganan.
- **State Handling:**
  - *Empty:* Kartu `EmptyState` mengundang pencatatan tagihan rutin pertama.

---

### 6. Kekayaan & Target Finansial (`/dashboard/wealth`)
- **Tujuan:** Perencanaan keuangan jangka menengah & panjang: target tabungan (*savings goals*), dana darurat, dan pelacakan utang (*debt tracker*).
- **Data yang Wajib Tampil:**
  - *Dana Darurat (Emergency Fund):* Target kecukupan (misal: 6 bulan pengeluaran), saldo saat ini, status keamanan.
  - *Target Tabungan:* Kartu target (misal: "DP Rumah", "Liburan Akhir Tahun"), target nominal, progres terkumpul (%), perkiraan tanggal tercapai.
  - *Pelacak Utang & Cicilan:* Daftar liabilitas (KPR, Kartu Kredit, Paylater), sisa pokok utang, bunga/tenor, tanggal jatuh tempo cicilan.
  - *Pendapatan Pasif (Passive Income):* Total dividen dan kupon investasi terkumpul tahun ini.
- **Aksi Pengguna:**
  - Tambah Target Baru (`CreateGoalModal` / `CreateSavingsGoalModal`).
  - Top Up Saldo Target (`TopUpGoalModal`).
  - Tambah Catatan Utang / Catatan Pendapatan Pasif.

---

### 7. Portofolio Saham, Reksadana, & Kripto
- **Rute:**
  - `/dashboard/stocks` (Saham IHSG & Saham Global)
  - `/dashboard/mutual-funds` (Reksadana Pasar Uang, Pendapatan Tetap, Saham)
  - `/dashboard/crypto` (Aset Kripto & Web3)
- **Data yang Wajib Tampil:**
  - Total Nilai Portofolio (Rp).
  - Unrealized Profit/Loss (+/- Rp dan %).
  - Alokasi Aset (Donut / Bar chart).
  - Tabel Daftar Aset: Kode/Ticker (misal: `BBCA`, `Sucorinvest Money Market`, `BTC`), jumlah unit, rata-rata harga beli (*avg price*), harga terkini, nilai pasar saat ini, return (%).
- **Aksi Pengguna:**
  - Catat Transaksi Pembelian / Penjualan (`StockTransactionModal`, `MutualFundTransactionModal`).
  - Catat Dividen Diterima (`DividendModal`).
  - Update Harga / NAV Terkini (`UpdateNavModal` / Sync).

---

### 8. Kalender Arus Kas (`/dashboard/calendar`)
- **Tujuan:** Tampilan visual berbasis tanggal kalender bulanan untuk memantau hari-hari dengan pengeluaran besar dan tanggal jatuh tempo tagihan.
- **Data yang Wajib Tampil:**
  - Grid Kalender Bulanan: Indikator titik atau total angka arus kas per tanggal.
  - Panel Detail Hari: Rincian transaksi dan tagihan saat tanggal diklik.

---

### 9. AI Financial Advisor (`/dashboard/advisor`)
- **Tujuan:** Asisten keuangan cerdas yang memberikan analisis pengeluaran berbasis data riil pengguna.
- **Data yang Wajib Tampil:**
  - Riwayat percakapan konsultasi finansial.
  - Chips saran pertanyaan cepat (*Prompt chips*):
    - *"Berapa pengeluaran makanan saya bulan ini?"*
    - *"Apakah saya mampu menambah tabungan Rp 2.000.000?"*
    - *"Kategori apa yang paling banyak bocor?"*
  - Bubble percakapan dengan format Markdown rapi dan referensi data angka riil.

---

### 10. Pengaturan Profil (`/dashboard/settings/profile`)
- **Tujuan:** Manajemen akun, keamanan, preferensi tema, dan format regional.
- **Data yang Wajib Tampil:**
  - Form Nama Lengkap, Email, Avatar Profil.
  - Pemilihan Tema Tampilan: Terang (Light), Gelap (Dark), atau Mengikuti Sistem (System).
  - Pilihan Mata Uang Utama: IDR (Rupiah) sebagai default.

---

## 🇮🇩 2. Standar Data & Copy Realistis Format Indonesia

> [!CAUTION]
> **DILARANG MENGGUNAKAN TEKS "LOREM IPSUM" ATAU NOMINAL ANGKA BULAT FIKTIF (MISAL "RP 100.000.000" DI SEMUA CARD).**
> Semua data contoh wajib menggunakan entitas nyata, merchant lokal yang lazim di Indonesia, dan nominal yang bervariasi.

### A. Format Mata Uang Standar
- Format: `Rp 24.350.000` (menggunakan spasi tipis setelah Rp, pemisah ribuan berupa titik).
- Kode implementasi:
  ```typescript
  export function formatIDR(amount: number): string {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(amount).replace('IDR', 'Rp');
  }
  ```

### B. Contoh Dompet & Rekening Nyata
| Nama Akun | Tipe | Nomor Rekening | Saldo Realistis |
|---|---|---|---|
| **BCA Tahapan Utama** | Bank Konvensional | `•••• 4821` | `Rp 28.450.000` |
| **Bank Mandiri Payroll** | Bank Konvensional | `•••• 7734` | `Rp 14.280.000` |
| **Bank Jago (Kantong Utama)** | Bank Digital | `•••• 9012` | `Rp 6.750.000` |
| **Blu by BCA Digital** | Bank Digital | `•••• 3319` | `Rp 3.500.000` |
| **GoPay** | E-Wallet | `0812-••••-8890` | `Rp 485.000` |
| **OVO Cash** | E-Wallet | `0812-••••-8890` | `Rp 215.500` |
| **Kas Tunai Fisik** | Tunai | Dompet Pribadi | `Rp 750.000` |

---

### C. Contoh Daftar Transaksi Realistis
| Tanggal | Deskripsi / Merchant | Kategori | Dompet | Nominal |
|---|---|---|---|---|
| Hari ini | **Gojek / GoFood** (Nasi Padang) | Makanan & Minuman | GoPay | `-Rp 48.500` |
| Hari ini | **Kopi Kenangan Mantan** | Gaya Hidup | GoPay | `-Rp 22.000` |
| Kemarin | **Indomaret Point Tebet** | Belanja Kebutuhan | BCA | `-Rp 118.500` |
| Kemarin | **PLN Token Listrik 200rb** | Tagihan & Utilitas | Bank Jago | `-Rp 205.000` |
| 23 Okt | **Gaji Bulanan PT Teknologi Maju** | Gaji & Pendapatan | Bank Mandiri | `+Rp 19.500.000` |
| 22 Okt | **Netflix Premium Bulanan** | Langganan | BCA | `-Rp 186.000` |
| 21 Okt | **Tokopedia (Monitor Kerja LG)** | Elektronik & Kerja | BCA | `-Rp 2.450.000` |
| 20 Okt | **Dividen Saham BBCA** | Investasi & Dividen | Bank Mandiri | `+Rp 1.250.000` |
| 19 Okt | **SPBU Pertamina Shell V-Power** | Transportasi | Kas Tunai | `-Rp 250.000` |

---

### D. Panduan Nada Bahasa (*Tone of Voice*)
- **Profesional, Tenang, dan Lugas:** Berikan informasi finansial secara langsung tanpa berbelit-belit.
- **Bahasa Indonesia Baku & Alami:** Gunakan istilah yang akrab bagi pengguna perbankan di Indonesia:
  - Gunakan *"Pemasukan"* (bukan sekadar Cash In).
  - Gunakan *"Pengeluaran"* (bukan sekadar Cash Out).
  - Gunakan *"Kekayaan Bersih"* atau *"Net Worth"*.
  - Gunakan *"Tagihan Rutin"* untuk Subscriptions.
- **Konfirmasi Aksi Destruktif:** Gunakan peringatan jelas saat menghapus data finansial:
  - *"Hapus Transaksi Ini? Saldo pada rekening Bank Mandiri akan otomatis disesuaikan kembali."*
