import { db } from "@/db";
import { cryptoConnections, cryptoAssets, priceAlerts, users } from "@/db/schema";
import { fetchCryptoBalances, fetchCryptoPrices } from "@/lib/crypto-api";
import { encryptDeterministic, decryptDeterministic } from "@/lib/encryption";
import { sendPriceAlertEmail } from "@/lib/email";
import { getExchangeRate } from "@/lib/fx";
import { eq, and, inArray } from "drizzle-orm";

export async function runCryptoSync(userId?: string) {
  const connectionsQuery = db.select().from(cryptoConnections);
  const connections = userId 
    ? await connectionsQuery.where(eq(cryptoConnections.userId, userId))
    : await connectionsQuery;

  if (connections.length === 0) return { success: true };

  const allAssets: { symbol: string; balance: number; connectionId: string }[] = [];
  
  for (const conn of connections) {
    const apiKey = conn.apiKey ? decryptDeterministic(conn.apiKey) : null;
    const apiSecret = conn.apiSecret ? decryptDeterministic(conn.apiSecret) : null;
    const address = conn.address ? decryptDeterministic(conn.address) : null;
    
    try {
      const balances = await fetchCryptoBalances(conn.provider, apiKey, apiSecret, address);
      allAssets.push(...balances.map(b => ({ ...b, connectionId: conn.id })));
    } catch (e) {
      console.error(`Error fetching balance for conn ${conn.id}`, e);
    }
  }

  const alertConditions = [
    eq(priceAlerts.isActive, true),
    eq(priceAlerts.assetType, "CRYPTO")
  ];
  
  if (userId) {
    alertConditions.push(eq(priceAlerts.userId, userId));
  }

  const activeAlerts = await db.select().from(priceAlerts).where(and(...alertConditions));

  const manualConnIds = connections.filter(c => !c.apiKey && !c.address).map(c => c.id);
  const manualAssets = manualConnIds.length > 0 
    ? await db.select().from(cryptoAssets).where(inArray(cryptoAssets.connectionId, manualConnIds))
    : [];

  const manualSymbols = manualAssets.map(a => a.symbol);
  const alertSymbols = activeAlerts.map(a => a.symbol);
  const symbols = Array.from(new Set([...allAssets.map(a => a.symbol), ...alertSymbols, ...manualSymbols]));
  
  let prices: Record<string, number> = {};
  if (symbols.length > 0) {
    prices = await fetchCryptoPrices(symbols);
  }

  // Fetch user currencies and exchange rates
  const allUsers = await db.select({ id: users.id, currency: users.currency }).from(users);
  const userCurrencyMap = new Map(allUsers.map(u => [u.id, u.currency]));
  const fxRates = new Map<string, number>();
  fxRates.set("USD", 1);
  
  for (const user of allUsers) {
    if (!fxRates.has(user.currency)) {
      fxRates.set(user.currency, await getExchangeRate("USD", user.currency));
    }
  }

  await db.transaction(async (tx) => {
    for (const conn of connections) {
      const isManual = !conn.apiKey && !conn.address;
      const userCurrency = userCurrencyMap.get(conn.userId) || "IDR";
      const fxRate = fxRates.get(userCurrency) || 1;
      
      if (isManual) {
        const connManualAssets = manualAssets.filter(a => a.connectionId === conn.id);
        for (const asset of connManualAssets) {
          const priceUsd = prices[asset.symbol] || 0;
          const newFiatValue = (Number(asset.balance) * priceUsd * fxRate).toString();
          await tx.update(cryptoAssets)
            .set({ fiatValue: newFiatValue, updatedAt: new Date() })
            .where(eq(cryptoAssets.id, asset.id));
        }
      } else {
        await tx.delete(cryptoAssets).where(eq(cryptoAssets.connectionId, conn.id));
        
        const connAssets = allAssets.filter(a => a.connectionId === conn.id);
        if (connAssets.length > 0) {
          const insertData = connAssets.map(a => {
            const priceUsd = prices[a.symbol] || 0;
            return {
              connectionId: a.connectionId,
              symbol: a.symbol,
              balance: a.balance.toString(),
              fiatValue: (a.balance * priceUsd * fxRate).toString(),
              updatedAt: new Date(),
            };
          });
          await tx.insert(cryptoAssets).values(insertData);
        }
      }
    }
  });

  // Evaluate alerts
  if (activeAlerts.length > 0) {
    const userIds = Array.from(new Set(activeAlerts.map(a => a.userId)));
    if (userIds.length > 0) {
      const alertUsers = await db.select({ id: users.id, name: users.name, email: users.email }).from(users).where(inArray(users.id, userIds));
      const userMap = alertUsers.reduce((acc, u) => {
        acc[u.id] = { name: u.name || "User", email: decryptDeterministic(u.email) };
        return acc;
      }, {} as Record<string, { name: string, email: string }>);

      for (const alert of activeAlerts) {
        const currentPrice = prices[alert.symbol];
        if (currentPrice === undefined) continue;

        const targetPrice = Number(alert.targetPrice);
        let triggered = false;

        if (alert.condition === "ABOVE" && currentPrice >= targetPrice) {
          triggered = true;
        } else if (alert.condition === "BELOW" && currentPrice <= targetPrice) {
          triggered = true;
        }

        if (triggered) {
          const user = userMap[alert.userId];
          if (user) {
            await sendPriceAlertEmail(user.email, user.name, "CRYPTO", alert.symbol, targetPrice, currentPrice, alert.condition);
          }

          await db.update(priceAlerts)
            .set({ isActive: false, triggeredAt: new Date() })
            .where(eq(priceAlerts.id, alert.id));
        }
      }
    }
  }

  return { success: true };
}

export async function updateCryptoPricesOnly(userId?: string) {
  const connectionsQuery = db.select().from(cryptoConnections);
  const connections = userId 
    ? await connectionsQuery.where(eq(cryptoConnections.userId, userId))
    : await connectionsQuery;

  if (connections.length === 0) return { success: true };
  const connIds = connections.map(c => c.id);

  const assets = await db.select().from(cryptoAssets).where(inArray(cryptoAssets.connectionId, connIds));
  if (assets.length === 0) return { success: true };

  const symbols = Array.from(new Set(assets.map(a => a.symbol)));
  const prices = await fetchCryptoPrices(symbols);

  if (Object.keys(prices).length > 0) {
    // Fetch user currencies and exchange rates for these specific connections
    const userIdsToFetch = Array.from(new Set(connections.map(c => c.userId)));
    const targetUsers = await db.select({ id: users.id, currency: users.currency }).from(users).where(inArray(users.id, userIdsToFetch));
    const userCurrencyMap = new Map(targetUsers.map(u => [u.id, u.currency]));
    
    const fxRates = new Map<string, number>();
    fxRates.set("USD", 1);
    for (const user of targetUsers) {
      if (!fxRates.has(user.currency)) {
        fxRates.set(user.currency, await getExchangeRate("USD", user.currency));
      }
    }

    await db.transaction(async (tx) => {
      for (const asset of assets) {
        const conn = connections.find(c => c.id === asset.connectionId);
        if (!conn) continue;
        
        const userCurrency = userCurrencyMap.get(conn.userId) || "IDR";
        const fxRate = fxRates.get(userCurrency) || 1;
        const currentPrice = prices[asset.symbol] || 0;
        
        if (currentPrice > 0) {
          const newFiatValue = (Number(asset.balance) * currentPrice * fxRate).toString();
          await tx.update(cryptoAssets)
            .set({ fiatValue: newFiatValue, updatedAt: new Date() })
            .where(eq(cryptoAssets.id, asset.id));
        }
      }
    });
  }

  return { success: true };
}
