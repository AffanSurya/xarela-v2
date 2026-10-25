# 📸 Visual References & Verification Workflow (Xarela V2)

> [!IMPORTANT]
> **ACUAN VISUAL & STANDAR VERIFIKASI:**
> Dokumen ini memuat prinsip visual yang dipinjam dari produk fintech kelas dunia (*Mercury, Ramp, Wise, Linear*) serta alur verifikasi otomatis wajib bagi agent AI sebelum menyerahkan hasil pengerjaan.

---

## 🏛️ 1. Produk Acuan & Prinsip Desain yang Diambil

---

### A. Mercury (mercury.com) — *The Standard for Clean Fintech Banking*
- **Yang Diadopsi:**
  1. **Hierarki Saldo Raksasa:** Saldo utama kas dan kekayaan bersih diletakkan di bagian atas dengan ukuran sangat besar (`text-4xl` hingga `text-5xl`), bobot tebal (`font-bold`), dan font monospaced tabular.
  2. **Kanvas Putih Bersih (Crisp White Canvas):** Latar belakang utama menggunakan putih murni (`#ffffff`), bukan krem atau abu-abu keruh.
  3. **Border Halus Menggantikan Shadow:** Menghilangkan bayangan hitam pekat (*drop shadow*). Pembatas modul hanya menggunakan garis 1px padat dengan warna sangat halus (`border-border`), memberikan kesan kokoh dan terstruktur.
  4. **Disiplin Satu Warna Aksen:** Hanya tombol primer atau link aktif yang menggunakan warna aksen; seluruh data disajikan dalam warna monokrom berbobot tegas.

---

### B. Ramp (ramp.com) — *High-Density Financial Operations*
- **Yang Diadopsi:**
  1. **Tabel Transaksi Berdensitas Tinggi (*High-Density Table*):** Kolom tersusun rapi dengan informasi maksimal tanpa terasa sesak: tanggal, nama merchant, kategori badge, akun dompet, dan nominal.
  2. **Filter Berbentuk Pill Tabs:** Tombol filter waktu dan status berbentuk pil bulat (*rounded-full*) dengan latar belakang halus saat tidak aktif dan tegas saat aktif.
  3. **Drawer Samping untuk Detail:** Saat transaksi diklik, detail informasi (kategori, catatan, tanda terima, akun terkait) terbuka dalam slide-over drawer samping tanpa meninggalkan konteks halaman utama.

---

### C. Wise (wise.com) — *Clarity, Transparency & Mobile Craft*
- **Yang Diadopsi:**
  1. **Kejelasan Rincian Finansial:** Setiap biaya, selisih kurs, atau potongan saldo ditampilkan transparan dalam daftar bullet bergaris vertikal (*stepper breakdown*).
  2. **Warna Semantik yang Tenang:** Menggunakan warna hijau zamrud (*emerald*) yang ramah di mata untuk status sukses/uang masuk, bukan hijau neon menyilaukan.
  3. **Respon Cepat di Layar Mobile:** Seluruh kartu ringkasan memiliki ukuran tap target minimal 44x44px pada layar ponsel.

---

### D. Linear (linear.app) — *Precision Typography & Focused States*
- **Yang Diadopsi:**
  1. **Navigasi Tab Minimalis:** Garis aktif bawah tipis 2px atau penanda pill subtle dengan transisi halus tanpa animasi berlebihan.
  2. **Dark Mode Elegan:** Mode gelap yang tenang menggunakan zinc-charcoal netral, mempertahankan kontras teks putih-keperakan yang nyaman dibaca berjam-jam.
  3. **Interaktivitas Keyboard:** Cincin fokus (`focus-visible:ring-2`) yang presisi di semua elemen tombol dan input.

---

## 🔍 2. Langkah Verifikasi Kualitas Mandiri (Agent Verification Protocol)

Setiap agen AI yang mengerjakan halaman atau komponen diwajibkan melakukan 4 tahap verifikasi berikut:

```mermaid
flowchart TD
    A["1. Tulis / Perbarui Komponen"] --> B["2. Jalankan Typecheck (bun run typecheck)"]
    B --> C["3. Jalankan Linter (bun run lint)"]
    C --> D["4. Verifikasi Visual (Playwright / Viewport Check)"]
    D --> E["5. Audit Checklist Anti-Slop"]
    E --> F["6. Commit Git Bersih"]
```

### Langkah 1: Pemeriksaan Tipe TypeScript
Jalankan perintah berikut menggunakan Bun untuk memastikan tidak ada kesalahan tipe data atau props komponen:
```bash
bun run typecheck
```
*Syarat lulus:* `tsc --noEmit` keluar dengan exit code `0` tanpa ada error.

### Langkah 2: Pemeriksaan Standar Kode (Linting)
Jalankan ESLint untuk memastikan kerapian kode dan ketiadaan unused variables:
```bash
bun run lint
```
*Syarat lulus:* Tidak ada error atau peringatan kritis dari Next.js/React.

### Langkah 3: Verifikasi Visual Lebar Layar (Mobile & Desktop)
Verifikasi bahwa antarmuka tampil sempurna di dua ukuran viewport standar menggunakan Playwright atau pengujian browser lokal:
1. **Desktop Viewport (1440 x 900):**
   - Pastikan sidebar tampil rapi dan konten utama memiliki margin/padding yang cukup.
   - Tidak ada kartu bento yang meregang aneh atau teks bertumpuk.
2. **Mobile Viewport (375 x 812 — iPhone 13/SE):**
   - Pastikan navigasi beralih ke mobile drawer/sheet.
   - **TIDAK ADA horizontal scroll yang tidak disengaja** pada level halaman (body `overflow-x: hidden`).
   - Angka nominal saldo tidak terpotong (ellipsis) secara keliru.

### Langkah 4: Audit Anti-Slop
Buka `docs/anti-slop.md` dan pastikan:
- Semua angka finansial memakai `tabular-nums`.
- Tidak ada emoji sebagai ikon fungsional.
- Tidak ada warna hex `#...` atau nilai arbitrary `px` yang tertinggal.
- Loading skeleton dan empty state sudah terpasang.

---

## 🔄 3. Alur Kerja Bertahap (Micro-Workflows)

> [!TIP]
> **Aturan Emas:** Satu halaman atau satu komponen per prompt. Jangan pernah mencoba mengubah seluruh website dalam satu perintah. Kualitas desain selalu jatuh drastis jika cakupan tugas terlalu besar dalam satu putaran.

1. **Fokus Tunggal:** Tentukan komponen atau halaman spesifik yang akan dikerjakan (contoh: *Halaman Wallets* atau *Komponen TransactionList*).
2. **Implementasi Token:** Gunakan token dari `docs/DESIGN.md` dan komponen dari `docs/components.md`.
3. **Uji Langsung:** Lakukan typecheck dan verifikasi visual.
4. **Git Commit:** Simpan hasil kerja yang sudah bagus dan terverifikasi dengan pesan commit deskriptif:
   ```bash
   git commit -m "feat(ui): redesign wallets page to clean fintech theme"
   ```
