# 🧩 components.md — Inventaris Komponen & Panduan Pemakaian (Xarela V2)

> [!IMPORTANT]
> **ATURAN REUSE-FIRST:**
> **SELALU PERIKSA INVENTARIS INI SEBELUM MEMBUAT KOMPONEN BARU.**
> Dilarang membuat komponen baru apabila fungsi, tata letak, atau elemen yang diinginkan sudah tersedia di inventaris ini. Jika memerlukan variasi tambahan, tambahkan prop opsional (*backward compatible*) ke komponen yang sudah ada.

---

## 🗂️ 1. Katalog Komponen Siap Pakai

Proyek Xarela V2 memiliki inventaris komponen yang sangat kaya di dalam folder `src/components/`. Berikut pembagian dan lokasi penggunaannya:

### A. Komponen Bersama (*Shared Components* — `src/components/shared/`)

| Komponen | Lokasi File | Fungsi & Penggunaan |
|---|---|---|
| **`BentoCard`** | `src/components/shared/BentoCard.tsx` | Kartu bento modular serbaguna. Memiliki slot `title`, `description`, `action` (tombol/badge di kanan atas), dan `children`. Wajib dipakai sebagai pembungkus utama modul data. |
| **`EmptyState`** | `src/components/shared/EmptyState.tsx` | Komponen standar untuk state kosong. Menyediakan ikon representatif, pesan ramah, dan tombol CTA. |
| **`CategoryIcon`** | `src/components/shared/CategoryIcon.tsx` | Menampilkan ikon kategori finansial secara dinamis berdasarkan nama kategori atau string ID (menggunakan Lucide Icons). |
| **`PrivacyToggle`** | `src/components/shared/PrivacyToggle.tsx` | Tombol mata untuk menyalakan/mematikan mode privasi (menyensor saldo finansial). |
| **`PrivacyBlur`** / **`PrivacyMask`** | `src/components/shared/PrivacyBlur.tsx` | Pembungkus angka moneter yang otomatis memburamkan atau mengganti angka menjadi `••••••` saat mode privasi aktif. |
| **`IconPicker`** | `src/components/shared/IconPicker.tsx` | Modal popover untuk memilih ikon kategori saat membuat/mengedit kategori transaksi. |
| **`NavigationProgress`** | `src/components/shared/NavigationProgress.tsx` | Indikator progress bar tipis di bagian atas layar saat transisi rute Next.js. |

---

### B. Komponen Inti Dashboard (`src/components/dashboard/`)

| Komponen | Lokasi File | Fungsi & Penggunaan |
|---|---|---|
| **`BalanceCard`** | `src/components/dashboard/BalanceCard.tsx` | Menampilkan ringkasan saldo kas total, total pemasukan/pengeluaran bulan berjalan, dan daftar saldo akun dompet teratas. |
| **`WealthOverviewCard`** | `src/components/dashboard/WealthOverviewCard.tsx` | Kartu saldo kekayaan bersih (*Net Worth*) dengan metrik perbandingan aset vs liabilitas dan persentase perubahan. |
| **`TransactionList`** | `src/components/dashboard/TransactionList.tsx` | Tabel transaksi interaktif lengkap dengan penanda warna semantik (+ hijau / - merah), tanggal, merchant, kategori, dan tombol aksi per baris. |
| **`TransactionFilters`** | `src/components/dashboard/TransactionFilters.tsx` | Filter multi-parameter untuk transaksi (rentang tanggal, jenis pemasukan/pengeluaran, kategori, dompet). |
| **`TransactionPagination`**| `src/components/dashboard/TransactionPagination.tsx`| Kontrol halaman (Next / Prev / Page number) untuk tabel transaksi. |
| **`BudgetTracker`** | `src/components/dashboard/BudgetTracker.tsx` | Progress bar visual pemakaian anggaran bulanan total dan indikator status batas aman/kritis. |
| **`CategoryBudgetList`** | `src/components/dashboard/CategoryBudgetList.tsx` | Rincian pemakaian anggaran per kategori individual dengan progress bar Tremor. |
| **`SubscriptionList`** | `src/components/dashboard/SubscriptionList.tsx` | Daftar langganan berkala (Netflix, Spotify, Cloud, dll.) dengan tanggal tagihan berikutnya dan siklus pembayaran. |
| **`NetWorthChart`** | `src/components/dashboard/NetWorthChart.tsx` | Grafik garis (*Area/Line Chart*) riwayat tren kekayaan bersih dari waktu ke waktu. |
| **`ExpenseBarChart`** | `src/components/dashboard/ExpenseBarChart.tsx` | Grafik batang pengeluaran bulanan vs pemasukan berbasis Tremor / Recharts. |
| **`CategoryDonutChart`** | `src/components/dashboard/CategoryDonutChart.tsx` | Donut chart alokasi pengeluaran per kategori. |
| **`SidebarNav`** | `src/components/dashboard/SidebarNav.tsx` | Navigasi sidebar desktop dengan item rute aktif, ikon Lucide, dan footer profil user. |
| **`MobileMenu`** | `src/components/dashboard/MobileMenu.tsx` | Sheet/drawer navigasi responsif untuk perangkat mobile. |
| **`DashboardSkeletons`** | `src/components/dashboard/DashboardSkeletons.tsx` | Koleksi skeleton loaders untuk layout dashboard saat data sedang diambil dari server. |

---

### C. Komponen Modal & Dialog (`src/components/dashboard/` & Domain Subfolders)

| Modal Dialog | Lokasi File | Fungsi |
|---|---|---|
| **`CreateTransactionModal`** | `src/components/dashboard/CreateTransactionModal.tsx` | Dialog pencatatan transaksi baru (pemasukan, pengeluaran, atau transfer). |
| **`CreateWalletModal`** | `src/components/dashboard/CreateWalletModal.tsx` | Dialog penambahan rekening bank atau e-wallet baru. |
| **`CreateCategoryModal`** | `src/components/dashboard/CreateCategoryModal.tsx` | Dialog penambahan/pengeditan kategori transaksi beserta batas anggaran. |
| **`CreateSubscriptionModal`**| `src/components/dashboard/CreateSubscriptionModal.tsx`| Dialog pendaftaran tagihan langganan berulang. |
| **`CsvImportModal`** | `src/components/dashboard/CsvImportModal.tsx` | Modal upload dan pemetaan CSV mutasi rekening bank lokal. |
| **`ReconcileWalletModal`** | `src/components/dashboard/ReconcileWalletModal.tsx` | Dialog penyesuaian/sinkronisasi saldo kas nyata dengan catatan sistem. |
| **`ShareWalletModal`** | `src/components/dashboard/ShareWalletModal.tsx` | Dialog kolaborasi dompet bersama (family/team wallet). |
| **`IntelligentReportModal`**| `src/components/dashboard/IntelligentReportModal.tsx`| Modal preview dan export laporan keuangan bulanan. |

---

### D. Komponen Investasi & Wealth (`src/components/wealth/`, `crypto/`, `stocks/`, `mutual-funds/`)

| Komponen | Lokasi File | Fungsi |
|---|---|---|
| **`SavingsGoals`** | `src/components/wealth/SavingsGoals.tsx` | Kartu pemantau progres target tabungan (misal: "Dana Darurat", "Beli Rumah"). |
| **`TopUpGoalModal`** | `src/components/wealth/TopUpGoalModal.tsx` | Dialog penambahan dana tabungan ke target tertentu. |
| **`DebtTracker`** | `src/components/wealth/DebtTracker.tsx` | Pelacakan pinjaman, kartu kredit, cicilan, dan sisa pokok utang. |
| **`PassiveIncomeList`** | `src/components/wealth/PassiveIncomeList.tsx` | Daftar perolehan dividen saham, kupon obligasi, dan yield investasi. |
| **`CryptoChart`** | `src/components/crypto/CryptoChart.tsx` | Grafik harga dan portofolio aset kripto real-time. |
| **`AddCryptoAssetModal`** | `src/components/crypto/AddCryptoAssetModal.tsx` | Modal pencatatan saldo token atau alamat dompet Web3. |
| **`StockTransactionModal`**| `src/components/stocks/StockTransactionModal.tsx` | Dialog pencatatan transaksi beli/jual saham (IHSG / Global). |
| **`MutualFundAllocationChart`**| `src/components/mutual-funds/MutualFundAllocationChart.tsx` | Grafik distribusi portofolio reksadana (Pasar Uang, Pendapatan Tetap, Saham). |

---

### E. Komponen Primitif UI (`src/components/ui/` — shadcn/ui)

- **`Button`** (`button.tsx`): Varian `default` (Slate Navy), `secondary`, `outline`, `ghost`, `destructive`, `link`.
- **`Input`** (`input.tsx`): Input teks standar dengan state focus-ring bersih.
- **`CurrencyInput`** (`currency-input.tsx`): Input khusus nominal mata uang Rupiah dengan formatting otomatis saat mengetik (`Rp 1.000.000`).
- **`Dialog`** (`dialog.tsx`): Modal pop-up dengan backdrop blur halus dan animasi transisi.
- **`DropdownMenu`** (`dropdown-menu.tsx`): Menu popover untuk opsi tindakan (Edit, Hapus, Detail).
- **`Table`** (`table.tsx`): Primitif tabel data (`TableHeader`, `TableBody`, `TableRow`, `TableCell`).
- **`Switch`** (`switch.tsx`): Toggle saklar on/off untuk pengaturan dan preferensi.
- **`MarkdownRenderer`** (`markdown-renderer.tsx`): Renderer konten markdown untuk respons AI Advisor.

---

## 💡 2. Contoh Pola Pemakaian Standar

### Contoh 1: Membungkus Modul dengan `BentoCard`

```tsx
import { BentoCard } from "@/components/shared/BentoCard";
import { Button } from "@/components/ui/button";
import { Plus, Wallet } from "lucide-react";

export function WalletSummaryModule({ wallets }: { wallets: Wallet[] }) {
  return (
    <BentoCard
      title="Dompet & Rekening"
      description="Kelola akun bank dan saldo tunai Anda"
      action={
        <Button variant="outline" size="sm" className="gap-1.5">
          <Plus className="h-4 w-4" />
          <span>Tambah Dompet</span>
        </Button>
      }
    >
      <div className="space-y-3">
        {wallets.map((wallet) => (
          <div
            key={wallet.id}
            className="flex items-center justify-between p-3 rounded-md bg-muted/40 border border-border"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-md bg-background border border-border">
                <Wallet className="h-4 w-4 text-foreground" />
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">{wallet.name}</p>
                <p className="text-xs text-muted-foreground">{wallet.accountNumber}</p>
              </div>
            </div>
            <span className="text-base font-semibold font-mono tabular-nums tracking-tight">
              {formatIDR(wallet.balance)}
            </span>
          </div>
        ))}
      </div>
    </BentoCard>
  );
}
```

### Contoh 2: Menangani Empty State dengan `EmptyState`

```tsx
import { EmptyState } from "@/components/shared/EmptyState";
import { Receipt } from "lucide-react";

export function TransactionEmptyState({ onAdd }: { onAdd: () => void }) {
  return (
    <EmptyState
      icon={Receipt}
      title="Belum Ada Transaksi"
      description="Mulai catat transaksi pengeluaran atau pemasukan pertama Anda untuk memantau arus kas."
      actionLabel="Catat Transaksi Sekarang"
      onAction={onAdd}
    />
  );
}
```

---

## 🛑 3. Kapan Komponen Baru Diizinkan Dibuat?

Komponen baru diizinkan dibuat **hanya jika**:
1. Merupakan fitur baru yang belum ada representasinya sama sekali di inventaris.
2. Tidak dapat dicapai dengan menggabungkan komponen yang sudah ada (`BentoCard` + `Table` + `Button`).
3. Ditempatkan pada subfolder domain yang tepat (misal domain baru di `src/components/<nama-fitur>/`).
