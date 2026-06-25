"use server";

import { auth } from "@/auth";
import { db } from "@/db";
import { savingsGoals, transactions, wallets } from "@/db/schema";
import { encryptDeterministic, decryptDeterministic } from "@/lib/encryption";
import { eq, and, gte, lte, sum } from "drizzle-orm";
import { revalidatePath } from "next/cache";

export async function syncEmergencyFundAction() {
  try {
    const session = await auth();
    if (!session?.user?.id) return { success: false };

    const userId = session.user.id;
    const now = new Date();
    
    // Calculate last 6 months start date
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(now.getMonth() - 6);
    sixMonthsAgo.setDate(1);

    // Get total expenses in the last 6 months
    const aggregated = await db.select({
      totalExpense: sum(transactions.amount).mapWith(Number)
    })
    .from(transactions)
    .innerJoin(wallets, eq(transactions.walletId, wallets.id))
    .where(
      and(
        eq(wallets.userId, userId),
        eq(transactions.type, "EXPENSE"),
        gte(transactions.date, sixMonthsAgo),
        lte(transactions.date, now)
      )
    );

    const totalExpense6Months = aggregated[0]?.totalExpense || 0;
    
    // 1. Calculate average monthly expense (if no data, use 0)
    const avgMonthlyExpense = totalExpense6Months / 6;
    
    // 2. Emergency Fund Target = avgMonthlyExpense * 6
    let targetEmergencyFund = avgMonthlyExpense * 6;
    if (targetEmergencyFund === 0) {
      targetEmergencyFund = 5000000; // Provide a sensible default of 5M IDR if no data
    }

    // 3. Calculate current amount from liquid wallets
    const liquidWalletsAgg = await db.select({
      totalLiquid: sum(wallets.balance).mapWith(Number)
    })
    .from(wallets)
    .where(
      and(
        eq(wallets.userId, userId),
        eq(wallets.isLiquid, true)
      )
    );

    const currentEmergencyFund = liquidWalletsAgg[0]?.totalLiquid || 0;

    // 4. Find or create SYSTEM type Savings Goal
    const existing = await db.select().from(savingsGoals)
      .where(and(
        eq(savingsGoals.userId, userId),
        eq(savingsGoals.goalType, "SYSTEM")
      )).limit(1);

    if (existing.length > 0) {
      // Update target and current amount
      await db.update(savingsGoals)
        .set({ 
          targetAmount: targetEmergencyFund.toString(),
          currentAmount: currentEmergencyFund.toString()
        })
        .where(eq(savingsGoals.id, existing[0].id));
    } else {
      // Create new SYSTEM goal
      await db.insert(savingsGoals).values({
        userId,
        name: encryptDeterministic("🆘 Emergency Fund"),
        targetAmount: targetEmergencyFund.toString(),
        currentAmount: currentEmergencyFund.toString(),
        goalType: "SYSTEM",
        priority: -1, // High priority so it sorts on top
      });
    }

    revalidatePath("/dashboard");
    return { success: true };
  } catch (err) {
    console.error("Failed to sync emergency fund:", err);
    return { success: false };
  }
}
