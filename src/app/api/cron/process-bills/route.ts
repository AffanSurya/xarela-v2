import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { subscriptions, transactions, wallets } from "@/db/schema";
import { eq, lte } from "drizzle-orm";
import { encryptDeterministic } from "@/lib/encryption";
import crypto from "crypto";

// Max duration for Serverless function (Hobby tier max is 10s or 15s)
export const maxDuration = 10; 

function getNextBillingDate(currentDate: Date, frequency: string): Date {
  const nextDate = new Date(currentDate);
  switch (frequency) {
    case "DAILY":
      nextDate.setDate(nextDate.getDate() + 1);
      break;
    case "WEEKLY":
      nextDate.setDate(nextDate.getDate() + 7);
      break;
    case "MONTHLY":
      nextDate.setMonth(nextDate.getMonth() + 1);
      break;
    case "YEARLY":
      nextDate.setFullYear(nextDate.getFullYear() + 1);
      break;
    default:
      nextDate.setMonth(nextDate.getMonth() + 1);
  }
  return nextDate;
}

export async function GET(req: NextRequest) {
  try {
    // Basic security for Vercel Cron
    const authHeader = req.headers.get("authorization");
    const isCron = req.headers.get("x-vercel-cron");
    
    // Allow manual triggering via a query param for testing ?secret=...
    const url = new URL(req.url);
    const secret = url.searchParams.get("secret");
    
    // Assuming process.env.CRON_SECRET is set in Vercel
    if (
      process.env.CRON_SECRET && 
      authHeader !== `Bearer ${process.env.CRON_SECRET}` &&
      secret !== process.env.CRON_SECRET &&
      !isCron
    ) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    // Fetch up to 50 due subscriptions
    const dueSubscriptions = await db
      .select()
      .from(subscriptions)
      .where(lte(subscriptions.nextBillingDate, new Date()))
      .limit(50);

    if (dueSubscriptions.length === 0) {
      return NextResponse.json({ message: "No subscriptions due", processedCount: 0 });
    }

    let processedCount = 0;

    for (const sub of dueSubscriptions) {
      // Process each subscription in an isolated transaction
      await db.transaction(async (tx) => {
        // 1. Get current wallet balance
        const [wallet] = await tx
          .select()
          .from(wallets)
          .where(eq(wallets.id, sub.walletId))
          .limit(1);

        if (!wallet) {
          // If wallet doesn't exist anymore, maybe we should delete the subscription?
          // For safety, let's just push the date forward so it doesn't block the queue.
          await tx
            .update(subscriptions)
            .set({ nextBillingDate: getNextBillingDate(sub.nextBillingDate, sub.frequency) })
            .where(eq(subscriptions.id, sub.id));
          return;
        }

        const numericAmount = parseFloat(sub.amount);

        // 2. Insert the Expense Transaction
        await tx.insert(transactions).values({
          id: crypto.randomUUID(),
          walletId: sub.walletId,
          amount: numericAmount.toFixed(2),
          type: "EXPENSE",
          description: encryptDeterministic(`Auto-Billing: ${sub.name}`),
          date: new Date(), // Record it as processed today
        });

        // 3. Deduct Wallet Balance
        const newBalance = parseFloat(wallet.balance) - numericAmount;
        await tx
          .update(wallets)
          .set({ balance: newBalance.toFixed(2) })
          .where(eq(wallets.id, sub.walletId));

        // 4. Update Next Billing Date
        await tx
          .update(subscriptions)
          .set({ nextBillingDate: getNextBillingDate(sub.nextBillingDate, sub.frequency) })
          .where(eq(subscriptions.id, sub.id));
      });

      processedCount++;
    }

    return NextResponse.json({ 
      message: "Subscriptions processed successfully", 
      processedCount 
    });

  } catch (err) {
    console.error("Error processing recurring bills:", err);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
