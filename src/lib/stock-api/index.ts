import YahooFinance from 'yahoo-finance2';
const yahooFinance = new YahooFinance();

export interface StockAsset {
  ticker: string;
  currentPrice: number;
  currency: string;
}

export async function fetchStockPrice(ticker: string): Promise<StockAsset | null> {
  try {
    // Indonesian stocks (BEI/IDX) use 4-letter codes without dots (e.g. BBCA → BBCA.JK)
    // US stocks use 1-5 letter codes (e.g. AAPL, TSLA, MSFT) and should NOT get .JK appended.
    // We only auto-append .JK if the ticker is exactly 4 uppercase letters (IDX convention).
    let formattedTicker = ticker.toUpperCase();
    if (/^[A-Z]{4}$/.test(formattedTicker) && !formattedTicker.includes('.')) {
      formattedTicker = `${formattedTicker}.JK`;
    }

    const result = (await yahooFinance.quote(formattedTicker)) as { regularMarketPrice?: number, currency?: string };

    if (!result || typeof result.regularMarketPrice !== 'number') {
      return null;
    }

    return {
      ticker: formattedTicker,
      currentPrice: result.regularMarketPrice,
      currency: result.currency || 'IDR',
    };
  } catch (error: unknown) {
    console.error(`Error fetching stock price for ${ticker}:`, error);
    return null;
  }
}
