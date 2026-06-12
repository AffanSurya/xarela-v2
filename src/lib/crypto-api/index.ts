import crypto from 'crypto';

export interface CryptoAsset {
  symbol: string;
  balance: number;
}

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

// 3. EVM (Metamask) - Native ETH
export async function getEvmBalances(address: string): Promise<CryptoAsset[]> {
  const chains = [
    { symbol: 'ETH', rpc: 'https://eth.llamarpc.com' }, // Ethereum Mainnet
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
      } catch (_err) {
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

// 5. Aggregate Router
export async function fetchCryptoBalances(provider: string, apiKey?: string | null, apiSecret?: string | null, address?: string | null): Promise<CryptoAsset[]> {
  if (provider === 'BINANCE' && apiKey && apiSecret) return getBinanceBalances(apiKey, apiSecret);
  if (provider === 'BYBIT' && apiKey && apiSecret) return getBybitBalances(apiKey, apiSecret);
  if (provider === 'EVM' && address) return getEvmBalances(address);
  if (provider === 'TON' && address) return getTonBalances(address);
  return []; // Fallback for 'OTHER' or incomplete credentials
}

// 6. Prices in USD
export async function fetchCryptoPrices(symbols: string[]): Promise<Record<string, number>> {
  try {
    const res = await fetch('https://api.binance.com/api/v3/ticker/price');
    const data = await res.json();
    const prices: Record<string, number> = {};
    for (const item of data) {
      if (item.symbol.endsWith('USDT')) {
        const symbol = item.symbol.replace('USDT', '');
        if (symbols.includes(symbol)) {
          prices[symbol] = parseFloat(item.price);
        }
      }
    }
    prices['USDT'] = 1.0;
    prices['USDC'] = 1.0;
    return prices;
  } catch (_e) {
    console.error("Price fetch error", _e);
    return {};
  }
}
