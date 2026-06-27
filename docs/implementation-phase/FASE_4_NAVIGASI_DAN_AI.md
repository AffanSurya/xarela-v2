# Fase 4: Navigasi & AI Integration

> **Prasyarat**: Fase 1-3 selesai (data sudah masuk Net Worth & Wealth Overview).
> **Tujuan**: Buat fitur "mudah ditemukan" (sidebar menu) dan "terlihat oleh AI Assistant" (chat context) + snapshot harian. Setelah fase ini, fitur reksadana selesai sepenuhnya secara fungsional.

---

## 4.1 Sidebar Navigation

### File dimodifikasi: `src/components/dashboard/SidebarNav.tsx`

Tambahkan menu baru setelah "Stocks Portfolio":

```typescript
import { ..., Landmark } from "lucide-react";

// Tambahkan di array navigation[]
{ nameKey: "mutual_funds", href: "/dashboard/mutual-funds", icon: Landmark },
```

### File dimodifikasi: `src/components/dashboard/MobileMenu.tsx`

Tambahkan entry yang sama supaya konsisten di mobile.

---

## 4.2 Snapshot Harian Net Worth

### File dimodifikasi: `src/actions/wealth.ts` — `captureSnapshotAction()`

Sertakan data reksadana dalam snapshot harian:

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

## 4.3 Integrasi AI Chat

### File dimodifikasi: `src/app/api/chat/route.ts`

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

## 4.4 i18n Dictionary

### File dimodifikasi: `src/dictionaries/en.json` dan `src/dictionaries/id.json`

```json
{
  "navigation": {
    "mutual_funds": "Mutual Funds"   // id.json: "Reksadana"
  },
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

## ✅ Definition of Done — Fase 4

- [ ] Menu "Reksadana" muncul di sidebar desktop dan mobile menu, dengan icon `Landmark`
- [ ] Snapshot harian (`captureSnapshotAction`) menyertakan `mutualFundTotal` — cek tabel `historical_net_worth` setelah snapshot, kolomnya terisi benar
- [ ] AI Assistant bisa menjawab pertanyaan tentang portofolio reksadana user (test: tanya "berapa total reksadana saya?" di chat)
- [ ] Breakdown reksadana muncul di ringkasan kekayaan dari AI dengan persentase yang benar
- [ ] Semua label UI (id.json & en.json) sudah lengkap, tidak ada key yang fallback ke raw key

**Lanjut ke**: `FASE_5_VERIFIKASI.md`
