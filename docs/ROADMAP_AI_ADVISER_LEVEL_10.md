# 🚀 Roadmap: Xarela AI Adviser → Level 10 (Certified Financial Planner)

> **Status**: Planning  
> **Last Updated**: 2025-06-25  
> **Current Level**: 8.5/10  
> **Target Level**: 10/10  

---

## 📋 Executive Summary

Audit terhadap *context injection* di [`src/app/api/chat/route.ts`](file:///d:/L/Durian/finku/xarela-v2/src/app/api/chat/route.ts) mengungkapkan bahwa AI Adviser Xarela sudah memiliki pengetahuan holistik yang sangat kaya — mencakup Net Worth, Cash Flow, Investasi (Saham + Kripto), Utang/Piutang, Subscriptions, Savings Goals, dan Passive Income.

Namun, untuk mencapai level setara **Certified Financial Planner (CFP)**, terdapat 4 *blind spots* kritis yang perlu ditutup. Dokumen ini merinci arsitektur teknis untuk masing-masing *action item*.

---

## 🎯 Current AI Knowledge Map (Level 8.5)

| Data Domain | Status | Source Table | Injected to AI |
|---|---|---|---|
| Net Worth (Fiat + Crypto + Stock) | ✅ Complete | `wallets`, `crypto_assets`, `stock_assets` | ✅ Yes |
| Net Worth Historical Trend | ✅ Complete | `historical_net_worth` | ✅ Yes |
| Monthly Cash Flow (Income vs Expense) | ✅ Complete | `transactions` | ✅ Yes |
| MoM Comparison (Month-over-Month) | ✅ Complete | `transactions` (aggregated) | ✅ Yes |
| Category Budget Tracking | ✅ Complete | `category_budgets` | ✅ Yes |
| Daily Burn Rate | ✅ Complete | Computed in route.ts | ✅ Yes |
| Transaction History (Last 50) | ✅ Complete | `transactions` | ✅ Yes |
| Savings Goals + Auto-sync | ✅ Complete | `savings_goals` + `wallets` JOIN | ✅ Yes |
| Debt/Receivables Tracker | ✅ Complete | `debts` | ✅ Yes |
| Subscriptions & Upcoming Alerts | ✅ Complete | `subscriptions` | ✅ Yes |
| Crypto Portfolio | ✅ Complete | `crypto_assets` | ✅ Yes |
| Stock Portfolio + PnL | ✅ Complete | `stock_assets` | ✅ Yes |
| Passive Income History | ✅ Complete | `passive_income` | ✅ Yes |
| Price Alerts | ✅ Complete | `price_alerts` | ✅ Yes |
| Shared Wallets | ✅ Complete | `wallet_shares` | ✅ Yes |
| **Risk Profile / Tolerance** | ❌ Missing | — | ❌ No |
| **Asset Liquidity Status** | ❌ Missing | — | ❌ No |
| **Emergency Fund Engine** | ❌ Missing | — | ❌ No |
| **Obligations (Tax/Insurance)** | ❌ Missing | — | ❌ No |

---

## 🛠️ Action Items (Ordered by Implementation Effort)

---

### Phase 1: Risk Profile & Tolerance (Quick Win) ⚡

**Effort**: Low (~1-2 hours)  
**Impact**: High — AI advice tone fundamentally changes  
**Priority**: 🔴 P0

#### Problem
AI Adviser saat ini memberikan saran yang *one-size-fits-all*. Pengguna konservatif bisa menerima saran untuk *all-in* kripto *micro-cap*, sementara pengguna agresif mungkin mendapat saran terlalu "aman".

#### Technical Plan

##### 1. Schema Change — [`src/db/schema.ts`](file:///d:/L/Durian/finku/xarela-v2/src/db/schema.ts)

Tambahkan ENUM dan kolom baru pada tabel `users`:

```typescript
// New ENUM
export const riskProfileEnum = pgEnum("risk_profile", [
  "CONSERVATIVE",   // Prioritas: capital preservation, deposito, obligasi
  "MODERATE",       // Balanced: mix saham blue chip + obligasi
  "AGGRESSIVE"      // Growth-oriented: saham growth, kripto, high-risk
]);

// Add to users table
export const users = pgTable("users", {
  // ...existing columns...
  riskProfile: riskProfileEnum("risk_profile").default("MODERATE").notNull(),
});
```

##### 2. Migration

```bash
bunx drizzle-kit generate
bunx drizzle-kit push
```

##### 3. Context Injection — [`src/app/api/chat/route.ts`](file:///d:/L/Durian/finku/xarela-v2/src/app/api/chat/route.ts)

Inject `risk_profile` ke `financialDataString`:

```typescript
// After fetching userData
const riskProfileLabels: Record<string, string> = {
  CONSERVATIVE: "Konservatif (Prioritas: keamanan modal, deposito, obligasi)",
  MODERATE: "Moderat (Seimbang: saham blue-chip + obligasi + sedikit kripto)",
  AGGRESSIVE: "Agresif (Orientasi pertumbuhan: saham growth, kripto, high-risk)",
};

// Add to financialDataString
`👤 Profil Risiko Investasi: ${riskProfileLabels[user.riskProfile] || "Belum diatur"}`
```

##### 4. System Prompt Enhancement — [`src/lib/prompts.ts`](file:///d:/L/Durian/finku/xarela-v2/src/lib/prompts.ts)

Tambahkan instruksi di `buildSystemPrompt()`:

```
[ATURAN PROFIL RISIKO]
- Jika profil = CONSERVATIVE: JANGAN rekomendasikan aset kripto micro-cap atau leveraged trading. 
  Fokus pada deposito, obligasi, dan reksa dana pasar uang.
- Jika profil = MODERATE: Rekomendasikan diversifikasi seimbang. 
  Boleh kripto top-10 (BTC/ETH) maks 10-15% portofolio.
- Jika profil = AGGRESSIVE: Boleh rekomendasikan small-cap, DeFi, atau growth stocks, 
  TAPI selalu ingatkan risiko downside.
```

##### 5. UI — Settings Page atau Onboarding

Tambahkan selector di halaman **Settings > Profile** atau **Onboarding Flow**:

```
[🛡️ Conservative] [⚖️ Moderate] [🚀 Aggressive]
```

---

### Phase 2: Asset Liquidity Flag (Dana Pensiun/DPLK) 💧

**Effort**: Low-Medium (~2-3 hours)  
**Impact**: Medium — Enables accurate "Safe-to-Spend" calculation  
**Priority**: 🟡 P1

#### Problem
AI saat ini menghitung semua saldo wallet sebagai "uang yang bisa dipakai". Padahal, uang di kantong pensiun (DPLK/JHT), kripto yang di-*stake* dengan *lock period*, atau deposito berjangka **tidak bisa digunakan untuk belanja sehari-hari**.

#### Technical Plan

##### 1. Schema Change — [`src/db/schema.ts`](file:///d:/L/Durian/finku/xarela-v2/src/db/schema.ts)

Tambahkan boolean flag pada tabel `wallets`:

```typescript
export const wallets = pgTable("wallets", {
  // ...existing columns...
  isLiquid: boolean("is_liquid").default(true).notNull(),
  // true  = Uang cair, bisa dipakai kapan saja (Default)
  // false = Dana terkunci (Pensiun, Deposito Berjangka, Staking Lock)
});
```

##### 2. Context Injection — [`src/app/api/chat/route.ts`](file:///d:/L/Durian/finku/xarela-v2/src/app/api/chat/route.ts)

Update wallet summary dan compute "Safe-to-Spend":

```typescript
// Update wallet query to include isLiquid
const walletSummary = userWallets.map((w) => {
  const isShared = sharedWalletsData.some(sw => sw.walletId === w.id);
  const liquidTag = w.isLiquid ? '' : ' [🔒 Terkunci]';
  return `- ${w.name}${isShared ? ' [Dompet Bersama]' : ''}${liquidTag}: Rp ${Math.round(parseFloat(w.balance || "0")).toLocaleString("id-ID")}`;
}).join("\n");

// New metric: Safe-to-Spend
const liquidFiat = userWallets
  .filter(w => w.isLiquid)
  .reduce((sum, w) => sum + parseFloat(w.balance || "0"), 0);

// Inject to financialDataString
`💰 Uang Cair (Safe-to-Spend): Rp ${Math.round(liquidFiat).toLocaleString("id-ID")}
🔒 Dana Terkunci (Pensiun/Deposito): Rp ${Math.round(fiatNetWorth - liquidFiat).toLocaleString("id-ID")}`
```

##### 3. UI — Wallet Creation/Edit

Tambahkan toggle saat membuat atau mengedit wallet:

```
[💧 Liquid (default)] ←→ [🔒 Locked]
Contoh terkunci: DPLK, JHT, Deposito Berjangka, Staking Lock
```

---

### Phase 3: Emergency Fund Engine (Smart Savings Goal) 🆘

**Effort**: Medium (~3-4 hours)  
**Impact**: High — Core financial planning feature  
**Priority**: 🟡 P1

#### Problem
Setiap *Certified Financial Planner* akan menanyakan: **"Sudahkah kamu punya Dana Darurat?"**. Xarela belum memiliki mekanisme khusus untuk menghitung dan memantau kecukupan dana darurat.

#### Architecture Decision

> **Gunakan Savings Goal yang sudah ada** — bukan sistem terpisah.

Buat satu *Savings Goal* bertipe `SYSTEM` yang bernama **"Emergency Fund"**. Target nominalnya dihitung dinamis berdasarkan rata-rata pengeluaran 3-6 bulan terakhir.

#### Technical Plan

##### 1. Schema Enhancement — [`src/db/schema.ts`](file:///d:/L/Durian/finku/xarela-v2/src/db/schema.ts)

Tambahkan kolom `goalType` pada `savings_goals`:

```typescript
export const goalTypeEnum = pgEnum("goal_type", ["USER", "SYSTEM"]);

export const savingsGoals = pgTable("savings_goals", {
  // ...existing columns...
  goalType: goalTypeEnum("goal_type").default("USER").notNull(),
  // "USER"   = Goal buatan pengguna (Liburan, RAM, dll)
  // "SYSTEM" = Goal otomatis oleh sistem (Emergency Fund)
});
```

##### 2. Server Action — Auto-create Emergency Fund

Buat atau perbarui Emergency Fund Goal secara otomatis:

```typescript
// src/actions/emergency-fund.ts
"use server";

export async function syncEmergencyFundAction() {
  // 1. Hitung rata-rata pengeluaran 6 bulan terakhir
  const avgMonthlyExpense = await computeAvgMonthlyExpense(userId);
  
  // 2. Target Dana Darurat = avgMonthlyExpense × 6
  const targetEmergencyFund = avgMonthlyExpense * 6;
  
  // 3. Cari atau buat Savings Goal bertipe SYSTEM
  const existing = await db.select().from(savingsGoals)
    .where(and(
      eq(savingsGoals.userId, userId),
      eq(savingsGoals.goalType, "SYSTEM")
    )).limit(1);
  
  if (existing.length > 0) {
    // Update target (karena pengeluaran berubah)
    await db.update(savingsGoals)
      .set({ targetAmount: targetEmergencyFund.toString() })
      .where(eq(savingsGoals.id, existing[0].id));
  } else {
    // Create baru
    await db.insert(savingsGoals).values({
      userId,
      name: encrypt("🆘 Emergency Fund"),
      targetAmount: targetEmergencyFund.toString(),
      currentAmount: "0",
      goalType: "SYSTEM",
      priority: -1, // Always on top
    });
  }
}
```

##### 3. Context Injection — Dedicated Section

Tambahkan bagian khusus di `financialDataString`:

```
🆘 Status Dana Darurat (Emergency Fund):
Target: Rp ${target} (= Rata-rata pengeluaran bulanan × 6)
Terkumpul: Rp ${current} (${pct}%)
Status: ${pct >= 100 ? "✅ AMAN" : pct >= 50 ? "⚠️ BELUM CUKUP" : "🚨 KRITIS"}
```

##### 4. UI — Special Card di Wealth Dashboard

Tampilkan kartu khusus di atas daftar Savings Goals biasa:

```
┌─────────────────────────────────────────┐
│  🆘 Emergency Fund          Rp 18.000.000 / Rp 30.000.000  │
│  ████████████░░░░░░░░  60%                                    │
│  ⚠️ Belum cukup! Butuh 2.5 bulan lagi untuk target 6 bulan.  │
└─────────────────────────────────────────┘
```

---

### Phase 4: Obligations (Tax/Insurance/Mandatory Bills) 📜

**Effort**: High (~5-8 hours)  
**Impact**: High — Unlocks "True Disposable Income" calculation  
**Priority**: 🟠 P2

#### Problem
AI saat ini menganggap semua pengeluaran berulang di tabel `subscriptions` memiliki bobot yang sama. Padanya, Netflix (Discretionary) dan BPJS Kesehatan (Mandatory) terlihat setara. Ini menyebabkan AI tidak bisa menghitung **"Gaji Bersih Sesungguhnya"** — yaitu uang yang benar-benar bebas dialokasikan setelah dikurangi kewajiban wajib.

#### Architecture Decision

> **Perluas tabel `subscriptions`** dengan menambahkan klasifikasi *obligation type*, bukan membuat tabel baru. Ini menghindari migrasi data dan perubahan frontend yang masif.

#### Technical Plan

##### 1. Schema Change — [`src/db/schema.ts`](file:///d:/L/Durian/finku/xarela-v2/src/db/schema.ts)

```typescript
export const obligationTypeEnum = pgEnum("obligation_type", [
  "DISCRETIONARY",  // Netflix, Spotify, YouTube Premium (bisa dibatalkan)
  "MANDATORY",      // BPJS, Asuransi Jiwa, Cicilan KPR (wajib bayar)
  "TAX",            // Pajak tahunan, PPh 21
]);

export const subscriptions = pgTable("subscriptions", {
  // ...existing columns...
  obligationType: obligationTypeEnum("obligation_type")
    .default("DISCRETIONARY").notNull(),
});
```

##### 2. Context Injection — True Disposable Income

```typescript
// Compute mandatory vs discretionary
const mandatoryTotal = subscriptionsData
  .filter(s => s.obligationType === "MANDATORY" || s.obligationType === "TAX")
  .reduce((sum, s) => sum + parseFloat(s.amount || "0"), 0);

const discretionaryTotal = subscriptionsData
  .filter(s => s.obligationType === "DISCRETIONARY")
  .reduce((sum, s) => sum + parseFloat(s.amount || "0"), 0);

const trueDisposable = monthlyIncome - mandatoryTotal;

// Inject to financialDataString
`📜 Kewajiban Bulanan Wajib (Mandatory):
Total: Rp ${mandatoryTotal} (BPJS, Asuransi, Cicilan, Pajak)
Gaji Bersih Sesungguhnya (True Disposable): Rp ${trueDisposable}

🎭 Langganan Opsional (Discretionary):
Total: Rp ${discretionaryTotal} (Bisa dibatalkan jika perlu)
Efek: ${((discretionaryTotal / monthlyIncome) * 100).toFixed(1)}% dari gaji habis untuk langganan opsional`
```

##### 3. System Prompt Enhancement

```
[ATURAN TRUE DISPOSABLE INCOME]
- Saat menghitung berapa uang yang BENAR-BENAR bisa diinvestasikan, 
  SELALU kurangi dari "True Disposable Income", BUKAN dari gaji kotor.
- Jika pengguna menanyakan "Berapa yang bisa saya tabung?", 
  jawabannya = True Disposable - Pengeluaran Bulan Ini.
- Jika langganan opsional > 15% dari gaji, WAJIB beri peringatan.
```

##### 4. UI — Subscription Page Enhancement

Di halaman subscriptions, tambahkan badge klasifikasi:

```
[🔴 Mandatory] BPJS Kesehatan       — Rp 150.000/bulan
[🔴 Mandatory] Asuransi Jiwa        — Rp 500.000/bulan  
[🟡 Tax]       Cicilan Pajak PPh 21 — Rp 200.000/bulan
[🟢 Optional]  Netflix              — Rp 186.000/bulan
[🟢 Optional]  Spotify              — Rp 55.000/bulan
```

---

## 📊 Impact Matrix

| Phase | Feature | Effort | Impact | Files Changed |
|---|---|---|---|---|
| 1 | Risk Profile | ⭐ Low | 🔥🔥🔥 High | `schema.ts`, `route.ts`, `prompts.ts`, Settings UI |
| 2 | Asset Liquidity | ⭐⭐ Low-Med | 🔥🔥 Medium | `schema.ts`, `route.ts`, Wallet UI |
| 3 | Emergency Fund | ⭐⭐⭐ Medium | 🔥🔥🔥 High | `schema.ts`, `route.ts`, new action, Wealth UI |
| 4 | Obligations | ⭐⭐⭐⭐ High | 🔥🔥🔥 High | `schema.ts`, `route.ts`, `prompts.ts`, Subscriptions UI |

---

## 🏁 Recommended Execution Order

```
Phase 1 (Risk Profile)     →  Quick win, immediate AI behavior change
  ↓
Phase 2 (Liquidity Flag)   →  Small schema change, big accuracy gain  
  ↓
Phase 3 (Emergency Fund)   →  Leverages existing Savings Goal infra
  ↓
Phase 4 (Obligations)      →  Most complex, but unlocks "True CFP" level
```

> [!IMPORTANT]
> Setelah semua 4 fase diimplementasikan, AI Adviser Xarela akan memiliki pengetahuan setara dengan seorang **Certified Financial Planner** — mampu memberikan saran yang dipersonalisasi berdasarkan profil risiko, menghitung likuiditas aset secara akurat, memantau kecukupan dana darurat, dan membedakan gaji kotor dari disposable income sesungguhnya.

---

## 📎 Related Files

- Schema: [`src/db/schema.ts`](file:///d:/L/Durian/finku/xarela-v2/src/db/schema.ts)
- AI Context Builder: [`src/app/api/chat/route.ts`](file:///d:/L/Durian/finku/xarela-v2/src/app/api/chat/route.ts)
- System Prompt: [`src/lib/prompts.ts`](file:///d:/L/Durian/finku/xarela-v2/src/lib/prompts.ts)
- Savings Actions: [`src/actions/savings.ts`](file:///d:/L/Durian/finku/xarela-v2/src/actions/savings.ts)
- Wealth UI: [`src/components/wealth/`](file:///d:/L/Durian/finku/xarela-v2/src/components/wealth)
