"use server";

import { auth } from "@/auth";
import { db } from "@/db";
import { passiveIncome, wallets, transactions, categories } from "@/db/schema";
import { eq, and, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";

export type ActionResponse<T> =
  | { success: true; data?: T }
  | { success: false; error: { code: string; message: string; fields?: Record<string, string> } };

function getErrorMessage(err: unknown): string {
  return err instanceof Error ? err.message : "An unexpected error occurred.";
}

const DividendSchema = z.object({
  assetName: z.string().min(1, "Nama aset wajib diisi"),
  amount: z.coerce.number().positive("Nominal dividen harus lebih dari 0"),
  currency: z.string().default("IDR"),
  date: z.coerce.date(),
  walletId: z.string().optional(),
});

export async function addDividendAction(rawData: z.infer<typeof DividendSchema>): Promise<ActionResponse<void>> {
  try {
    const session = await auth();
    if (!session?.user?.id) return { success: false, error: { code: "UNAUTHORIZED", message: "Not logged in" } };

    const parsed = DividendSchema.safeParse(rawData);
    if (!parsed.success) {
      return { success: false, error: { code: "VALIDATION_ERROR", message: "Invalid input" } };
    }

    const { assetName, amount, currency, date, walletId } = parsed.data;

    await db.transaction(async (tx) => {
      // 1. Catat ke tabel passiveIncome
      const status = walletId ? "PAID_TO_WALLET" : "HELD_IN_BROKER";
      
      await tx.insert(passiveIncome).values({
        userId: session.user.id,
        assetName: assetName,
        type: "DIVIDEND",
        amount: amount.toString(),
        currency: currency,
        status: status,
        date: date,
      });

      // 2. Jika wallet dipilih, tambah saldo dan catat transaksi INCOME
      if (walletId) {
        const [wallet] = await tx
          .select()
          .from(wallets)
          .where(and(eq(wallets.id, walletId), eq(wallets.userId, session.user.id)))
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

        // Tambah Saldo (Aset fiat naik)
        await tx.update(wallets)
          .set({ balance: sql`${wallets.balance} + ${amount.toFixed(2)}` })
          .where(eq(wallets.id, walletId));

        // Catat transaksi INCOME
        await tx.insert(transactions).values({
          walletId: walletId,
          categoryId,
          amount: amount.toFixed(2),
          type: "INCOME",
          description: `Dividen: ${assetName}`,
          date: date,
        });
      }
    });

    revalidatePath("/dashboard/stocks");
    revalidatePath("/dashboard");
    return { success: true };
  } catch (err) {
    return { success: false, error: { code: "DB_ERROR", message: getErrorMessage(err) } };
  }
}
