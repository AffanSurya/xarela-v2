export async function getExchangeRate(fromCurrency: string, toCurrency: string): Promise<number> {
  if (fromCurrency === toCurrency) return 1;

  try {
    const res = await fetch(`https://open.er-api.com/v6/latest/${fromCurrency}`, {
      next: { revalidate: 3600 }, // Cache for 1 hour
    });

    if (!res.ok) {
      console.error(`Failed to fetch FX rate from ${fromCurrency}. Status: ${res.status}`);
      return 1; // Fallback to 1:1 if API fails
    }

    const data = await res.json();
    const rate = data?.rates?.[toCurrency];

    if (!rate) {
      console.warn(`FX rate not found for ${toCurrency}. Fallback to 1.`);
      return 1;
    }

    return rate;
  } catch (error) {
    console.error("Error fetching FX rate:", error);
    return 1; // Fallback to 1:1 if network error
  }
}
