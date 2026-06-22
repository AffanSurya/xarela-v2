import crypto from 'crypto';
import YahooFinance from 'yahoo-finance2';

const yahooFinance = new YahooFinance();

export interface CryptoAsset {
  symbol: string;
  balance: number;
}

export type WalletNetwork = 'EVM' | 'SOLANA' | 'TON' | 'SUI' | 'UNKNOWN';

export function detectWalletNetwork(address: string): WalletNetwork {
  const cleanAddr = address.trim();
  if (/^0x[a-fA-F0-9]{40}$/.test(cleanAddr)) return 'EVM';
  if (/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(cleanAddr)) return 'SOLANA';
  // Standard TON addresses are usually 48 chars Base64url (EQ... or UQ...)
  if (/^[a-zA-Z0-9_-]{48}$/.test(cleanAddr)) return 'TON';
  // Sui addresses are 0x + 64 hex characters (66 chars total)
  if (/^0x[a-fA-F0-9]{64}$/.test(cleanAddr)) return 'SUI';
  return 'UNKNOWN';
}

const ALCHEMY_KEY = process.env.ALCHEMY_API_KEY || "demo";


// 1. Binance
export async function getBinanceBalances(apiKey: string, apiSecret: string): Promise<CryptoAsset[]> {
  const baseUrls = ['https://api.binance.me', 'https://api1.binance.com', 'https://api.binance.com'];
  
  const timestamp = Date.now().toString();
  const queryString = `timestamp=${timestamp}`;
  const signature = crypto.createHmac('sha256', apiSecret).update(queryString).digest('hex');

  for (const baseUrl of baseUrls) {
    try {
      const res = await fetch(`${baseUrl}/api/v3/account?${queryString}&signature=${signature}`, {
        headers: { 'X-MBX-APIKEY': apiKey },
        signal: AbortSignal.timeout(4000)
      });
      if (!res.ok) continue;
      
      const data = await res.json();
      return (data.balances as { asset: string; free: string; locked: string }[])
        .filter((b) => parseFloat(b.free) > 0 || parseFloat(b.locked) > 0)
        .map((b) => ({
          symbol: b.asset,
          balance: parseFloat(b.free) + parseFloat(b.locked)
        }));
    } catch (e: unknown) {
      if (e instanceof Error && e.name !== 'TimeoutError' && e.name !== 'AbortError') {
        console.error(`Binance error on ${baseUrl}:`, e.message);
      } else if (!(e instanceof Error)) {
        console.error(`Binance error on ${baseUrl}:`, e);
      }
    }
  }
  return [];
}

// 2. Bybit (V5 API)
export async function getBybitBalances(apiKey: string, apiSecret: string): Promise<CryptoAsset[]> {
  const baseUrls = ['https://api.bytick.com', 'https://api.bybit.nl', 'https://api.bybit.com'];
  
  const timestamp = Date.now().toString();
  const recvWindow = '5000';
  const queryString = 'accountType=UNIFIED';
  const signString = timestamp + apiKey + recvWindow + queryString;
  const signature = crypto.createHmac('sha256', apiSecret).update(signString).digest('hex');
  
  for (const baseUrl of baseUrls) {
    try {
      const res = await fetch(`${baseUrl}/v5/account/wallet-balance?${queryString}`, {
        headers: {
          'X-BAPI-API-KEY': apiKey,
          'X-BAPI-SIGN': signature,
          'X-BAPI-TIMESTAMP': timestamp,
          'X-BAPI-RECV-WINDOW': recvWindow
        },
        signal: AbortSignal.timeout(4000)
      });
      if (!res.ok) continue;
      
      const data = await res.json();
      if (data.retCode !== 0) continue;
      
      const assets: CryptoAsset[] = [];
      const list = data.result.list[0]?.coin || [];
      for (const coin of list) {
        assets.push({
          symbol: coin.coin,
          balance: parseFloat(coin.walletBalance)
        });
      }
      return assets;
    } catch (e: unknown) {
      if (e instanceof Error && e.name !== 'TimeoutError' && e.name !== 'AbortError') {
        console.error(`Bybit error on ${baseUrl}:`, e.message);
      } else if (!(e instanceof Error)) {
        console.error(`Bybit error on ${baseUrl}:`, e);
      }
    }
  }
  return [];
}

export async function getEvmBalances(address: string): Promise<CryptoAsset[]> {
  const chains = [
    { symbol: 'ETH', rpc: `https://eth-mainnet.g.alchemy.com/v2/${ALCHEMY_KEY}` }, // Ethereum Mainnet (Alchemy)
    { symbol: 'BNB', rpc: 'https://bsc-dataseed.binance.org' }, // BSC
    { symbol: 'POL', rpc: 'https://polygon-rpc.com' }, // Polygon
    { symbol: 'ETH', rpc: 'https://arb1.arbitrum.io/rpc' }, // Arbitrum
    { symbol: 'ETH', rpc: 'https://mainnet.optimism.io' }, // Optimism
    { symbol: 'ETH', rpc: 'https://mainnet.base.org' } // Base
  ];
  
  const body = JSON.stringify({
    jsonrpc: "2.0",
    method: "eth_getBalance",
    params: [address, "latest"],
    id: 1
  });

  const symbolMap = new Map<string, number>();

  await Promise.all(chains.map(async (chain) => {
    try {
      const res = await fetch(chain.rpc, {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)" 
        },
        body,
        signal: AbortSignal.timeout(4000)
      });

      if (!res.ok) return;

      const text = await res.text();
      let data;
      try {
        data = JSON.parse(text);
      } catch (err) {
        return; // Not JSON
      }

      if (data.error || data.result === undefined) return;

      const wei = BigInt(data.result);
      const balance = Number(wei) / 1e18;
      
      if (balance > 0) {
        const current = symbolMap.get(chain.symbol) || 0;
        symbolMap.set(chain.symbol, current + balance);
      }
    } catch (e: unknown) {
      if (e instanceof Error && e.name !== 'TimeoutError' && e.name !== 'AbortError') {
        console.error(`EVM error on ${chain.rpc}:`, e.message);
      } else if (!(e instanceof Error)) {
        console.error(`EVM error on ${chain.rpc}:`, e);
      }
    }
  }));
  
  const assets: CryptoAsset[] = [];
  for (const [symbol, balance] of Array.from(symbolMap.entries())) {
    assets.push({ symbol, balance });
  }
  
  return assets;
}

// 4. TON (Tonkeeper)
export async function getTonBalances(address: string): Promise<CryptoAsset[]> {
  try {
    const res = await fetch(`https://toncenter.com/api/v2/getAddressInformation?address=${address}`, {
      signal: AbortSignal.timeout(4000)
    });
    if (!res.ok) throw new Error("TON API error");
    const data = await res.json();
    if (!data.ok) return [];
    
    const balanceTon = Number(data.result.balance) / 1e9;
    if (balanceTon > 0) {
      return [{ symbol: 'TON', balance: balanceTon }];
    }
    return [];
  } catch (e: unknown) {
    if (e instanceof Error && e.name !== 'TimeoutError' && e.name !== 'AbortError') {
      console.error("TON error:", e.message);
    } else if (!(e instanceof Error)) {
      console.error("TON error:", e);
    }
    return [];
  }
}

// 5. Solana
export async function getSolanaBalance(address: string): Promise<CryptoAsset[]> {
  try {
    const rpcUrl = `https://solana-mainnet.g.alchemy.com/v2/${ALCHEMY_KEY}`;
    const response = await fetch(rpcUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'getBalance',
        params: [address]
      }),
      signal: AbortSignal.timeout(4000)
    });
    if (!response.ok) return [];
    const data = await response.json();
    const lamports = data.result?.value || 0;
    const balance = lamports / 1e9; // Convert Lamports to SOL
    if (balance > 0) {
      return [{ symbol: 'SOL', balance }];
    }
    return [];
  } catch (e) {
    console.error("Solana error:", e);
    return [];
  }
}

// 6. Sui
export async function getSuiBalance(address: string): Promise<CryptoAsset[]> {
  try {
    const rpcUrl = `https://sui-mainnet.g.alchemy.com/v2/${ALCHEMY_KEY}`;
    const response = await fetch(rpcUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'suix_getBalance',
        params: [address]
      }),
      signal: AbortSignal.timeout(4000)
    });
    if (!response.ok) return [];
    const data = await response.json();
    const mist = data.result?.totalBalance || 0;
    const balance = Number(mist) / 1e9; // SUI has 9 decimals
    if (balance > 0) {
      return [{ symbol: 'SUI', balance }];
    }
    return [];
  } catch (e) {
    console.error("Sui error:", e);
    return [];
  }
}

// 7. Aggregate Router
export async function fetchCryptoBalances(provider: string, apiKey?: string | null, apiSecret?: string | null, address?: string | null): Promise<CryptoAsset[]> {
  if (provider === 'BINANCE' && apiKey && apiSecret) return getBinanceBalances(apiKey, apiSecret);
  if (provider === 'BYBIT' && apiKey && apiSecret) return getBybitBalances(apiKey, apiSecret);
  if (provider === 'EVM' && address) return getEvmBalances(address);
  if (provider === 'SOLANA' && address) return getSolanaBalance(address);
  if (provider === 'TON' && address) return getTonBalances(address);
  if (provider === 'SUI' && address) return getSuiBalance(address);
  return []; // Fallback for 'OTHER' or incomplete credentials
}

// 6. Prices in USD
export async function fetchCryptoPrices(symbols: string[]): Promise<Record<string, number>> {
  if (!symbols || symbols.length === 0) return {};
  
  const prices: Record<string, number> = { USDT: 1.0, USDC: 1.0 };
  const querySymbols = symbols.filter(s => s !== 'USDT' && s !== 'USDC');
  
  if (querySymbols.length === 0) return prices;

  // 1. Try Yahoo Finance using the yahoo-finance2 library (Same as Stock fetcher, 100% bypasses blocks & 401s)
  try {
    let successCount = 0;
    
    // Fetch all symbols in parallel
    await Promise.all(querySymbols.map(async (symbol) => {
      try {
        const yfSymbol = `${symbol}-USD`;
        // Use the exact same quote method that works for stocks
        const result = (await yahooFinance.quote(yfSymbol)) as { regularMarketPrice?: number };
        
        if (result && typeof result.regularMarketPrice === 'number') {
          prices[symbol] = result.regularMarketPrice;
          successCount++;
        }
      } catch (err) {
        console.warn(`Yahoo Finance failed to fetch price for ${symbol}:`, err);
      }
    }));

    if (successCount > 0) {
      return prices;
    }
  } catch (e) {
    console.error("Yahoo Finance crypto fetcher failed:", e);
  }

  // 2. Try CryptoCompare as fallback
  try {
    const fsyms = querySymbols.join(',');
    const url = `https://min-api.cryptocompare.com/data/pricemulti?fsyms=${fsyms}&tsyms=USD`;
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    
    if (res.ok) {
      const data = await res.json();
      if (!data.Response || data.Response !== "Error") {
        let successCount = 0;
        for (const symbol of querySymbols) {
          if (data[symbol] && data[symbol].USD) {
            prices[symbol] = data[symbol].USD;
            successCount++;
          }
        }
        if (successCount > 0) return prices;
      }
    }
  } catch (e) {
    console.warn("CryptoCompare price fetch failed", e);
  }
  
  console.error("All price fetching endpoints failed.");
  return prices;
}
