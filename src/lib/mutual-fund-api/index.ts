import * as cheerio from "cheerio";

export async function fetchNavFromPublicSource(fundName: string): Promise<{
  nav: number;
  date: string;
} | null> {
  try {
    // 1. In a real-world scenario, you would query an API or scrape a site like Infovesta or Bloomberg.
    // Due to the lack of free, stable public APIs for Indonesian mutual funds, 
    // this function demonstrates a scraping structure using Cheerio.
    // Ensure timeout is short to prevent Vercel Serverless Function timeout (usually 10s-50s max).
    
    // NOTE: This URL and selector is purely illustrative. 
    // You will need to replace this with a real working source and accurate selectors.
    const searchUrl = `https://www.google.com/search?q=NAB+reksadana+${encodeURIComponent(fundName)}`;
    
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 seconds timeout
    
    const response = await fetch(searchUrl, {
      signal: controller.signal,
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
      }
    });
    
    clearTimeout(timeoutId);
    
    if (!response.ok) {
      throw new Error(`Failed to fetch data: ${response.status}`);
    }

    const html = await response.text();
    const $ = cheerio.load(html);

    // *Hypothetical* Selectors
    // We try to find something that looks like a NAV value.
    // For demonstration, let's just simulate that we couldn't find it to fallback to manual,
    // OR we can return a mock value if we are in development.
    
    // const navText = $('.some-nav-class').text();
    // const navValue = parseFloat(navText.replace(/[^0-9.-]+/g,""));
    // if (!isNaN(navValue) && navValue > 0) return { nav: navValue, date: new Date().toISOString() };

    // Simulating no result so we don't break user data with garbage scraped data
    return null;
  } catch (err) {
    console.error(`[Auto-Sync] Error scraping NAV for ${fundName}:`, err);
    return null;
  }
}
