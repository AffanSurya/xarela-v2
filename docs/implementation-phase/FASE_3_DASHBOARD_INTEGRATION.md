# Fase 3: Dashboard Integration

> **Prasyarat**: Fase 1 & 2 selesai (data reksadana sudah bisa diisi & dilihat di halaman sendiri).
> **Tujuan**: Hubungkan data reksadana ke Net Worth, Wealth Overview card, dan dashboard utama. Setelah fase ini, nilai reksadana sudah ikut terhitung di total kekayaan user — tapi belum ada link navigasi & belum masuk konteks AI (itu Fase 4).

---

## 3.1 `dashboard-cache.ts`

### File dimodifikasi: `src/data/dashboard-cache.ts`

Tambahkan cached function baru, mengikuti pola `getCachedStockSummary()` yang sudah ada:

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

> Setelah ini ada, ganti fetch langsung di `mutual-funds/page.tsx` (Fase 2) untuk pakai cache ini juga, supaya satu sumber data dipakai konsisten di seluruh app.

---

## 3.2 `WealthOverviewCard.tsx`

### File dimodifikasi: `src/components/dashboard/WealthOverviewCard.tsx`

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

> Catatan: `href: "/dashboard/mutual-funds"` di sini akan langsung berfungsi karena route-nya sudah dibuat di Fase 2 — tapi user belum bisa menemukan halaman ini lewat sidebar sampai Fase 4.

---

## 3.3 `BalanceCard.tsx`

### File dimodifikasi: `src/components/dashboard/BalanceCard.tsx`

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

---

## 3.4 Dashboard Page

### File dimodifikasi: `src/app/(dashboard)/dashboard/page.tsx`

Fetch `getCachedMutualFundSummary()` paralel dengan summary aset lain (di `Promise.all` yang sudah ada), lalu teruskan sebagai prop ke `WealthOverviewCard` dan `BalanceCard`.

---

## ✅ Definition of Done — Fase 3

- [ ] `getCachedMutualFundSummary()` ada dan dipanggil dari dashboard page
- [ ] Pilar Reksadana muncul di `WealthOverviewCard` dengan warna teal, badge jumlah produk, dan indikator PnL
- [ ] Grid Wealth Overview berubah jadi 4 kolom (`lg:grid-cols-4`) tanpa merusak layout pilar lain
- [ ] `BalanceCard` (Total Net Worth) sudah memasukkan `mutualFundTotal` — coba tambah 1 reksadana, pastikan Net Worth bertambah sesuai market value-nya
- [ ] Klik pilar Reksadana di Wealth Overview berhasil navigasi ke `/dashboard/mutual-funds`

**Lanjut ke**: `FASE_4_NAVIGASI_DAN_AI.md`
