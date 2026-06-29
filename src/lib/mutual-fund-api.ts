/**
 * Mutual Fund API Utility
 * Provides a standardized interface for fetching Net Asset Value (NAV).
 */

export interface NavResult {
  nav: number;
  date: Date;
}

/**
 * Mendapatkan nilai NAB (Net Asset Value) terbaru.
 * Strategi Hibrida: Mencoba menggunakan fundCode/URL target terlebih dahulu,
 * jika gagal atau tidak tersedia, fallback ke pencarian nama.
 */
export async function fetchNav(fundCode?: string | null, fundName?: string): Promise<NavResult | null> {
  try {
    // 1. Jika fundCode berupa URL langsung (misal URL JSON API dari suatu platform)
    if (fundCode && (fundCode.startsWith('http://') || fundCode.startsWith('https://'))) {
      const response = await fetch(fundCode, {
        headers: {
          'Accept': 'application/json',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        },
        // timeout 5 detik agar tidak menggantung
        signal: AbortSignal.timeout(5000)
      });
      
      if (!response.ok) throw new Error("API merespons dengan error");
      const data = await response.json();
      
      // Asumsi format standar JSON yang mengembalikan nav dan date.
      // Anda perlu menyesuaikan parsing ini dengan struktur asli dari URL yang dituju.
      if (data && data.nav) {
        return {
          nav: Number(data.nav),
          date: data.date ? new Date(data.date) : new Date()
        };
      }
    }

    // 2. Jika fundCode adalah ticker/simbol khusus (misal "SUCOR_MM")
    if (fundCode) {
      // Implementasi spesifik menembak endpoint agregator dengan kode unik
      // Contoh mock:
      // const res = await fetch(`https://api.example.com/v1/funds/${fundCode}`);
      // return parseJson(res);
      
      // Untuk MVP, kita kembalikan null agar sistem menggunakan fallback ke harga lama
      console.warn(`[fetchNav] Belum ada adapter API untuk kode: ${fundCode}`);
      return null;
    }

    // 3. Fallback: Pencarian berdasarkan nama reksadana (Sangat rapuh)
    if (fundName) {
      console.warn(`[fetchNav] Pencarian berdasarkan nama '${fundName}' tidak disarankan tanpa fundCode.`);
      return null; // Memaksa fallback ke harga lama di DB
    }

    return null;
  } catch (error) {
    console.error("[fetchNav] Gagal menarik data NAV:", error);
    // Mengembalikan null untuk memicu mekanisme fallback di pemanggil (caller)
    return null; 
  }
}
