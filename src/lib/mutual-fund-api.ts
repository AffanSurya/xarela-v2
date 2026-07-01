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
    // 1. Jika fundCode berupa URL Bibit (Mendukung Web Scraping langsung)
    if (fundCode && fundCode.includes('bibit.id/reksadana/')) {
      const response = await fetch(fundCode, {
        headers: {
          'Accept': 'text/html',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        },
        signal: AbortSignal.timeout(10000)
      });
      
      if (!response.ok) throw new Error("Gagal mengambil halaman Bibit");
      const html = await response.text();
      
      // Ekstrak NAV menggunakan Regex berdasarkan struktur HTML Bibit saat ini
      const navMatch = html.match(/NAV<.*?Rp(?:<!-- -->)?\s*([\d,.]+)/);
      if (navMatch && navMatch[1]) {
        // Hilangkan koma jika ada, ubah ke angka
        const navStr = navMatch[1].replace(/,/g, '');
        return {
          nav: Number(navStr),
          date: new Date()
        };
      }
      
      console.warn(`[fetchNav] Gagal mengekstrak NAV dari HTML Bibit untuk: ${fundCode}`);
      return null;
    }

    // 2. Jika fundCode berupa URL langsung (misal URL JSON API pihak ketiga)
    if (fundCode && (fundCode.startsWith('http://') || fundCode.startsWith('https://'))) {
      const response = await fetch(fundCode, {
        headers: {
          'Accept': 'application/json',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        },
        signal: AbortSignal.timeout(5000)
      });
      
      if (!response.ok) throw new Error("API merespons dengan error");
      const data = await response.json();
      
      if (data && data.nav) {
        return {
          nav: Number(data.nav),
          date: data.date ? new Date(data.date) : new Date()
        };
      }
    }

    // 3. Fallback: Pencarian berdasarkan nama reksadana (Sangat rapuh)
    if (fundName) {
      console.warn(`[fetchNav] Pencarian berdasarkan nama '${fundName}' tidak disarankan tanpa fundCode URL.`);
      return null;
    }

    return null;
  } catch (error) {
    console.error("[fetchNav] Gagal menarik data NAV:", error);
    return null; 
  }
}
