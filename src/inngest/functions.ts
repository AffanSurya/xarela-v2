import { encryptDeterministic } from "@/lib/encryption";
import { inngest } from "./client";
import { db } from "@/db";
import { subscriptions, transactions, wallets, categories, cryptoConnections, cryptoAssets, stockAssets, users, historicalNetWorth, priceAlerts } from "@/db/schema";
import { fetchCryptoBalances, fetchCryptoPrices } from "@/lib/crypto-api";
import { fetchStockPrice } from "@/lib/stock-api";
import { decryptDeterministic } from "@/lib/encryption";
import { sendBudgetAlertEmail, sendPriceAlertEmail } from "@/lib/email";
import { lte, eq, and, or, isNull, inArray } from "drizzle-orm";
import { sql } from "drizzle-orm";

export const processSubscriptions = inngest.createFunction(
  { 
    id: "process-subscriptions", 
    triggers: [{ cron: "0 0 * * *" }] 
  },
  async ({ step }) => {
    const subsToPay = await step.run("fetch-due-subscriptions", async () => {
      const now = new Date();
      return db
        .select()
        .from(subscriptions)
        .where(lte(subscriptions.nextBillingDate, now));
    });

    const results = [];

    for (const sub of subsToPay) {
      const res = await step.run(`process-sub-${sub.id}`, async () => {
        try {
          return await db.transaction(async (tx) => {
            // 1. Fetch wallet
            const [wallet] = await tx
              .select()
              .from(wallets)
              .where(eq(wallets.id, sub.walletId))
              .limit(1);

            if (!wallet) {
              return { subId: sub.id, success: false, reason: "Wallet not found" };
            }

            // 2. Resolve or create "Langganan" category
            let category = await tx
              .select()
              .from(categories)
              .where(
                and(
                  eq(categories.name, "Langganan"),
                  or(eq(categories.userId, sub.userId), isNull(categories.userId))
                )
              )
              .limit(1)
              .then((res) => res[0]);

            if (!category) {
              [category] = await tx
                .insert(categories)
                .values({
                  userId: sub.userId,
                  name: "Langganan",
                  type: "EXPENSE",
                  icon: "Repeat",
                })
                .returning();
            }

            // 3. Insert transaction
            await tx.insert(transactions).values({
              walletId: sub.walletId,
              categoryId: category.id,
              amount: sub.amount,
              type: "EXPENSE",
              description: encryptDeterministic(`Auto-Pay Langganan: ${sub.name}`),
              date: new Date(),
            });

            // 4. Update wallet balance
            await tx
              .update(wallets)
              .set({ balance: sql`${wallets.balance} - ${sub.amount}` })
              .where(eq(wallets.id, sub.walletId));

            // 5. Update subscription billing date: add 1 month
            const currentBillingDate = new Date(sub.nextBillingDate);
            const nextBillingDate = new Date(currentBillingDate.setMonth(currentBillingDate.getMonth() + 1));

            await tx
              .update(subscriptions)
              .set({ nextBillingDate })
              .where(eq(subscriptions.id, sub.id));

            return { subId: sub.id, success: true };
          });
        } catch (err) {
          const errMsg = err instanceof Error ? err.message : "Unknown database error";
          return { subId: sub.id, success: false, reason: errMsg };
        }
      });
      results.push(res);
    }

    return { processed: results.length, details: results };
  }
);

export const syncCryptoBalances = inngest.createFunction(
  { 
    id: "sync-crypto-balances", 
    triggers: [
      { event: "crypto/sync.requested" }, 
      { cron: "*/15 * * * *" } // Run every 15 minutes
    ] 
  },
  async ({ step }) => {
    const connections = await step.run("fetch-connections", async () => {
      return db.select().from(cryptoConnections);
    });

    const allAssets: { symbol: string; balance: number; connectionId: string }[] = [];
    
    for (const conn of connections) {
      const assets = await step.run(`fetch-balance-${conn.id}`, async () => {
        const apiKey = conn.apiKey ? decryptDeterministic(conn.apiKey) : null;
        const apiSecret = conn.apiSecret ? decryptDeterministic(conn.apiSecret) : null;
        
        try {
          const balances = await fetchCryptoBalances(conn.provider, apiKey, apiSecret, conn.address);
          return balances.map(b => ({ ...b, connectionId: conn.id }));
        } catch (e) {
          console.error(`Error fetching balance for conn ${conn.id}`, e);
          return [];
        }
      });
      allAssets.push(...assets);
    }

    const activeAlerts = await step.run("fetch-active-crypto-alerts", async () => {
      return db.select().from(priceAlerts).where(and(eq(priceAlerts.isActive, true), eq(priceAlerts.assetType, "CRYPTO")));
    });

    const manualAssets = await step.run("fetch-manual-assets", async () => {
      const manualConnIds = connections.filter(c => !c.apiKey && !c.address).map(c => c.id);
      if (manualConnIds.length === 0) return [];
      return db.select().from(cryptoAssets).where(inArray(cryptoAssets.connectionId, manualConnIds));
    });

    const manualSymbols = manualAssets.map(a => a.symbol);
    const alertSymbols = activeAlerts.map(a => a.symbol);
    const symbols = Array.from(new Set([...allAssets.map(a => a.symbol), ...alertSymbols, ...manualSymbols]));
    
    const prices = await step.run("fetch-prices", async () => {
      if (symbols.length === 0) return {};
      // Fetch prices with a slight delay between chunks if needed (crypto api is usually batch so it might be fine, but we can sleep just in case)
      await new Promise(r => setTimeout(r, 1500));
      return fetchCryptoPrices(symbols);
    });

    await step.run("save-assets", async () => {
      if (connections.length === 0) return { success: true };
      
      await db.transaction(async (tx) => {
        for (const conn of connections) {
          const isManual = !conn.apiKey && !conn.address;
          
          if (isManual) {
            // Update fiat value for manual assets without deleting or altering their balance
            const connManualAssets = manualAssets.filter(a => a.connectionId === conn.id);
            for (const asset of connManualAssets) {
              const newFiatValue = (Number(asset.balance) * (prices[asset.symbol] || 0)).toString();
              await tx.update(cryptoAssets)
                .set({ fiatValue: newFiatValue, updatedAt: new Date() })
                .where(eq(cryptoAssets.id, asset.id));
            }
          } else {
            // Automatic connections: delete old assets and insert new ones
            await tx.delete(cryptoAssets).where(eq(cryptoAssets.connectionId, conn.id));
            
            const connAssets = allAssets.filter(a => a.connectionId === conn.id);
            if (connAssets.length > 0) {
              const insertData = connAssets.map(a => ({
                connectionId: a.connectionId,
                symbol: a.symbol,
                balance: a.balance.toString(),
                fiatValue: (a.balance * (prices[a.symbol] || 0)).toString(),
                updatedAt: new Date(),
              }));
              await tx.insert(cryptoAssets).values(insertData);
            }
          }
        }
      });
    });

    await step.run("evaluate-crypto-alerts", async () => {
      if (activeAlerts.length === 0) return { checked: 0, triggered: 0 };
      
      let triggeredCount = 0;
      const userIds = Array.from(new Set(activeAlerts.map(a => a.userId)));
      
      if (userIds.length === 0) return { checked: 0, triggered: 0 };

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
            
          triggeredCount++;
        }
      }

      return { checked: activeAlerts.length, triggered: triggeredCount };
    });

    return { processed: allAssets.length };
  }
);

export const syncStockPrices = inngest.createFunction(
  { 
    id: "sync-stock-prices", 
    triggers: [
      { event: "stock/sync.requested" }, 
      { cron: "0 * * * *" } // Run every hour
    ] 
  },
  async ({ step }) => {
    // 1. Fetch all distinct tickers
    const activeAlerts = await step.run("fetch-active-stock-alerts", async () => {
      return db.select().from(priceAlerts).where(and(eq(priceAlerts.isActive, true), eq(priceAlerts.assetType, "STOCK")));
    });

    const stocks = await step.run("fetch-stocks", async () => {
      return db.select().from(stockAssets);
    });

    const alertTickers = activeAlerts.map(a => a.symbol);
    const tickers = Array.from(new Set([...stocks.map(s => s.ticker), ...alertTickers]));

    if (tickers.length === 0) return { processed: 0 };

    // 2. Fetch current prices
    const prices = await step.run("fetch-prices", async () => {
      const result: Record<string, number> = {};
      for (const ticker of tickers) {
        const data = await fetchStockPrice(ticker);
        if (data && data.currentPrice) {
          result[ticker] = data.currentPrice;
        }
        // Jeda 2 detik antar panggilan untuk menghindari rate-limit Yahoo Finance
        await new Promise(r => setTimeout(r, 2000));
      }
      return result;
    });

    // 3. Update DB
    await step.run("update-stock-prices", async () => {
      if (stocks.length === 0) return { success: true };
      
      await db.transaction(async (tx) => {
        for (const stock of stocks) {
          const currentPrice = prices[stock.ticker];
          if (currentPrice !== undefined && currentPrice !== Number(stock.currentPrice)) {
            await tx
              .update(stockAssets)
              .set({ currentPrice: currentPrice.toString(), updatedAt: new Date() })
              .where(eq(stockAssets.id, stock.id));
          }
        }
      });
    });

    await step.run("evaluate-stock-alerts", async () => {
      if (activeAlerts.length === 0) return { checked: 0, triggered: 0 };
      
      let triggeredCount = 0;
      const userIds = Array.from(new Set(activeAlerts.map(a => a.userId)));
      
      if (userIds.length === 0) return { checked: 0, triggered: 0 };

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
            await sendPriceAlertEmail(user.email, user.name, "STOCK", alert.symbol, targetPrice, currentPrice, alert.condition);
          }

          await db.update(priceAlerts)
            .set({ isActive: false, triggeredAt: new Date() })
            .where(eq(priceAlerts.id, alert.id));
            
          triggeredCount++;
        }
      }

      return { checked: activeAlerts.length, triggered: triggeredCount };
    });

    return { processed: stocks.length };
  }
);

export const captureHistoricalNetWorth = inngest.createFunction(
  {
    id: "capture-historical-net-worth",
    triggers: [{ cron: "0 0 * * *" }] // Daily at midnight
  },
  async ({ step }) => {
    // 1. Get all unique users
    const usersList = await step.run("fetch-active-users", async () => {
      return db.select({ id: users.id }).from(users);
    });

    let totalSnapshots = 0;

    for (const user of usersList) {
      await step.run(`snapshot-${user.id}`, async () => {
        // Fetch wallets
        const userWallets = await db.select().from(wallets).where(eq(wallets.userId, user.id));
        // Todo: handle cross-currency conversion if needed. For now, sum raw balances.
        const fiatTotal = userWallets.reduce((sum, w) => sum + Number(w.balance), 0);
        
        // Fetch crypto
        const cryptoConns = await db.select().from(cryptoConnections).where(eq(cryptoConnections.userId, user.id));
        let cryptoTotal = 0;
        if (cryptoConns.length > 0) {
          const connIds = cryptoConns.map(c => c.id);
          const cAssets = await db.select().from(cryptoAssets).where(inArray(cryptoAssets.connectionId, connIds));
          cryptoTotal = cAssets.reduce((sum, a) => sum + Number(a.fiatValue), 0);
        }

        // Fetch stocks
        const sAssets = await db.select().from(stockAssets).where(eq(stockAssets.userId, user.id));
        const stockTotal = sAssets.reduce((sum, a) => sum + (Number(a.shares) * Number(a.currentPrice)), 0);

        const grandTotal = fiatTotal + cryptoTotal + stockTotal;

        // Save snapshot even if 0? Better to save to show flat line, but let's save only if they have SOME data to save space.
        if (fiatTotal > 0 || cryptoTotal > 0 || stockTotal > 0) {
          await db.insert(historicalNetWorth).values({
            userId: user.id,
            fiatTotal: fiatTotal.toString(),
            cryptoTotal: cryptoTotal.toString(),
            stockTotal: stockTotal.toString(),
            grandTotal: grandTotal.toString(),
          });
          totalSnapshots++;
        }
      });
    }

    return { processed: totalSnapshots };
  }
);

import { categoryBudgets } from "@/db/schema";
import { gte } from "drizzle-orm";

export const checkCategoryBudget = inngest.createFunction(
  {
    id: "check-category-budget",
    triggers: [{ event: "transaction/created" }],
  },
  async ({ event, step }) => {
    const { userId, categoryId, amount, type } = event.data;

    if (type !== "EXPENSE" || !categoryId) {
      return { skipped: true, reason: "Not an expense or no category" };
    }

    const { user, budget, category } = await step.run("fetch-budget-info", async () => {
      const [userRec] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
      const [budgetRec] = await db.select().from(categoryBudgets).where(and(eq(categoryBudgets.userId, userId), eq(categoryBudgets.categoryId, categoryId))).limit(1);
      const [categoryRec] = await db.select().from(categories).where(eq(categories.id, categoryId)).limit(1);
      
      return { user: userRec, budget: budgetRec, category: categoryRec };
    });

    if (!user || !budget || !category) {
      return { skipped: true, reason: "Missing user, budget, or category data" };
    }

    const threshold = Number(budget.budgetLimit) * 0.8;

    const totalSpent = await step.run("calculate-total-spent", async () => {
      const now = new Date();
      const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const lastDayOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

      const txs = await db
        .select({ amount: transactions.amount })
        .from(transactions)
        .where(
          and(
            eq(transactions.categoryId, categoryId),
            eq(transactions.type, "EXPENSE"),
            eq(transactions.isPlannedPurchase, false),
            gte(transactions.date, firstDayOfMonth),
            lte(transactions.date, lastDayOfMonth)
          )
        );

      return txs.reduce((sum, tx) => sum + Number(tx.amount), 0);
    });

    const previousSpent = totalSpent - Number(amount);

    // Only send if it JUST crossed the 80% threshold
    if (previousSpent < threshold && totalSpent >= threshold) {
      await step.run("send-alert-email", async () => {
        const decryptedEmail = user.email; // Note: In auth.ts we saw email is decrypted before returning to client, but in DB it's encrypted.
        // Wait, if we fetched directly from DB, we must decrypt it!
        const actualEmail = decryptDeterministic(user.email);
        
        await sendBudgetAlertEmail(
          actualEmail,
          user.name || "User",
          category.name,
          totalSpent,
          Number(budget.budgetLimit),
          user.currency
        );
      });
      return { alerted: true, totalSpent, limit: budget.budgetLimit };
    }

    return { alerted: false, totalSpent, limit: budget.budgetLimit };
  }
);
