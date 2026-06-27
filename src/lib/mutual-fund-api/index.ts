export async function fetchNavFromPublicSource(fundName: string): Promise<{
  nav: number;
  date: string;
} | null> {
  // Implementasi opsional — bergantung pada ketersediaan API publik
  // Sumber potensial:
  //   - BAPEPAM/OJK Public API (jika ada)
  //   - infovesta.com / pusatdata.kontan.co.id (scraping)
  //
  // Catatan: Karena tidak ada API publik gratis yang stabil untuk NAB reksadana Indonesia,
  // Xarela menggunakan pendekatan manual input dari Bibit sebagai sumber utama kebenaran (Source of Truth).
  // 
  // Untuk sekarang, kembalikan null agar UI fallback ke manual input.
  return null;
}
