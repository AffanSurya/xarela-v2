import { inngest } from "./client";
import { db } from "@/db";
import { subscriptions, transactions, wallets, categories } from "@/db/schema";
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
