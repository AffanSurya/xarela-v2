"use server";

import { auth } from "@/auth";
import { db } from "@/db";
import { transactions, wallets, categories, savingsGoals } from "@/db/schema";
import { syncEmergencyFundAction } from "@/actions/emergency-fund";
import { eq, and, desc, sql, gte, lte } from "drizzle-orm";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { CreateTransactionSchema } from "@/lib/schemas";
import { decryptDeterministic } from "@/lib/encryption";
import { getExchangeRate } from "@/lib/forex";
import { inngest } from "@/inngest/client";

export type ActionResponse<T> =
  | { success: true; data?: T; anomalyDetected?: boolean }
  | { success: false; error: { code: string; message: string; fields?: Record<string, string> } };

function getErrorMessage(err: unknown): string {
  return err instanceof Error ? err.message : "An unexpected error occurred.";
}

export interface TransactionWithDetails {
  id: string;
  walletId: string;
  walletName: string;
  categoryId: string | null;
  categoryName: string | null;
  categoryIcon: string | null;
  amount: string;
  type: "INCOME" | "EXPENSE" | "TRANSFER";
  transferFlow?: string | null;
  isPlannedPurchase?: boolean;
  savingsGoalId?: string | null;
  savingsGoalName?: string | null;
  description: string | null;
  date: Date;
  createdAt: Date;
}



export async function createTransactionAction(
  rawData: z.input<typeof CreateTransactionSchema>
): Promise<ActionResponse<typeof transactions.$inferSelect>> {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return {
        success: false,
        error: {
          code: "UNAUTHORIZED",
          message: "You must be logged in to create a transaction.",
        },
      };
    }

    const parsed = CreateTransactionSchema.safeParse(rawData);
    if (!parsed.success) {
      const fields: Record<string, string> = {};
      for (const [key, value] of Object.entries(parsed.error.flatten().fieldErrors)) {
        if (value && value.length > 0) {
          fields[key] = value[0];
        }
      }
      return {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid input fields.",
          fields,
        },
      };
    }

    const { walletId, toWalletId, categoryId, amount, type, description, date, feeAmount, feeCategoryId, isPlannedPurchase, savingsGoalId } = parsed.data;
    const isPlannedExpense = type === "EXPENSE" && Boolean(isPlannedPurchase);
    const resolvedGoalId = isPlannedExpense && savingsGoalId ? savingsGoalId : null;
    const userId = session.user.id;

    const newTransaction = await db.transaction(async (tx) => {
      // 1. Verify wallet ownership
      const [wallet] = await tx
        .select()
        .from(wallets)
        .where(and(eq(wallets.id, walletId), eq(wallets.userId, userId)))
        .limit(1);

      if (!wallet) {
        throw new Error("Wallet not found or access denied.");
      }

      // 2. Jika tipe Transfer, verify toWallet
      if (type === "TRANSFER" && toWalletId) {
        const [toWallet] = await tx
          .select()
          .from(wallets)
          .where(and(eq(wallets.id, toWalletId), eq(wallets.userId, userId)))
          .limit(1);
        if (!toWallet) throw new Error("Destination wallet not found.");
      }

      // Auto-categorization
      let finalCategoryId = categoryId || null;
      if (!finalCategoryId && type === "EXPENSE" && description) {
        const availableCategories = await tx.select().from(categories).where(
          sql`${categories.userId} = ${userId} OR ${categories.userId} IS NULL`
        );
        const descLower = description.toLowerCase();
        for (const cat of availableCategories) {
          const catLower = cat.name.toLowerCase();
          if (descLower.includes(catLower)) { finalCategoryId = cat.id; break; }
          if (catLower.includes("makan") || catLower.includes("food")) {
            if (descLower.includes("mcd") || descLower.includes("kfc") || descLower.includes("gojek") || descLower.includes("grab")) {
              finalCategoryId = cat.id; break;
            }
          }
          if (catLower.includes("transport")) {
            if (descLower.includes("bensin") || descLower.includes("parkir") || descLower.includes("tol")) {
              finalCategoryId = cat.id; break;
            }
          }
        }
      }

      // 3. Update the wallet balance atomatically & Insert transaction(s)
      let transactionToReturn: typeof transactions.$inferSelect | undefined;

      if (type === "EXPENSE") {
        await tx.update(wallets).set({ balance: sql`${wallets.balance} - ${amount.toFixed(2)}` }).where(eq(wallets.id, walletId));
        const [inserted] = await tx.insert(transactions).values({
          walletId,
          categoryId: finalCategoryId,
          amount: amount.toFixed(2),
          type,
          isPlannedPurchase: isPlannedExpense,
          savingsGoalId: resolvedGoalId,
          description: description || null,
          date,
        }).returning();
        transactionToReturn = inserted;

        if (isPlannedExpense && resolvedGoalId) {
          await tx
            .delete(savingsGoals)
            .where(
              and(
                eq(savingsGoals.id, resolvedGoalId),
                eq(savingsGoals.userId, userId),
                eq(savingsGoals.goalType, "USER")
              )
            );
        }
      } else if (type === "INCOME") {
        await tx.update(wallets).set({ balance: sql`${wallets.balance} + ${amount.toFixed(2)}` }).where(eq(wallets.id, walletId));
        const [inserted] = await tx.insert(transactions).values({
          walletId,
          categoryId: finalCategoryId,
          amount: amount.toFixed(2),
          type,
          isPlannedPurchase: isPlannedExpense,
          savingsGoalId: resolvedGoalId,
          description: description || null,
          date,
        }).returning();
        transactionToReturn = inserted;

        if (isPlannedExpense && resolvedGoalId) {
          await tx
            .delete(savingsGoals)
            .where(
              and(
                eq(savingsGoals.id, resolvedGoalId),
                eq(savingsGoals.userId, userId),
                eq(savingsGoals.goalType, "USER")
              )
            );
        }
      } else if (type === "TRANSFER" && toWalletId) {
        const [toWallet] = await tx.select().from(wallets).where(eq(wallets.id, toWalletId)).limit(1);
        
        // Fetch FX rate
        const fxRate = await getExchangeRate(wallet.currency, toWallet.currency);
        const convertedAmount = amount * fxRate;

        // Deduct from source
        await tx.update(wallets).set({ balance: sql`${wallets.balance} - ${amount.toFixed(2)}` }).where(eq(wallets.id, walletId));
        // Add to destination
        await tx.update(wallets).set({ balance: sql`${wallets.balance} + ${convertedAmount.toFixed(2)}` }).where(eq(wallets.id, toWalletId));

        // Insert OUTGOING row
        const [insertedOut] = await tx.insert(transactions).values({
          walletId,
          toWalletId,
          amount: amount.toFixed(2),
          type,
          transferFlow: "OUT",
          description: description || null,
          date,
        }).returning();
        
        // Insert INCOMING row
        await tx.insert(transactions).values({
          walletId: toWalletId, // This makes it visible to the destination wallet
          toWalletId: walletId, // Reference back to source
          amount: convertedAmount.toFixed(2),
          type,
          transferFlow: "IN",
          description: description || null,
          date,
        });

        transactionToReturn = insertedOut; // Return the outgoing part for UI confirmation
      }

      // 4. Handle Admin Fee (if any)
      if (feeAmount && feeAmount > 0) {
        // Deduct fee from source wallet
        await tx.update(wallets).set({ balance: sql`${wallets.balance} - ${feeAmount.toFixed(2)}` }).where(eq(wallets.id, walletId));
        
        // Insert fee transaction
        await tx.insert(transactions).values({
          walletId,
          categoryId: feeCategoryId || null,
          amount: feeAmount.toFixed(2),
          type: "EXPENSE",
          description: `Fee for ${type}: ${description || "Admin Fee"}`.trim(),
          date,
        });
      }

      // 5. Anomaly Detection for Expenses (skip planned/goal purchases)
      let anomalyDetected = false;
      if (type === "EXPENSE" && !isPlannedExpense && finalCategoryId) {
        const now = new Date();
        const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
        const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);

        const [thisMonthTotalRes] = await tx.select({ total: sql<number>`SUM(${transactions.amount})` })
          .from(transactions)
          .innerJoin(wallets, eq(transactions.walletId, wallets.id))
          .where(and(
            eq(wallets.userId, userId),
            eq(transactions.categoryId, finalCategoryId),
            eq(transactions.type, "EXPENSE"),
            eq(transactions.isPlannedPurchase, false),
            sql`${transactions.date} >= ${currentMonthStart}`
          ));

        const [lastMonthTotalRes] = await tx.select({ total: sql<number>`SUM(${transactions.amount})` })
          .from(transactions)
          .innerJoin(wallets, eq(transactions.walletId, wallets.id))
          .where(and(
            eq(wallets.userId, userId),
            eq(transactions.categoryId, finalCategoryId),
            eq(transactions.type, "EXPENSE"),
            eq(transactions.isPlannedPurchase, false),
            sql`${transactions.date} >= ${lastMonthStart}`,
            sql`${transactions.date} <= ${lastMonthEnd}`
          ));

        const thisMonthTotal = Number(thisMonthTotalRes?.total || 0);
        const lastMonthTotal = Number(lastMonthTotalRes?.total || 0);

        if (lastMonthTotal > 0 && thisMonthTotal > lastMonthTotal * 2) {
          anomalyDetected = true;
        } else if (lastMonthTotal === 0 && thisMonthTotal > 1000000) { // arbitrary threshold for new categories
          anomalyDetected = true;
        }
      }

      return { transaction: transactionToReturn, anomalyDetected };
    });

    if (newTransaction.transaction && newTransaction.transaction.type === "EXPENSE" && !newTransaction.transaction.isPlannedPurchase) {
      await inngest.send({
        name: "transaction/created",
        data: {
          userId,
          categoryId: newTransaction.transaction.categoryId,
          amount: Number(newTransaction.transaction.amount),
          type: newTransaction.transaction.type,
        },
      });
    }

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/transactions");

    return { success: true, data: newTransaction.transaction, anomalyDetected: newTransaction.anomalyDetected };
  } catch (err) {
    return {
      success: false,
      error: {
        code: "DATABASE_ERROR",
        message: getErrorMessage(err),
      },
    };
  }
}

export async function getTransactionsAction(
  filters?: { walletId?: string; startDate?: Date; endDate?: Date }
): Promise<ActionResponse<TransactionWithDetails[]>> {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return {
        success: false,
        error: {
          code: "UNAUTHORIZED",
          message: "You must be logged in to fetch transactions.",
        },
      };
    }

    const userId = session.user.id;

    const userTransactions = await db
      .select({
        id: transactions.id,
        walletId: transactions.walletId,
        walletName: wallets.name,
        categoryId: transactions.categoryId,
        categoryName: categories.name,
        categoryIcon: categories.icon,
        amount: transactions.amount,
        type: transactions.type,
        transferFlow: transactions.transferFlow,
        isPlannedPurchase: transactions.isPlannedPurchase,
        savingsGoalId: transactions.savingsGoalId,
        savingsGoalName: savingsGoals.name,
        description: transactions.description,
        date: transactions.date,
        createdAt: transactions.createdAt,
      })
      .from(transactions)
      .innerJoin(wallets, eq(transactions.walletId, wallets.id))
      .leftJoin(categories, eq(transactions.categoryId, categories.id))
      .leftJoin(savingsGoals, eq(transactions.savingsGoalId, savingsGoals.id))
      .where(
        and(
          eq(wallets.userId, userId),
          filters?.walletId ? eq(transactions.walletId, filters.walletId) : undefined,
          filters?.startDate ? gte(transactions.date, filters.startDate) : undefined,
          filters?.endDate ? lte(transactions.date, filters.endDate) : undefined
        )
      )
      .orderBy(desc(transactions.date));

    const decryptedTransactions = userTransactions.map(t => ({
      ...t,
      description: t.description ? decryptDeterministic(t.description) : null
    }));

    return { success: true, data: decryptedTransactions };
  } catch (err) {
    return {
      success: false,
      error: {
        code: "INTERNAL_ERROR",
        message: getErrorMessage(err),
      },
    };
  }
}

export async function deleteTransactionAction(
  transactionId: string
): Promise<ActionResponse<void>> {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return {
        success: false,
        error: {
          code: "UNAUTHORIZED",
          message: "You must be logged in to delete a transaction.",
        },
      };
    }

    const userId = session.user.id;

    await db.transaction(async (tx) => {
      // 1. Verify transaction ownership via join
      const [record] = await tx
        .select({
          transaction: transactions,
          wallet: wallets,
        })
        .from(transactions)
        .innerJoin(wallets, eq(transactions.walletId, wallets.id))
        .where(and(eq(transactions.id, transactionId), eq(wallets.userId, userId)))
        .limit(1);

      if (!record) {
        throw new Error("Transaction not found or access denied.");
      }

      const { transaction, wallet } = record;

      // 2. Revert the wallet balance
      if (transaction.type === "EXPENSE") {
        await tx.update(wallets).set({ balance: sql`${wallets.balance} + ${transaction.amount}` }).where(eq(wallets.id, wallet.id));
      } else if (transaction.type === "INCOME") {
        await tx.update(wallets).set({ balance: sql`${wallets.balance} - ${transaction.amount}` }).where(eq(wallets.id, wallet.id));
      } else if (transaction.type === "TRANSFER" && transaction.toWalletId) {
        // Kembalikan dana ke dompet asal
        await tx.update(wallets).set({ balance: sql`${wallets.balance} + ${transaction.amount}` }).where(eq(wallets.id, wallet.id));
        // Tarik dana dari dompet tujuan
        await tx.update(wallets).set({ balance: sql`${wallets.balance} - ${transaction.amount}` }).where(eq(wallets.id, transaction.toWalletId));
      }

      // 3. Delete the transaction
      await tx
        .delete(transactions)
        .where(eq(transactions.id, transactionId));
    });

    revalidatePath("/dashboard");

    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: {
        code: "DATABASE_ERROR",
        message: getErrorMessage(err),
      },
    };
  }
}

const BulkImportTransactionSchema = z.array(
  z.object({
    walletId: z.string().min(1),
    categoryId: z.string().nullable().optional(),
    amount: z.number().positive(),
    type: z.enum(["INCOME", "EXPENSE"]),
    description: z.string().min(1),
    date: z.date(),
  })
);

export async function bulkImportTransactionsAction(
  rawData: z.infer<typeof BulkImportTransactionSchema>
): Promise<ActionResponse<{ importedCount: number }>> {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return { success: false, error: { code: "UNAUTHORIZED", message: "Not logged in" } };
    }

    const parsed = BulkImportTransactionSchema.safeParse(rawData);
    if (!parsed.success) {
      return { success: false, error: { code: "VALIDATION_ERROR", message: "Invalid input" } };
    }

    const items = parsed.data;
    if (items.length === 0) return { success: true, data: { importedCount: 0 } };

    // Group items by walletId to perform wallet balance adjustments later
    const walletDeltas: Record<string, number> = {};

    await db.transaction(async (tx) => {
      // Prepare payload
      const insertPayload = items.map((item) => {
        // Accumulate wallet balance delta
        const delta = item.type === "INCOME" ? item.amount : -item.amount;
        walletDeltas[item.walletId] = (walletDeltas[item.walletId] || 0) + delta;

        return {
          walletId: item.walletId,
          categoryId: item.categoryId || null,
          amount: item.amount.toFixed(2),
          type: item.type,
          description: item.description,
          date: item.date,
        };
      });

      // 2. Insert all transactions
      await tx.insert(transactions).values(insertPayload);

      // 3. Update all wallet balances
      for (const [walletId, delta] of Object.entries(walletDeltas)) {
        if (delta !== 0) {
          await tx
            .update(wallets)
            .set({ balance: sql`${wallets.balance} + ${delta.toFixed(2)}` })
            .where(eq(wallets.id, walletId));
        }
      }
    });

    revalidatePath("/dashboard");

    return { success: true, data: { importedCount: items.length } };
  } catch (err) {
    return { success: false, error: { code: "DB_ERROR", message: getErrorMessage(err) } };
  }
}

export async function togglePlannedPurchaseAction(
  transactionId: string,
  isPlannedPurchase: boolean,
  savingsGoalId?: string | null
): Promise<ActionResponse<void>> {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return {
        success: false,
        error: { code: "UNAUTHORIZED", message: "You must be logged in." },
      };
    }

    const userId = session.user.id;

    const [record] = await db
      .select({
        id: transactions.id,
        type: transactions.type,
      })
      .from(transactions)
      .innerJoin(wallets, eq(transactions.walletId, wallets.id))
      .where(and(eq(transactions.id, transactionId), eq(wallets.userId, userId)))
      .limit(1);

    if (!record) {
      return {
        success: false,
        error: { code: "NOT_FOUND", message: "Transaction not found or access denied." },
      };
    }

    if (record.type !== "EXPENSE") {
      return {
        success: false,
        error: { code: "VALIDATION_ERROR", message: "Only expense transactions can be marked as planned purchases." },
      };
    }

    await db
      .update(transactions)
      .set({
        isPlannedPurchase,
        savingsGoalId: isPlannedPurchase ? (savingsGoalId ?? null) : null,
      })
      .where(eq(transactions.id, transactionId));

    await syncEmergencyFundAction();
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/transactions");

    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: { code: "DATABASE_ERROR", message: getErrorMessage(err) },
    };
  }
}
