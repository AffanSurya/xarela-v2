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
        eq(transactions.isPlannedPurchase, false),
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

    // 3. Find or create SYSTEM type Savings Goal
    const existing = await db.select().from(savingsGoals)
      .where(and(
        eq(savingsGoals.userId, userId),
        eq(savingsGoals.goalType, "SYSTEM")
      )).limit(1);

    if (existing.length > 0) {
      // Update ONLY the target amount (keep the currentAmount protected)
      await db.update(savingsGoals)
        .set({ targetAmount: targetEmergencyFund.toString() })
        .where(eq(savingsGoals.id, existing[0].id));
    } else {
      // Create new SYSTEM goal (initialize currentAmount to 0)
      await db.insert(savingsGoals).values({
        userId,
        name: "🆘 Emergency Fund",
        targetAmount: targetEmergencyFund.toString(),
        currentAmount: "0",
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

export async function unlockEmergencyFundAction(goalId: string, reason: string) {
  try {
    const session = await auth();
    if (!session?.user?.id) return { success: false, error: { message: "Unauthorized" } };

    const userId = session.user.id;

    // Verify it's an emergency fund owned by the user
    const goal = await db.select().from(savingsGoals)
      .where(and(
        eq(savingsGoals.id, goalId),
        eq(savingsGoals.userId, userId),
        eq(savingsGoals.goalType, "SYSTEM")
      )).limit(1);

    if (goal.length === 0) {
      return { success: false, error: { message: "Emergency fund not found or unauthorized." } };
    }

    const currentGoal = goal[0];

    // Detach wallet if it's linked, or reset currentAmount if virtual mingled
    await db.update(savingsGoals)
      .set({
        linkedWalletId: null,
        currentAmount: currentGoal.linkedWalletId ? currentGoal.currentAmount : "0"
      })
      .where(eq(savingsGoals.id, goalId));

    revalidatePath("/dashboard");
    return { success: true };
  } catch (err) {
    console.error("Failed to unlock emergency fund:", err);
    return { success: false, error: { message: "Failed to process emergency unlock." } };
  }
}

export async function linkEmergencyWalletAction(goalId: string, walletId: string | null) {
  try {
    const session = await auth();
    if (!session?.user?.id) return { success: false, error: { message: "Unauthorized" } };

    const userId = session.user.id;

    // Verify it's an emergency fund owned by the user
    const goal = await db.select().from(savingsGoals)
      .where(and(
        eq(savingsGoals.id, goalId),
        eq(savingsGoals.userId, userId),
        eq(savingsGoals.goalType, "SYSTEM")
      )).limit(1);

    if (goal.length === 0) {
      return { success: false, error: { message: "Emergency fund not found or unauthorized." } };
    }

    // Update the linked wallet
    await db.update(savingsGoals)
      .set({
        linkedWalletId: walletId,
        // If unlinking, keep the currentAmount as is (it transitions to virtual mingling)
        // If linking, the currentAmount will dynamically take the wallet's balance in the frontend/chat, 
        // but we don't need to change currentAmount here since linkedWalletId supersedes it.
      })
      .where(eq(savingsGoals.id, goalId));

    revalidatePath("/dashboard");
    return { success: true };
  } catch (err) {
    console.error("Failed to link emergency fund wallet:", err);
    return { success: false, error: { message: "Failed to link wallet." } };
  }
}
