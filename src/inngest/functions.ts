import { inngest } from "./client";
import { db } from "@/db";
import { subscriptions, transactions, wallets, categories, cryptoConnections, cryptoAssets } from "@/db/schema";
import { fetchCryptoBalances, fetchCryptoPrices } from "@/lib/crypto-api";
import { decryptDeterministic } from "@/lib/encryption";
import { lte, eq, and, or, isNull } from "drizzle-orm";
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
              description: `Auto-Pay Langganan: ${sub.name}`,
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
      { cron: "0 * * * *" } // Run every hour
    ] 
  },
  async ({ step }) => {
    const connections = await step.run("fetch-connections", async () => {
      return db.select().from(cryptoConnections);
    });

    const allAssets: any[] = [];
    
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

    const symbols = Array.from(new Set(allAssets.map(a => a.symbol)));
    
    const prices = await step.run("fetch-prices", async () => {
      if (symbols.length === 0) return {};
      return fetchCryptoPrices(symbols);
    });

    await step.run("save-assets", async () => {
      if (connections.length === 0) return { success: true };
      
      await db.transaction(async (tx) => {
        for (const conn of connections) {
          await tx.delete(cryptoAssets).where(eq(cryptoAssets.connectionId, conn.id));
        }
        
        const insertData = allAssets.map(a => ({
          connectionId: a.connectionId,
          symbol: a.symbol,
          balance: a.balance.toString(),
          fiatValue: (a.balance * (prices[a.symbol] || 0)).toString(),
          updatedAt: new Date(),
        }));
        
        if (insertData.length > 0) {
          await tx.insert(cryptoAssets).values(insertData);
        }
      });
    });

    return { processed: allAssets.length };
  }
);
