"use server";

import { auth } from "@/auth";
import { db } from "@/db";
import { debts, transactions, wallets, categories } from "@/db/schema";
import { encryptDeterministic, decryptDeterministic } from "@/lib/encryption";
import { eq, and, sql, isNull } from "drizzle-orm";
import { z } from "zod";
import { revalidatePath } from "next/cache";

export type ActionResponse<T> =
  | { success: true; data?: T }
  | { success: false; error: { code: string; message: string; fields?: Record<string, string> } };

function getErrorMessage(err: unknown): string {
  return err instanceof Error ? err.message : "An unexpected error occurred.";
}

const CreateDebtSchema = z.object({
  walletId: z.string().min(1, "Wallet is required"),
  name: z.string().min(1, "Name is required"),
  type: z.enum(["PAYABLE", "RECEIVABLE"]),
  totalAmount: z.number().positive(),
  dueDate: z.date().optional(),
});

export async function createDebtAction(rawData: z.infer<typeof CreateDebtSchema>): Promise<ActionResponse<typeof debts.$inferSelect>> {
  try {
    const session = await auth();
    if (!session?.user?.id) return { success: false, error: { code: "UNAUTHORIZED", message: "Not logged in" } };

    const parsed = CreateDebtSchema.safeParse(rawData);
    if (!parsed.success) return { success: false, error: { code: "VALIDATION", message: "Invalid input" } };

    const { walletId, name, type, totalAmount, dueDate } = parsed.data;
    const userId = session.user.id;

    const debt = await db.transaction(async (tx) => {
      // 1. Verify Wallet
      const [wallet] = await tx.select().from(wallets).where(and(eq(wallets.id, walletId), eq(wallets.userId, userId))).limit(1);
      if (!wallet) throw new Error("Wallet not found.");
      
      if (type === "RECEIVABLE" && Number(wallet.balance) < totalAmount) {
         throw new Error("Insufficient wallet balance to lend money.");
      }

      // 2. Insert Debt
      const [newDebt] = await tx.insert(debts).values({
        userId,
        name: encryptDeterministic(name),
        type,
        totalAmount: totalAmount.toFixed(2),
        remainingAmount: totalAmount.toFixed(2),
        dueDate,
      }).returning();

      // 3. Resolve category
      const catName = type === "PAYABLE" ? "Terima Pinjaman" : "Memberi Pinjaman";
      let category = await tx.select().from(categories).where(and(eq(categories.name, catName), sql`${categories.userId} = ${userId} OR ${categories.userId} IS NULL`)).limit(1).then(r => r[0]);
      if (!category) {
        [category] = await tx.insert(categories).values({
          userId,
          name: catName,
          type: type === "PAYABLE" ? "INCOME" : "EXPENSE",
          icon: "Briefcase"
        }).returning();
      }

      // 4. Update Wallet & Insert Transaction
      const txType = type === "PAYABLE" ? "INCOME" : "EXPENSE";
      if (txType === "EXPENSE") {
        await tx.update(wallets).set({ balance: sql`${wallets.balance} - ${totalAmount.toFixed(2)}` }).where(eq(wallets.id, walletId));
      } else {
        await tx.update(wallets).set({ balance: sql`${wallets.balance} + ${totalAmount.toFixed(2)}` }).where(eq(wallets.id, walletId));
      }

      await tx.insert(transactions).values({
        walletId,
        categoryId: category.id,
        amount: totalAmount.toFixed(2),
        type: txType,
        description: encryptDeterministic(type === "PAYABLE" ? `Terima Pinjaman: ${name}` : `Beri Pinjaman: ${name}`),
        date: new Date(),
      });

      return { ...newDebt, name };
    });

    revalidatePath("/dashboard");
    return { success: true, data: debt };
  } catch (err) {
    return { success: false, error: { code: "DB_ERROR", message: getErrorMessage(err) } };
  }
}

export async function getDebtsAction(): Promise<ActionResponse<(typeof debts.$inferSelect)[]>> {
  try {
    const session = await auth();
    if (!session?.user?.id) return { success: false, error: { code: "UNAUTHORIZED", message: "Not logged in" } };

    const userDebts = await db.select().from(debts).where(eq(debts.userId, session.user.id)).orderBy(debts.createdAt);
    const decryptedDebts = userDebts.map(d => ({ ...d, name: decryptDeterministic(d.name) }));
    return { success: true, data: decryptedDebts };
  } catch (err) {
    return { success: false, error: { code: "DB_ERROR", message: getErrorMessage(err) } };
  }
}

const PayDebtSchema = z.object({
  debtId: z.string().min(1),
  walletId: z.string().min(1),
  amount: z.number().positive(),
});

export async function payDebtAction(rawData: z.infer<typeof PayDebtSchema>): Promise<ActionResponse<void>> {
  try {
    const session = await auth();
    if (!session?.user?.id) return { success: false, error: { code: "UNAUTHORIZED", message: "Not logged in" } };

    const parsed = PayDebtSchema.safeParse(rawData);
    if (!parsed.success) return { success: false, error: { code: "VALIDATION", message: "Invalid input" } };

    const { debtId, walletId, amount } = parsed.data;
    const userId = session.user.id;

    await db.transaction(async (tx) => {
      // 1. Verify Debt
      const [debt] = await tx.select().from(debts).where(and(eq(debts.id, debtId), eq(debts.userId, userId))).limit(1);
      if (!debt) throw new Error("Debt not found.");
      const plainDebtName = decryptDeterministic(debt.name);
      if (Number(debt.remainingAmount) < amount) throw new Error("Amount exceeds remaining debt.");

      // 2. Verify Wallet
      const [wallet] = await tx.select().from(wallets).where(and(eq(wallets.id, walletId), eq(wallets.userId, userId))).limit(1);
      if (!wallet) throw new Error("Wallet not found.");

      // 3. Resolve category (Hutang / Piutang)
      const catName = debt.type === "PAYABLE" ? "Bayar Hutang" : "Terima Piutang";
      let category = await tx.select().from(categories).where(and(eq(categories.name, catName), sql`${categories.userId} = ${userId} OR ${categories.userId} IS NULL`)).limit(1).then(r => r[0]);
      if (!category) {
        [category] = await tx.insert(categories).values({
          userId,
          name: catName,
          type: debt.type === "PAYABLE" ? "EXPENSE" : "INCOME",
          icon: "Briefcase"
        }).returning();
      }

      // 4. Update Debt
      await tx.update(debts).set({
        remainingAmount: sql`${debts.remainingAmount} - ${amount.toFixed(2)}`
      }).where(eq(debts.id, debtId));

      // 5. Update Wallet
      const txType = debt.type === "PAYABLE" ? "EXPENSE" : "INCOME";
      if (txType === "EXPENSE") {
        await tx.update(wallets).set({ balance: sql`${wallets.balance} - ${amount.toFixed(2)}` }).where(eq(wallets.id, walletId));
      } else {
        await tx.update(wallets).set({ balance: sql`${wallets.balance} + ${amount.toFixed(2)}` }).where(eq(wallets.id, walletId));
      }

      // 6. Create Transaction Log
      await tx.insert(transactions).values({
        walletId,
        categoryId: category.id,
        amount: amount.toFixed(2),
        type: txType,
        description: encryptDeterministic(`Cicilan: ${plainDebtName}`),
        date: new Date(),
      });
    });

    revalidatePath("/dashboard");
    return { success: true };
  } catch (err) {
    return { success: false, error: { code: "DB_ERROR", message: getErrorMessage(err) } };
  }
}
