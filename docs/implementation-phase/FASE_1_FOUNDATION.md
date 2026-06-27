# Fase 1: Foundation (Core)

> **Prasyarat**: Tidak ada (titik mulai).
> **Tujuan**: Bangun lapisan data — schema DB, migration, server actions CRUD, dan placeholder API NAB. Belum ada UI sama sekali di fase ini; cukup pastikan backend bisa di-test lewat script/DB client.

---

## 1.1 Database Schema

### File dimodifikasi: `src/db/schema.ts`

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

### Mapping Field ↔ Tampilan Bibit (acuan untuk validasi & label UI nanti)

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

> **Rumus inti**: `currentMarketValue = totalUnits × currentNav` → `unrealizedPnL = currentMarketValue - totalInvested`

### Modifikasi: `historical_net_worth`

Tambahkan kolom untuk tracking net worth presisi (dipakai di Fase 3 & 4, tapi kolomnya harus ada dari sekarang supaya migration tidak perlu dua kali):

```typescript
// Di tabel historicalNetWorth, tambahkan:
mutualFundTotal: numeric("mutual_fund_total", { precision: 20, scale: 2 }).default("0").notNull(),
```

### Modifikasi: `asset_type` Enum

Update untuk mendukung fitur Price Alert (opsional/fase lanjutan, tapi enum-nya disiapkan sekarang):

```typescript
export const assetTypeEnum = pgEnum("asset_type", ["CRYPTO", "STOCK", "MUTUAL_FUND"]);
```

### Migration

```bash
bunx drizzle-kit generate   # Generate migration SQL
bunx drizzle-kit push        # Push ke Neon DB
```

---

## 1.2 Server Actions

### File baru: `src/app/(dashboard)/dashboard/mutual-funds/actions.ts`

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

> Ingat: setiap action wajib diawali `auth()` check sebelum query DB (lihat catatan Security di index).

### Zod Validation Schema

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

## 1.3 NAB Data Source (API Placeholder)

### File baru: `src/lib/mutual-fund-api/index.ts`

Tidak ada API publik gratis yang stabil untuk NAB reksadana Indonesia, jadi strategi utama adalah **manual input**:
- User input NAB manual berdasarkan data di app Bibit (paling reliable, karena NAB Bibit sudah akurat & real-time).
- Tombol "Update NAB" per kartu reksadana (UI-nya dibuat di Fase 2).

Placeholder untuk strategi semi-auto (opsional, fase lanjutan — biarkan return `null` untuk sekarang):

```typescript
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

> Catatan: berbeda dengan saham (Yahoo Finance API gratis & stabil), data NAB reksadana Indonesia tidak punya API publik gratis yang stabil — manual input konsisten dengan filosofi free-tier Xarela.

---

## ✅ Definition of Done — Fase 1

- [ ] `mutualFundTypeEnum` dan tabel `mutual_fund_assets` ada di `schema.ts`
- [ ] Kolom `mutualFundTotal` sudah ditambahkan ke `historicalNetWorth`
- [ ] `assetTypeEnum` sudah include `MUTUAL_FUND`
- [ ] Migration berhasil di-generate dan di-push ke Neon DB (`drizzle-kit generate` + `push` tanpa error)
- [ ] `mutual-funds/actions.ts` berisi 5 server actions (add, update, remove, updateNav, bulkUpdateNav) dengan `auth()` check + Zod validation
- [ ] `mutual-fund-api/index.ts` dibuat dengan placeholder `fetchNavFromPublicSource()`
- [ ] Bisa insert/update/delete row `mutual_fund_assets` lewat action tanpa lewat UI (test manual via script/console)

**Lanjut ke**: `FASE_2_UI_PORTOFOLIO.md`
