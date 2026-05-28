# Xarela UI/UX & Frontend Design Guidelines

Dokumen ini memuat standar gaya visual, arsitektur antarmuka, dan pustaka komponen untuk pengembangan Xarela. Fokus utama dari desain ini adalah menyajikan data finansial dan portofolio yang kompleks menjadi antarmuka yang *clean*, tidak ribet, dan mudah dibaca.

---

## 1. Tema Utama: Dark Mode Default

Xarela menggunakan **Dark Mode** sebagai tema bawaan (*default*). 

* **Alasan:** Memberikan estetika "Terminal Analitik" yang profesional. Grafik tren harga kripto, indikator batas anggaran, dan metrik portofolio yang menggunakan warna neon akan memiliki tingkat kontras yang sangat baik dan nyaman di mata saat dipantau dalam waktu lama.
* **Implementasi:** Menggunakan pustaka `next-themes` di Next.js dengan konfigurasi `defaultTheme="dark"`. Latar belakang menggunakan spektrum warna abu-abu gelap (seperti `zinc-950` atau `slate-950` dari Tailwind CSS).

## 2. Pola Tata Letak: Bento Grid Layout

Arsitektur halaman (*dashboard*) menggunakan pendekatan **Bento Grid**.

* **Karakteristik:** Setiap modul fitur (seperti Kartu Saldo, Pemantau Langganan, Grafik *Net Worth*) ditempatkan di dalam kontainer/kotak terpisah dengan sudut membulat (*rounded corners*).
* **Keunggulan Visual:** Di atas kanvas *dark mode*, kotak Bento cukup menggunakan latar belakang yang sedikit lebih terang dari *background* utama (misal: `bg-zinc-900`) dan garis batas transparan yang sangat tipis (`border border-white/10`). Ini menciptakan ilusi kartu yang rapi, mulus, dan terpisah dengan jelas tanpa perlu efek bayangan (*drop shadow*) yang berat.

## 3. Pustaka Komponen UI

Untuk menjaga efisiensi pengembangan *fullstack* di Next.js, Xarela menghindari pembuatan komponen dari nol dan memanfaatkan pustaka standar industri berikut:

* **shadcn/ui**
    * **Fungsi:** Komponen fundamental antarmuka (Tombol, Input, Modal, Dropdown, Kalender, Tabel).
    * **Kelebihan:** Bukan pustaka *package* biasa (npm), melainkan kode yang langsung disalin ke repositori proyek sehingga 100% bisa dikustomisasi. Memiliki *dark mode* bawaan yang terlihat sangat premium.
* **Tremor (tremor.so)**
    * **Fungsi:** Komponen visualisasi data dan analitik finansial.
    * **Kelebihan:** Sangat optimal untuk merender grafik (*Line Charts* untuk tren aset, *Bar Charts* untuk pengeluaran bulanan), *tracker bars* (untuk memantau batas anggaran), dan kartu metrik yang indah. Terintegrasi sempurna dengan Tailwind CSS.

## 4. Tipografi & Skema Warna

### Tipografi
Gunakan *font* jenis Sans-Serif yang berkarakter modern dan dirancang dengan metrik angka yang presisi. Hal ini sangat penting agar deretan digit saldo atau harga kripto sejajar saat dibaca secara vertikal.
* **Rekomendasi Utama:** **Geist** (Bawaan ekosistem Vercel/Next.js modern), **Inter**, atau **SF Pro**.

### Skema Warna (Fungsional)
Pertahankan palet warna seminimal mungkin. Warna hanya digunakan sebagai indikator status atau tren.
* **Background Base:** Hitam murni (`#000000`) atau `zinc-950` (`#09090b`).
* **Card / Bento Box:** `zinc-900` (`#18181b`) dengan *border* putih transparan 10%.
* **Income / Profit / Safe:** Hijau Zamrud atau Hijau Neon (misal: `emerald-500`).
* **Expense / Loss / Over-Budget:** Merah Redup atau Merah Neon (misal: `rose-500`).
* **Aksen Interaktif:** Warna sekunder pilihan (seperti Biru `blue-500` atau Ungu `violet-500`) khusus untuk tombol aksi (misal: "Adjust Balance" atau "Pay Now").
