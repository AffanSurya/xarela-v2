export function formatCurrency(amount: string | number, currencyCode: string = "IDR"): string {
  const value = typeof amount === "string" ? parseFloat(amount) : amount;
  if (isNaN(value)) return `${currencyCode} 0`;
  
  const locale = currencyCode === "IDR" ? "id-ID" 
               : currencyCode === "EUR" ? "de-DE"
               : currencyCode === "GBP" ? "en-GB"
               : "en-US";
               
  // Currencies that typically don't display decimal values
  const zeroDecimalCurrencies = ["IDR", "JPY", "KRW", "VND"];
  const isZeroDecimal = zeroDecimalCurrencies.includes(currencyCode);
  
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: currencyCode,
    minimumFractionDigits: isZeroDecimal ? 0 : 2,
    maximumFractionDigits: isZeroDecimal ? 0 : 2,
  }).format(value);
}
