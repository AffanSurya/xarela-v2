# Fase 2: UI Portfolio Page

> **Prasyarat**: Fase 1 selesai (server actions sudah bisa dipanggil, schema sudah ada).
> **Tujuan**: Bangun semua komponen UI untuk CRUD reksadana + halaman portofolio penuh. Setelah fase ini, user sudah bisa tambah/lihat/update/hapus reksadana lewat browser — fitur ini sudah "berdiri sendiri" walau belum terhubung ke dashboard utama.

---

## 2.1 Design Tokens

- **Warna aksen**: `teal-500` (membedakan dari saham = `blue`, crypto = `amber`)
- Toggle jenis reksadana pakai button group (mirip market toggle di `AddStockModal`)
- Setiap jenis reksadana punya label risiko (Rendah / Menengah / Tinggi)
- Input NAB mendukung 4 desimal

### Color Coding per Jenis Reksadana

| Jenis | Color | Badge Class | Risiko |
|---|---|---|---|
| RDPU (Pasar Uang) | `emerald-500` 🟢 | `bg-emerald-500/10 text-emerald-400` | Rendah |
| RDPT (Pendapatan Tetap) | `amber-500` 🟡 | `bg-amber-500/10 text-amber-400` | Menengah |
| Campuran | `orange-500` 🟠 | `bg-orange-500/10 text-orange-400` | Menengah-Tinggi |
| Saham | `rose-500` 🔴 | `bg-rose-500/10 text-rose-400` | Tinggi |
| Index | `blue-500` 🔵 | `bg-blue-500/10 text-blue-400` | Bervariasi |

---

## 2.2 `AddMutualFundModal.tsx`

### File baru: `src/components/mutual-funds/AddMutualFundModal.tsx`

Modal dialog untuk menambahkan reksadana baru. Field:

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

Submit memanggil `addMutualFundAction` dari Fase 1.

---

## 2.3 `UpdateNavModal.tsx`

### File baru: `src/components/mutual-funds/UpdateNavModal.tsx`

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

Submit memanggil `updateNavAction` dari Fase 1.

---

## 2.4 `RemoveMutualFundButton.tsx`

### File baru: `src/components/mutual-funds/RemoveMutualFundButton.tsx`

Tombol hapus dengan konfirmasi — identik strukturnya dengan `RemoveStockButton.tsx` yang sudah ada. Memanggil `removeMutualFundAction`.

> `SyncNavButton.tsx` (trigger bulk update NAB) **di-skip di fase ini** — itu masuk fase lanjutan kalau opsi auto-sync OJK (lihat Fase 5, pertanyaan #4) dijawab "ya".

---

## 2.5 Halaman Portofolio Reksadana

### File baru: `src/app/(dashboard)/dashboard/mutual-funds/page.tsx`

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

Page ini fetch langsung dari `mutualFundAssets` (belum perlu cache — cache baru masuk di Fase 3) dan render list holdings + 2 kartu summary (Total Nilai Pasar, Total Produk).

---

## ✅ Definition of Done — Fase 2

- [ ] `AddMutualFundModal.tsx` bisa insert reksadana baru, muncul di list tanpa refresh manual (revalidate jalan)
- [ ] `UpdateNavModal.tsx` bisa update NAB + tanggal, market value otomatis re-kalkulasi
- [ ] `RemoveMutualFundButton.tsx` bisa hapus row dengan konfirmasi
- [ ] `mutual-funds/page.tsx` menampilkan summary card (Total Nilai Pasar, Total Produk) + list holdings dengan warna sesuai jenis reksadana
- [ ] PnL per item (warna hijau/merah sesuai untung/rugi) tampil benar
- [ ] Halaman bisa diakses langsung via URL `/dashboard/mutual-funds` (belum ada di sidebar — itu Fase 4) dan berfungsi penuh secara mandiri

**Lanjut ke**: `FASE_3_DASHBOARD_INTEGRATION.md`
