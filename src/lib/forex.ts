export async function getExchangeRate(from: string, to: string): Promise<number> {
  if (from === to) return 1;

  try {
    const res = await fetch(`https://api.frankfurter.app/latest?base=${from}&symbols=${to}`, {
      next: { revalidate: 3600 } // Cache for 1 hour
    });
    
    if (!res.ok) {
      console.warn(`Failed to fetch exchange rate from ${from} to ${to}`);
      return 1; // Fallback 1:1 if API fails
    }

    const data = await res.json();
    if (data.rates && data.rates[to]) {
      return data.rates[to];
    }
    
    return 1;
  } catch (_err) {
    console.error("Forex fetch error:", err);
    return 1;
  }
}

export async function convertCurrency(amount: number, from: string, to: string): Promise<number> {
  const rate = await getExchangeRate(from, to);
  return amount * rate;
}
