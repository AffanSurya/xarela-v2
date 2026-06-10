"use server";

import { auth } from "@/auth";
import { db } from "@/db";
import { transactions, wallets, categories } from "@/db/schema";
import { eq, and, desc, sql } from "drizzle-orm";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { CreateTransactionSchema } from "@/lib/schemas";

export type ActionResponse<T> =
  | { success: true; data?: T }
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
  description: string | null;
  date: Date;
  createdAt: Date;
}



export async function createTransactionAction(
  rawData: z.infer<typeof CreateTransactionSchema>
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

    const { walletId, toWalletId, categoryId, amount, type, description, date } = parsed.data;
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

      // 3. Insert the transaction
      const [transaction] = await tx
        .insert(transactions)
        .values({
          walletId,
          toWalletId: type === "TRANSFER" ? toWalletId : null,
          categoryId: type !== "TRANSFER" ? (categoryId || null) : null,
          amount: amount.toFixed(2),
          type,
          description: description || null,
          date,
        })
        .returning();

      // 4. Update the wallet balance atomatically
      if (type === "EXPENSE") {
        await tx.update(wallets).set({ balance: sql`${wallets.balance} - ${amount.toFixed(2)}` }).where(eq(wallets.id, walletId));
      } else if (type === "INCOME") {
        await tx.update(wallets).set({ balance: sql`${wallets.balance} + ${amount.toFixed(2)}` }).where(eq(wallets.id, walletId));
      } else if (type === "TRANSFER" && toWalletId) {
        // Kurangi dari dompet asal
        await tx.update(wallets).set({ balance: sql`${wallets.balance} - ${amount.toFixed(2)}` }).where(eq(wallets.id, walletId));
        // Tambahkan ke dompet tujuan
        await tx.update(wallets).set({ balance: sql`${wallets.balance} + ${amount.toFixed(2)}` }).where(eq(wallets.id, toWalletId));
      }

      return transaction;
    });

    revalidatePath("/dashboard");

    return { success: true, data: newTransaction };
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
  walletId?: string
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
        description: transactions.description,
        date: transactions.date,
        createdAt: transactions.createdAt,
      })
      .from(transactions)
      .innerJoin(wallets, eq(transactions.walletId, wallets.id))
      .leftJoin(categories, eq(transactions.categoryId, categories.id))
      .where(
        and(
          eq(wallets.userId, userId),
          walletId ? eq(transactions.walletId, walletId) : undefined
        )
      )
      .orderBy(desc(transactions.date));

    return { success: true, data: userTransactions };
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
