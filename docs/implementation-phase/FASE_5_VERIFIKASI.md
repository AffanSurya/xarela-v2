# Fase 5: Verifikasi

> **Prasyarat**: Fase 1-4 selesai. Fitur seharusnya sudah lengkap secara fungsional.
> **Tujuan**: Pastikan semua bagian saling terhubung dengan benar sebelum dianggap "done", dan putuskan pertanyaan terbuka yang menentukan apakah perlu fase tambahan (Fase 6+).

---

## 5.1 Testing Checklist

- [ ] 🧪 **CRUD operations** — add, update, remove reksadana semua berfungsi tanpa error, termasuk edge case (totalUnits/totalInvested/currentNav = 0 atau negatif harus ditolak Zod)
- [ ] 🧪 **Net Worth calculation accuracy** — bandingkan manual: `Σ(totalUnits × currentNav)` semua reksadana harus sama persis dengan angka yang muncul di BalanceCard dan AI chat
- [ ] 🧪 **Wealth Overview card display** — pilar Reksadana tampil benar di berbagai ukuran layar (cek grid 4 kolom tidak pecah di tablet)
- [ ] 🧪 **AI chat context** — AI bisa menyebutkan fund individual (nama, jenis, PnL) dan total reksadana dengan angka yang konsisten dengan dashboard
- [ ] 🧪 **Responsive layout** — halaman `/dashboard/mutual-funds` dan modal-modalnya nyaman dipakai di mobile

---

## 5.2 Pertanyaan Terbuka — Perlu Keputusan

Beberapa pertanyaan ini sebaiknya **sudah dijawab sebelum Fase 1**, tapi kalau terlewat, ini saat terakhir untuk diputuskan sebelum fitur dianggap final:

### 1. Perlu fitur "Top Up" / "Redemption" tracking?
Mencatat riwayat setiap pembelian dan penjualan unit, bukan hanya total saldo.
→ **Kalau "ya"**: perlu tabel transaksi baru (`mutual_fund_transactions`) — ini jadi **Fase 6** terpisah, karena mengubah schema dan logic kalkulasi `totalUnits`/`totalInvested` dari "manual edit" jadi "akumulasi dari transaksi".
→ **Kalau "tidak"**: skip, model saat ini (saldo agregat) sudah cukup.

### 2. Warna `teal` cocok untuk identitas visual reksadana?
Atau lebih prefer warna lain yang belum dipakai (saham=blue, crypto=amber)?
→ Tinggal ganti token warna di Fase 2 & 3 kalau mau ganti, tidak ada dampak struktural.

### 3. Perlu fitur import CSV dari Bibit?
Bibit punya fitur export portofolio yang bisa diimpor otomatis.
→ **Kalau "ya"**: fitur tambahan di luar 5 fase ini — bisa jadi **Fase 7**, perlu parser CSV + mapping kolom Bibit ke schema `mutual_fund_assets`.

### 4. Prioritas fase 2 (auto-sync NAB)?
Apakah manual input sudah cukup, atau auto-sync OJK/scraping jadi prioritas berikutnya?
→ **Kalau "ya"**: lanjutkan implementasi `fetchNavFromPublicSource()` yang masih placeholder dari Fase 1, plus `SyncNavButton.tsx` yang di-skip di Fase 2.

---

## ✅ Definition of Done — Seluruh Fitur

- [ ] Semua checklist testing di atas lulus
- [ ] Keempat pertanyaan di atas sudah dijawab — kalau ada yang "ya", catat sebagai item Fase 6/7 terpisah (jangan dipaksa masuk ke 5 fase ini)
- [ ] Tidak ada regresi di fitur Stocks/Crypto yang sudah ada (karena beberapa file shared dimodifikasi: `WealthOverviewCard.tsx`, `BalanceCard.tsx`, `chat/route.ts`)
