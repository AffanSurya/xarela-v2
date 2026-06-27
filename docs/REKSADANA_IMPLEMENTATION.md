# 🏦 Reksadana (Mutual Fund) Implementation Plan — Xarela V2

> **Status**: Draft — Menunggu Persetujuan
> **Primary Use Case**: Memantau investasi Reksadana di **Bibit** dan platform lainnya
> **Author**: Antigravity AI Agent
> **Date**: 2026-06-27

---

## 📋 Ringkasan

Fitur ini menambahkan dukungan penuh untuk **Reksadana (Mutual Fund)** sebagai kelas aset baru di Xarela, sejajar dengan Crypto dan Saham yang sudah ada. Dirancang khusus agar data yang diinput sesuai dengan apa yang dilihat pengguna di aplikasi **Bibit**.

### Tujuan Utama
1. Mencatat kepemilikan reksadana (produk, jumlah unit, total investasi)
2. Melacak NAB (Nilai Aktiva Bersih / NAV) terkini untuk menghitung profit/loss
3. Mengintegrasikan nilai reksadana ke dalam perhitungan **Net Worth** dan **Wealth Overview**
4. Menampilkan portofolio reksadana di halaman khusus dengan UI premium dark mode
5. Memberi konteks reksadana ke **Xarela AI Assistant**

---

## 🗂️ Arsitektur & Pola yang Diikuti

Implementasi mengikuti pola yang **100% konsisten** dengan fitur Saham (Stock) yang sudah ada:

| Layer | Stocks (Existing) | Reksadana (New) |
|---|---|---|
| **Schema** | `stockAssets` table | `mutualFundAssets` table |
| **Server Actions** | `stocks/actions.ts` | `mutual-funds/actions.ts` |
| **External API** | `lib/stock-api/` (Yahoo Finance) | `lib/mutual-fund-api/` (OJK / scraping NAB) |
| **Page Route** | `dashboard/stocks/page.tsx` | `dashboard/mutual-funds/page.tsx` |
| **Components** | `components/stocks/` | `components/mutual-funds/` |
| **Dashboard Cache** | `getCachedStockSummary()` | `getCachedMutualFundSummary()` |
| **Wealth Overview** | Stock pillar card | Mutual Fund pillar card |
| **AI Chat Context** | Portofolio Saham section | Portofolio Reksadana section |

---

## 1️⃣ Database Schema

### Tabel Baru: `mutual_fund_assets`

Ditambahkan di `src/db/schema.ts`:

```typescript
export const mutualFundTypeEnum = pgEnum("mutual_fund_type", [
  "PASAR_UANG",        // Reksa Dana Pasar Uang (RDPU) — Risiko Rendah
  "PENDAPATAN_TETAP",  // Reksa Dana Pendapatan Tetap (RDPT) — Risiko Menengah
  "CAMPURAN",          // Reksa Dana Campuran — Risiko Menengah-Tinggi
  "SAHAM",             // Reksa Dana Saham — Risiko Tinggi
  "INDEX",             // Reksa Dana Index
]);

export const mutualFundAssets = pgTable("mutual_fund_assets", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  
  // Identitas Produk (sesuai tampilan di Bibit)
  fundName: text("fund_name").notNull(),             // e.g. "Sucorinvest Sharia Money Market Fund"
  managerName: text("manager_name"),                  // e.g. "Sucorinvest Asset Management"
  fundType: mutualFundTypeEnum("fund_type").notNull(),
  platform: text("platform").default("Bibit"),        // e.g. "Bibit", "Bareksa", "Ajaib"
  
  // Data Kepemilikan (diisi manual dari info Bibit)
  totalUnits: numeric("total_units", { precision: 20, scale: 4 }).default("0").notNull(),
  totalInvested: numeric("total_invested", { precision: 20, scale: 2 }).default("0").notNull(),
  
  // NAB (Nilai Aktiva Bersih) — di-update manual atau via sync
  currentNav: numeric("current_nav", { precision: 20, scale: 4 }).default("0").notNull(),
  navDate: timestamp("nav_date", { mode: "date" }),   // Tanggal NAB terakhir di-update
  
  // Metadata
  currency: text("currency").default("IDR").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});
```

### Penjelasan Field & Mapping ke Bibit

| Field di Schema | Info di Bibit | Contoh |
|---|---|---|
| `fundName` | Nama produk reksadana | "Sucorinvest Sharia Money Market Fund" |
| `managerName` | Manajer Investasi | "Sucorinvest Asset Management" |
| `fundType` | Kategori (RDPU/RDPT/RDC/RDS) | `PASAR_UANG` |
| `platform` | Aplikasi tempat beli | "Bibit" |
| `totalUnits` | "Unit Penyertaan" di Bibit | 1523.4567 |
| `totalInvested` | "Total Investasi" / "Modal" di Bibit | 5000000 |
| `currentNav` | "NAB/Unit" terbaru | 1250.5432 |
| `navDate` | Tanggal NAB terbaru | 2026-06-26 |

> **Perhitungan Nilai Pasar**: `currentMarketValue = totalUnits × currentNav`
> **Perhitungan PnL**: `unrealizedPnL = currentMarketValue - totalInvested`

### Modifikasi: `historical_net_worth`

Tambahkan kolom `mutual_fund_total` untuk tracking net worth yang presisi:

```typescript
// Di tabel historicalNetWorth, tambahkan:
mutualFundTotal: numeric("mutual_fund_total", { precision: 20, scale: 2 }).default("0").notNull(),
```

### Modifikasi: `asset_type` Enum

Update untuk mendukung fitur Price Alert (opsional/fase 2):

```typescript
export const assetTypeEnum = pgEnum("asset_type", ["CRYPTO", "STOCK", "MUTUAL_FUND"]);
```

### Migration Plan

```bash
bunx drizzle-kit generate   # Generate migration SQL
bunx drizzle-kit push        # Push ke Neon DB
```

---

## 2️⃣ Server Actions

### File Baru: `src/app/(dashboard)/dashboard/mutual-funds/actions.ts`

```typescript
"use server";

// === addMutualFundAction ===
// Input: fundName, managerName, fundType, platform, totalUnits, totalInvested, currentNav
// Validasi: Zod schema, totalUnits > 0, totalInvested > 0
// Logic: Insert ke mutualFundAssets
// Revalidate: /dashboard/mutual-funds

// === updateMutualFundAction ===
// Input: id, totalUnits, totalInvested, currentNav
// Logic: Update record yang ada
// Revalidate: /dashboard/mutual-funds

// === removeMutualFundAction ===
// Input: id
// Logic: Delete dari mutualFundAssets
// Revalidate: /dashboard/mutual-funds

// === updateNavAction (Sync NAB) ===
// Input: id, newNav
// Logic: Update currentNav dan navDate ke hari ini
// Revalidate: /dashboard/mutual-funds

// === bulkUpdateNavAction ===
// Input: Array<{ id, nav }>
// Logic: Batch update NAB semua reksadana sekaligus
// Revalidate: /dashboard/mutual-funds
```

### Zod Validation Schemas

```typescript
const AddMutualFundSchema = z.object({
  fundName: z.string().min(1, "Nama produk wajib diisi"),
  managerName: z.string().optional(),
  fundType: z.enum(["PASAR_UANG", "PENDAPATAN_TETAP", "CAMPURAN", "SAHAM", "INDEX"]),
  platform: z.string().default("Bibit"),
  totalUnits: z.coerce.number().positive("Unit harus lebih dari 0"),
  totalInvested: z.coerce.number().positive("Investasi harus lebih dari 0"),
  currentNav: z.coerce.number().positive("NAB harus lebih dari 0"),
});
```

---

## 3️⃣ NAB Data Source (API)

### File Baru: `src/lib/mutual-fund-api/index.ts`

Tidak ada API publik gratis yang stabil untuk NAB reksadana Indonesia. Strategi:

### Strategi Utama: **Manual Input** (Fase 1)
- Pengguna menginput NAB secara manual berdasarkan data di aplikasi Bibit
- Ini adalah pendekatan paling reliable karena NAB di Bibit sudah akurat & real-time
- Tombol "Update NAB" di setiap kartu reksadana

### Strategi Opsional: **Semi-Auto via OJK Data** (Fase 2)
```typescript
// Scraping sederhana dari sumber publik OJK (jika available)
export async function fetchNavFromPublicSource(fundName: string): Promise<{
  nav: number;
  date: string;
} | null> {
  // Implementasi opsional — bergantung pada ketersediaan API publik
  // Sumber potensial: 
  //   - BAPEPAM/OJK Public API (jika ada)
  //   - infovesta.com / pusatdata.kontan.co.id (scraping)
  // Untuk sekarang, return null (manual input priority)
  return null;
}
```

> **Catatan Penting**: Berbeda dengan saham (Yahoo Finance API tersedia gratis), data NAB reksadana Indonesia tidak memiliki API publik gratis yang stabil. Maka pendekatan **manual input** adalah yang paling tepat, konsisten dengan filosofi free-tier Xarela.

---

## 4️⃣ UI Components

### File Baru: `src/components/mutual-funds/`

#### 4.1 `AddMutualFundModal.tsx`

Modal dialog untuk menambahkan reksadana baru. Field yang ditampilkan:

```
┌──────────────────────────────────────────┐
│          Tambah Reksadana                │
│                                          │
│  Platform:  [Bibit ▼] [Bareksa] [Lain]  │
│                                          │
│  Jenis Reksadana:                        │
│  [RDPU] [RDPT] [Campuran] [Saham] [Idx] │
│                                          │
│  Nama Produk Reksadana:                  │
│  [e.g. Sucorinvest Sharia MMF        ]  │
│                                          │
│  Manajer Investasi (Opsional):           │
│  [e.g. Sucorinvest AM                ]  │
│                                          │
│  ┌──────────────┐ ┌──────────────────┐  │
│  │ Total Unit   │ │ Total Investasi  │  │
│  │ [1523.4567 ] │ │ [Rp 5.000.000 ] │  │
│  └──────────────┘ └──────────────────┘  │
│                                          │
│  NAB/Unit Terkini:                       │
│  [Rp 1.250,5432                       ]  │
│                                          │
│  ℹ️ Masukkan data sesuai yang tertera   │
│     di aplikasi Bibit Anda               │
│                                          │
│          [Cancel]  [💾 Simpan]           │
└──────────────────────────────────────────┘
```

**Design Guidelines:**
- Warna aksen: `teal-500` (membedakan dari saham=`blue`, crypto=`amber`)
- Toggle jenis reksadana menggunakan button group (mirip market toggle di AddStockModal)
- Setiap jenis reksadana memiliki label risiko (Rendah/Menengah/Tinggi)
- Input NAB mendukung 4 desimal

#### 4.2 `UpdateNavModal.tsx`

Modal ringkas untuk update NAB satu produk:

```
┌──────────────────────────────────────────┐
│  Update NAB — Sucorinvest Sharia MMF    │
│                                          │
│  NAB Saat Ini: Rp 1.250,5432            │
│  Terakhir Update: 25 Jun 2026           │
│                                          │
│  NAB Baru:                               │
│  [Rp 1.255,1234                       ]  │
│                                          │
│          [Cancel]  [💾 Update]           │
└──────────────────────────────────────────┘
```

#### 4.3 `RemoveMutualFundButton.tsx`

Tombol hapus dengan konfirmasi — identik dengan `RemoveStockButton.tsx`.

#### 4.4 `SyncNavButton.tsx`

Tombol untuk trigger bulk update NAB (fase 2, jika API tersedia).

---

## 5️⃣ Halaman Portofolio Reksadana

### File Baru: `src/app/(dashboard)/dashboard/mutual-funds/page.tsx`

Layout mengikuti pola **identik** dengan `stocks/page.tsx`:

```
┌──────────────────────────────────────────────────────────┐
│  📊 Portofolio Reksadana                                │
│  Pantau investasi reksadana Anda di Bibit dan platform  │
│  lainnya.                                   [+ Tambah]  │
├──────────────────────────────────────────────────────────┤
│                                                          │
│  ┌─────────────────────────────┐  ┌───────────────────┐ │
│  │ TOTAL NILAI PASAR           │  │ TOTAL PRODUK      │ │
│  │                             │  │                   │ │
│  │ Rp 15.234.567              │  │       4           │ │
│  │ ▲ +Rp 1.234.567 (+8.81%)  │  │  Produk Aktif     │ │
│  │                             │  │                   │ │
│  │ Total Investasi:            │  │                   │ │
│  │ Rp 14.000.000              │  │                   │ │
│  └─────────────────────────────┘  └───────────────────┘ │
│                                                          │
│  ┌──────────────────────────────────────────────────────┐│
│  │ 📋 HOLDINGS                                         ││
│  │──────────────────────────────────────────────────────││
│  │                                                      ││
│  │  🟢 Sucorinvest Sharia MMF           Rp 5.125.000  ││
│  │     RDPU • Bibit                     +2.50% ▲       ││
│  │     1523.45 unit • NAB: 3.365,12                    ││
│  │     25 Jun 2026                     [Update] [🗑️]  ││
│  │                                                      ││
│  │  🟡 BNP Paribas Prima II             Rp 4.800.000  ││
│  │     Pendapatan Tetap • Bibit          +3.22% ▲      ││
│  │     2100.00 unit • NAB: 2.285,71                    ││
│  │     25 Jun 2026                     [Update] [🗑️]  ││
│  │                                                      ││
│  │  🟠 Manulife Dana Campuran            Rp 3.200.000 ││
│  │     Campuran • Bibit                  -1.50% ▼      ││
│  │     850.25 unit • NAB: 3.763,73                     ││
│  │     24 Jun 2026                     [Update] [🗑️]  ││
│  │                                                      ││
│  │  🔴 Schroder Dana Prestasi Plus       Rp 2.109.567 ││
│  │     Saham • Bibit                    +12.50% ▲      ││
│  │     320.00 unit • NAB: 6.592,40                     ││
│  │     25 Jun 2026                     [Update] [🗑️]  ││
│  │                                                      ││
│  └──────────────────────────────────────────────────────┘│
└──────────────────────────────────────────────────────────┘
```

### Color Coding per Jenis Reksadana

| Jenis | Color | Badge | Risiko |
|---|---|---|---|
| RDPU (Pasar Uang) | `emerald-500` 🟢 | `bg-emerald-500/10 text-emerald-400` | Rendah |
| RDPT (Pendapatan Tetap) | `amber-500` 🟡 | `bg-amber-500/10 text-amber-400` | Menengah |
| Campuran | `orange-500` 🟠 | `bg-orange-500/10 text-orange-400` | Menengah-Tinggi |
| Saham | `rose-500` 🔴 | `bg-rose-500/10 text-rose-400` | Tinggi |
| Index | `blue-500` 🔵 | `bg-blue-500/10 text-blue-400` | Bervariasi |

---

## 6️⃣ Integrasi Dashboard

### 6.1 Modifikasi `WealthOverviewCard.tsx`

Tambahkan pilar ke-4 untuk Reksadana:

```typescript
// Props baru
interface MutualFundSummary {
  totalMarketValue: number;
  totalInvested: number;
  count: number;
}

// Pillar baru di array pillars[]
{
  label: t("dashboard.wealth_overview.mutual_funds") || "Mutual Funds",
  icon: <Landmark className="h-4 w-4" />,     // atau PieChart
  value: mutualFunds.totalMarketValue,
  color: "text-teal-400",
  bgColor: "bg-teal-500/10 border-teal-500/20",
  iconBg: "bg-teal-500/15",
  href: "/dashboard/mutual-funds",
  badge: mutualFunds.count > 0 ? `${mutualFunds.count} produk` : null,
  pnl: mutualFunds.totalInvested > 0 ? { value: mfPnL, pct: mfPnLPct, isProfit: isMfProfit } : null,
}
```

Grid berubah dari `sm:grid-cols-3` menjadi `sm:grid-cols-2 lg:grid-cols-4`.

### 6.2 Modifikasi `dashboard-cache.ts`

Tambahkan cached function baru:

```typescript
export const getCachedMutualFundSummary = cache(async (userId: string) => {
  const mfAssets = await db.select()
    .from(mutualFundAssets)
    .where(eq(mutualFundAssets.userId, userId));
  
  return {
    totalMarketValue: mfAssets.reduce((sum, a) => 
      sum + Number(a.totalUnits) * Number(a.currentNav), 0),
    totalInvested: mfAssets.reduce((sum, a) => 
      sum + Number(a.totalInvested), 0),
    count: mfAssets.length,
  };
});
```

### 6.3 Modifikasi `BalanceCard.tsx`

Tambahkan `mutualFundTotal` ke kalkulasi Net Worth:

```typescript
// Props tambahan
mutualFundTotal?: number;

// Kalkulasi Net Worth yang diperbarui
const totalNetWorth = optTotalWalletBalance 
  + totalReceivable 
  - totalPayable 
  + cryptoTotal 
  + stockTotal 
  + mutualFundTotal;   // ← BARU
```

### 6.4 Modifikasi `captureSnapshotAction()` di `actions/wealth.ts`

Sertakan data reksadana dalam snapshot harian Net Worth:

```typescript
// Fetch mutual fund data
const mfAssets = await db.select()
  .from(mutualFundAssets)
  .where(eq(mutualFundAssets.userId, userId));
const mutualFundTotal = mfAssets.reduce((sum, a) => 
  sum + Number(a.totalUnits) * Number(a.currentNav), 0);

const grandTotal = fiatTotal + cryptoTotal + stockTotal + mutualFundTotal;

await db.insert(historicalNetWorth).values({
  userId,
  fiatTotal: fiatTotal.toString(),
  cryptoTotal: cryptoTotal.toString(),
  stockTotal: stockTotal.toString(),
  mutualFundTotal: mutualFundTotal.toString(),  // ← BARU
  grandTotal: grandTotal.toString(),
});
```

---

## 7️⃣ Sidebar Navigation

### Modifikasi `SidebarNav.tsx`

Tambahkan menu baru setelah "Stocks Portfolio":

```typescript
import { ..., Landmark } from "lucide-react";

// Tambahkan di array navigation[]
{ nameKey: "mutual_funds", href: "/dashboard/mutual-funds", icon: Landmark },
```

### Modifikasi i18n dictionaries

```json
// en.json
"navigation": {
  ...
  "mutual_funds": "Mutual Funds"
}

// id.json
"navigation": {
  ...
  "mutual_funds": "Reksadana"
}
```

---

## 8️⃣ Integrasi AI Chat

### Modifikasi `src/app/api/chat/route.ts`

Tambahkan data reksadana ke konteks finansial AI:

```typescript
// 1. Fetch data di Promise.all
const mutualFundsData = await db.select()
  .from(mutualFundAssets)
  .where(eq(mutualFundAssets.userId, userId));

// 2. Hitung summary
const mutualFundNetWorth = mutualFundsData.reduce((sum, a) => 
  sum + Number(a.totalUnits) * Number(a.currentNav), 0);

// 3. Format string untuk prompt
const mutualFundsSummary = mutualFundsData.length > 0
  ? mutualFundsData.map(a => {
      const marketValue = Number(a.totalUnits) * Number(a.currentNav);
      const pnl = marketValue - Number(a.totalInvested);
      const pnlPct = Number(a.totalInvested) > 0 
        ? (pnl / Number(a.totalInvested) * 100).toFixed(2) : "0";
      const typeLabels: Record<string, string> = {
        PASAR_UANG: "RDPU", PENDAPATAN_TETAP: "RDPT",
        CAMPURAN: "Campuran", SAHAM: "RD Saham", INDEX: "Index"
      };
      return `- ${a.fundName} (${typeLabels[a.fundType] || a.fundType}): ` +
        `${a.totalUnits} unit × NAB Rp ${Number(a.currentNav).toLocaleString("id-ID")} = ` +
        `Rp ${Math.round(marketValue).toLocaleString("id-ID")} | ` +
        `PnL: ${pnl >= 0 ? '+' : ''}${pnlPct}% (Rp ${Math.round(pnl).toLocaleString("id-ID")}) | ` +
        `Platform: ${a.platform}`;
    }).join("\n")
  : "Belum ada aset reksadana.";

// 4. Tambahkan ke financialDataString
// Setelah "📈 Portofolio Saham:" section
`
🏦 Portofolio Reksadana:
${mutualFundsSummary}
`

// 5. Update Net Worth calculation
const totalNetWorth = fiatNetWorth + cryptoNetWorth + stockNetWorth + mutualFundNetWorth;

// 6. Tambahkan breakdown reksadana di ringkasan kekayaan
`- Reksadana: Rp ${Math.round(mutualFundNetWorth).toLocaleString("id-ID")} (${mutualFundPct}%)`
```

---

## 9️⃣ i18n Dictionary Keys

### Tambahkan di `en.json` dan `id.json`

```json
{
  "dashboard": {
    "wealth_overview": {
      "mutual_funds": "MUTUAL FUNDS"
    },
    "wealth": {
      "mutual_fund_portfolio": "Mutual Fund Portfolio",
      "mutual_fund_desc": "Track your mutual fund investments on Bibit and other platforms.",
      "add_mutual_fund": "Add Mutual Fund",
      "fund_name": "Fund Product Name",
      "fund_manager": "Fund Manager (Optional)",
      "fund_type": "Fund Type",
      "platform": "Platform",
      "total_units": "Total Units",
      "total_invested": "Total Invested",
      "current_nav": "Current NAV/Unit",
      "nav_updated": "NAV Updated",
      "update_nav": "Update NAV",
      "rdpu": "Money Market (RDPU)",
      "rdpt": "Fixed Income (RDPT)",
      "campuran": "Balanced (Mixed)",
      "rd_saham": "Equity (Stock Fund)",
      "rd_index": "Index Fund",
      "risk_low": "Low Risk",
      "risk_medium": "Medium Risk",
      "risk_medium_high": "Medium-High Risk",
      "risk_high": "High Risk",
      "no_mutual_funds": "No Mutual Fund Holdings",
      "no_mutual_funds_desc": "Add your first mutual fund to start tracking your Bibit portfolio.",
      "nav_input_hint": "Enter data as shown in your Bibit app",
      "products": "products",
      "units": "units"
    }
  }
}
```

---

## 🔟 Daftar File yang Perlu Dibuat / Dimodifikasi

### File Baru (6 files)

| # | Path | Deskripsi |
|---|---|---|
| 1 | `src/app/(dashboard)/dashboard/mutual-funds/page.tsx` | Halaman portofolio reksadana |
| 2 | `src/app/(dashboard)/dashboard/mutual-funds/actions.ts` | Server actions CRUD + update NAB |
| 3 | `src/components/mutual-funds/AddMutualFundModal.tsx` | Modal tambah reksadana |
| 4 | `src/components/mutual-funds/UpdateNavModal.tsx` | Modal update NAB |
| 5 | `src/components/mutual-funds/RemoveMutualFundButton.tsx` | Tombol hapus |
| 6 | `src/lib/mutual-fund-api/index.ts` | Placeholder API + helper types |

### File yang Dimodifikasi (9 files)

| # | Path | Perubahan |
|---|---|---|
| 1 | `src/db/schema.ts` | + `mutualFundTypeEnum` + `mutualFundAssets` table + `mutualFundTotal` di historicalNetWorth + update `assetTypeEnum` |
| 2 | `src/data/dashboard-cache.ts` | + `getCachedMutualFundSummary()` |
| 3 | `src/components/dashboard/WealthOverviewCard.tsx` | + pilar Reksadana, update grid cols, update grandTotal |
| 4 | `src/components/dashboard/BalanceCard.tsx` | + `mutualFundTotal` prop, update Net Worth calc |
| 5 | `src/components/dashboard/SidebarNav.tsx` | + menu "Reksadana" |
| 6 | `src/components/dashboard/MobileMenu.tsx` | + menu "Reksadana" |
| 7 | `src/app/(dashboard)/dashboard/page.tsx` | + fetch & pass mutualFundSummary |
| 8 | `src/actions/wealth.ts` | + include reksadana di `captureSnapshotAction()` |
| 9 | `src/app/api/chat/route.ts` | + fetch, calculate, & inject reksadana context ke AI prompt |

### i18n Files

| # | Path |
|---|---|
| 1 | `src/dictionaries/en.json` |
| 2 | `src/dictionaries/id.json` |

---

## 📐 Urutan Implementasi yang Disarankan

### Fase 1: Foundation (Core)
1. ✏️ Update `schema.ts` — tambah tabel + enum + migration
2. ✏️ Buat `mutual-funds/actions.ts` — CRUD server actions
3. ✏️ Buat `mutual-fund-api/index.ts` — types & placeholder

### Fase 2: UI Portfolio Page
4. ✏️ Buat `AddMutualFundModal.tsx`
5. ✏️ Buat `UpdateNavModal.tsx`
6. ✏️ Buat `RemoveMutualFundButton.tsx`
7. ✏️ Buat `mutual-funds/page.tsx` — halaman portofolio lengkap

### Fase 3: Dashboard Integration
8. ✏️ Update `dashboard-cache.ts` — cached summary
9. ✏️ Update `WealthOverviewCard.tsx` — pilar baru
10. ✏️ Update `BalanceCard.tsx` — Net Worth calc
11. ✏️ Update `page.tsx` (dashboard) — pass data

### Fase 4: Navigation & AI
12. ✏️ Update `SidebarNav.tsx` + `MobileMenu.tsx`
13. ✏️ Update `chat/route.ts` — AI context
14. ✏️ Update `wealth.ts` — snapshot harian
15. ✏️ Update i18n dictionaries

### Fase 5: Verification
16. 🧪 Test CRUD operations
17. 🧪 Test Net Worth calculation accuracy
18. 🧪 Test Wealth Overview card display
19. 🧪 Test AI chat context
20. 🧪 Test responsive layout

---

## ⚠️ Pertimbangan Penting

### Free-Tier Compliance ✅
- Tidak memerlukan API berbayar — input manual dari Bibit
- Tidak ada background job tambahan yang berat
- Skema DB sederhana, tidak membebani connection pool Neon DB

### Data Accuracy
- NAB di-update manual oleh pengguna (paling akurat)
- Tidak ada auto-sync yang bisa stale/error
- Tanggal NAB (`navDate`) dicatat untuk transparansi

### Security
- Semua server actions dilindungi `auth()` check
- Input divalidasi via Zod schemas
- Tidak ada API key/secret yang perlu disimpan (berbeda dengan crypto)

---

## ❓ Pertanyaan Terbuka untuk User

1. **Apakah perlu fitur "Top Up" / "Redemption" tracking?**
   → Mencatat riwayat setiap pembelian dan penjualan unit, bukan hanya total saldo.

2. **Apakah warna `teal` cocok untuk identitas visual reksadana?**
   → Atau lebih prefer warna lain yang belum dipakai?

3. **Apakah ingin fitur import CSV dari Bibit?**
   → Bibit memiliki fitur export portofolio, bisa diimpor otomatis.

4. **Prioritas fase 2 (auto-sync NAB)?**
   → Atau manual input sudah cukup untuk kebutuhan saat ini?
