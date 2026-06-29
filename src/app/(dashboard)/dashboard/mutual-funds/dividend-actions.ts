"use server";

import { auth } from "@/auth";
import { db } from "@/db";
import { mutualFundAssets, passiveIncome, wallets, transactions, categories, mutualFundTransactions } from "@/db/schema";
import { eq, and, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";

export type ActionResponse<T> =
  | { success: true; data?: T }
  | { success: false; error: { code: string; message: string; fields?: Record<string, string> } };

function getErrorMessage(err: unknown): string {
  return err instanceof Error ? err.message : "An unexpected error occurred.";
}

const MutualFundDividendSchema = z.object({
  assetId: z.string(),
  amount: z.coerce.number().positive("Nominal dividen harus lebih dari 0"),
  currency: z.string().default("IDR"),
  date: z.coerce.date(),
  addToWalletId: z.string().optional(),
  reinvestUnits: z.coerce.number().optional(),
});

export async function addMutualFundDividendAction(
  rawData: z.infer<typeof MutualFundDividendSchema>
): Promise<ActionResponse<void>> {
  try {
    const session = await auth();
    if (!session?.user?.id) return { success: false, error: { code: "UNAUTHORIZED", message: "Not logged in" } };

    const parsed = MutualFundDividendSchema.safeParse(rawData);
    if (!parsed.success) {
      return { success: false, error: { code: "VALIDATION_ERROR", message: "Invalid input" } };
    }

    const { assetId, amount, currency, date, addToWalletId, reinvestUnits } = parsed.data;

    await db.transaction(async (tx) => {
      // 1. Dapatkan informasi reksadana
      const asset = await tx.query.mutualFundAssets.findFirst({
        where: and(eq(mutualFundAssets.id, assetId), eq(mutualFundAssets.userId, session.user.id)),
      });

      if (!asset) throw new Error("Reksadana tidak ditemukan");

      // 2. Tentukan Status
      let status: "PAID_TO_WALLET" | "HELD_IN_BROKER" | "REINVESTED" = "HELD_IN_BROKER";
      if (addToWalletId) status = "PAID_TO_WALLET";
      else if (reinvestUnits && reinvestUnits > 0) status = "REINVESTED";

      // 3. Catat ke passiveIncome
      await tx.insert(passiveIncome).values({
        userId: session.user.id,
        assetName: asset.fundName,
        type: "DIVIDEND",
        amount: amount.toString(),
        currency: currency,
        status: status,
        date: date,
      });

      // 4. Jika cair ke dompet (PAID_TO_WALLET)
      if (addToWalletId) {
        const [wallet] = await tx
          .select()
          .from(wallets)
          .where(and(eq(wallets.id, addToWalletId), eq(wallets.userId, session.user.id)))
          .limit(1);

        if (!wallet) throw new Error("Dompet tidak ditemukan.");

        // Cari atau buat kategori "Passive Income"
        const existingCats = await tx.select().from(categories).where(
          and(eq(categories.userId, session.user.id), eq(categories.name, "Passive Income"), eq(categories.type, "INCOME"))
        ).limit(1);
        
        let categoryId = existingCats.length > 0 ? existingCats[0].id : null;
        if (!categoryId) {
          const [newCat] = await tx.insert(categories).values({
            userId: session.user.id,
            name: "Passive Income",
            type: "INCOME",
            icon: "💸",
          }).returning();
          categoryId = newCat.id;
        }

        // Tambah Saldo
        await tx.update(wallets)
          .set({ balance: sql`${wallets.balance} + ${amount.toFixed(2)}` })
          .where(eq(wallets.id, addToWalletId));

        // Catat transaksi INCOME
        await tx.insert(transactions).values({
          walletId: addToWalletId,
          categoryId,
          amount: amount.toFixed(2),
          type: "INCOME",
          description: `Dividen: ${asset.fundName}`,
          date: date,
        });
      }

      // 5. Jika Re-invest (Tambah Unit)
      if (reinvestUnits && reinvestUnits > 0) {
        // Catat transaksi beli reksadana (tanpa potong dompet)
        const pricePerUnit = amount / reinvestUnits;
        
        await tx.insert(mutualFundTransactions).values({
          assetId,
          type: "BUY",
          units: reinvestUnits.toString(),
          pricePerUnit: pricePerUnit.toString(),
          totalAmount: amount.toString(),
          feeAmount: "0",
          date,
        });

        // Update total asset
        await tx.update(mutualFundAssets).set({
          totalUnits: sql`${mutualFundAssets.totalUnits} + ${reinvestUnits.toString()}`,
          totalInvested: sql`${mutualFundAssets.totalInvested} + ${amount.toString()}`,
          updatedAt: new Date(),
        }).where(eq(mutualFundAssets.id, assetId));
      }
    });

    revalidatePath("/dashboard/mutual-funds");
    revalidatePath("/dashboard");
    return { success: true };
  } catch (err) {
    return { success: false, error: { code: "DB_ERROR", message: getErrorMessage(err) } };
  }
}
