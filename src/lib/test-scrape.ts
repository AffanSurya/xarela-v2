import * as cheerio from "cheerio";

async function testScrape() {
  const url = "https://bibit.id/reksadana/RD337/bni-am-indeks-idx30";
  const response = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
    }
  });
  const html = await response.text();
  
  const $ = cheerio.load(html);
  
  // Try to find the NAV value.
  // The structure is roughly: <div>NAV</div><div>Rp<!-- -->590.6700</div>
  // Let's just find the text "NAV" and get the next element or search the whole HTML for regex.
  
  const navMatch = html.match(/NAV<.*?Rp(?:<!-- -->)?\s*([\d,.]+)/);
  if (navMatch) {
    console.log("Regex Match:", navMatch[1]);
  } else {
    console.log("No regex match");
  }
}

testScrape().catch(console.error);
