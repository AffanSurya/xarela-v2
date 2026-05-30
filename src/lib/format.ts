export function formatCurrency(amount: string | number, currencyCode: string = "IDR"): string {
  const value = typeof amount === "string" ? parseFloat(amount) : amount;
  if (isNaN(value)) return `${currencyCode} 0`;
  
  const locale = currencyCode === "IDR" ? "id-ID" 
               : currencyCode === "EUR" ? "de-DE"
               : currencyCode === "GBP" ? "en-GB"
               : "en-US";
  
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: currencyCode,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
}
