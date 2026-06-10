import YahooFinance from 'yahoo-finance2';
const yahooFinance = new YahooFinance();

async function run() {
  try {
    const res = await yahooFinance.quote('BBCA.JK');
    console.log("SUCCESS:", res.regularMarketPrice);
  } catch (e) {
    console.log("ERROR:", e);
  }
}
run();
