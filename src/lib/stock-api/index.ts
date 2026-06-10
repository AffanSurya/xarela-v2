import YahooFinance from 'yahoo-finance2';
const yahooFinance = new YahooFinance();

export interface StockAsset {
  ticker: string;
  currentPrice: number;
  currency: string;
}

export async function fetchStockPrice(ticker: string): Promise<StockAsset | null> {
  try {
    // Apabila saham Indonesia, user biasanya menginput tanpa .JK, jadi kita tambahkan .JK otomatis jika tidak ada ekstensi.
    // Tapi untuk fleksibilitas saham US (seperti AAPL, TSLA), kita cek jika hanya berisi huruf alfabet.
    let formattedTicker = ticker.toUpperCase();
    if (/^[A-Z]{4}$/.test(formattedTicker) && !formattedTicker.includes('.')) {
      // 4 huruf tanpa titik biasanya saham Indonesia (misal: BBCA, GOTO, BMRI)
      formattedTicker = `${formattedTicker}.JK`;
    }

    const result = (await yahooFinance.quote(formattedTicker)) as any;

    if (!result || typeof result.regularMarketPrice !== 'number') {
      return null;
    }

    return {
      ticker: formattedTicker,
      currentPrice: result.regularMarketPrice,
      currency: result.currency || 'IDR',
    };
  } catch (error: any) {
    console.error(`Error fetching stock price for ${ticker}:`, error);
    return null;
  }
}
