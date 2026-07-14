"use server";

import { auth } from "@/auth";
import { db } from "@/db";
import { mutualFundAssets, mutualFundTransactions, wallets, transactions, categories } from "@/db/schema";
import { eq, and, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";

export type ActionResponse<T> =
  | { success: true; data?: T }
  | { success: false; error: { code: string; message: string; fields?: Record<string, string> } };

function getErrorMessage(err: unknown): string {
  return err instanceof Error ? err.message : "An unexpected error occurred.";
}

const AddMutualFundSchema = z.object({
  fundName: z.string().min(1, "Nama produk wajib diisi"),
  managerName: z.string().optional(),
  fundType: z.enum(["PASAR_UANG", "PENDAPATAN_TETAP", "CAMPURAN", "SAHAM", "INDEX"]),
  platform: z.string().default("Bibit"),
  totalUnits: z.coerce.number().positive("Unit harus lebih dari 0"),
  totalInvested: z.coerce.number().positive("Investasi harus lebih dari 0"),
  currentNav: z.coerce.number().positive("NAB harus lebih dari 0"),
  fundCode: z.string().optional(),
  deductWalletId: z.string().optional(),
});

const UpdateMutualFundSchema = z.object({
  id: z.string(),
  totalUnits: z.coerce.number().positive("Unit harus lebih dari 0"),
  totalInvested: z.coerce.number().positive("Investasi harus lebih dari 0"),
  currentNav: z.coerce.number().positive("NAB harus lebih dari 0"),
});

export async function addMutualFundAction(
  rawData: z.infer<typeof AddMutualFundSchema>
): Promise<ActionResponse<typeof mutualFundAssets.$inferSelect>> {
  try {
    const session = await auth();
    if (!session?.user?.id) return { success: false, error: { code: "UNAUTHORIZED", message: "Not logged in" } };

    const parsed = AddMutualFundSchema.safeParse(rawData);
    if (!parsed.success) {
      return { success: false, error: { code: "VALIDATION_ERROR", message: "Invalid input" } };
    }

    const mf = await db.transaction(async (tx) => {
      const [newMf] = await tx
        .insert(mutualFundAssets)
        .values({
          userId: session.user.id,
          fundName: parsed.data.fundName,
          managerName: parsed.data.managerName || null,
          fundType: parsed.data.fundType,
          platform: parsed.data.platform,
          fundCode: parsed.data.fundCode || null,
          totalUnits: parsed.data.totalUnits.toString(),
          totalInvested: parsed.data.totalInvested.toString(),
          currentNav: parsed.data.currentNav.toString(),
          navDate: new Date(),
        })
        .returning();

      if (parsed.data.totalUnits > 0 && parsed.data.totalInvested > 0) {
        // Create initial BUY transaction
        await tx.insert(mutualFundTransactions).values({
          assetId: newMf.id,
          type: "BUY",
          units: parsed.data.totalUnits.toString(),
          pricePerUnit: (parsed.data.totalInvested / parsed.data.totalUnits).toString(),
          totalAmount: parsed.data.totalInvested.toString(),
          feeAmount: "0",
          date: new Date(),
        });

        // Handle Wallet Deduction if requested
        if (parsed.data.deductWalletId) {
          const totalCost = parsed.data.totalInvested;
          
          const [wallet] = await tx
            .select()
            .from(wallets)
            .where(and(eq(wallets.id, parsed.data.deductWalletId), eq(wallets.userId, session.user.id)))
            .limit(1);

          if (!wallet) throw new Error("Dompet tidak ditemukan.");
          if (Number(wallet.balance) < totalCost) {
            throw new Error(`Saldo dompet tidak mencukupi untuk transaksi ini. Saldo: ${wallet.balance}, Dibutuhkan: ${totalCost}`);
          }

          // Get or Create "Investasi" Category
          const existingCats = await tx.select().from(categories).where(
            and(eq(categories.userId, session.user.id), eq(categories.name, "Investasi"), eq(categories.type, "EXPENSE"))
          ).limit(1);
          
          let categoryId = existingCats.length > 0 ? existingCats[0].id : null;
          if (!categoryId) {
            const [newCat] = await tx.insert(categories).values({
              userId: session.user.id,
              name: "Investasi",
              type: "EXPENSE",
              icon: "📈",
            }).returning();
            categoryId = newCat.id;
          }

          // Deduct Balance
          await tx.update(wallets)
            .set({ balance: sql`${wallets.balance} - ${totalCost.toFixed(2)}` })
            .where(eq(wallets.id, parsed.data.deductWalletId));

          // Insert Transaction
          await tx.insert(transactions).values({
            walletId: parsed.data.deductWalletId,
            categoryId,
            amount: totalCost.toFixed(2),
            type: "EXPENSE",
            description: `Pembelian Reksadana: ${parsed.data.fundName}`,
            date: new Date(),
          });
        }
      }

      return newMf;
    });

    revalidatePath("/dashboard/mutual-funds");
    revalidatePath("/dashboard");
    return { success: true, data: mf };
  } catch (err) {
    return { success: false, error: { code: "DB_ERROR", message: getErrorMessage(err) } };
  }
}

export async function updateMutualFundAction(
  rawData: z.infer<typeof UpdateMutualFundSchema>
): Promise<ActionResponse<void>> {
  try {
    const session = await auth();
    if (!session?.user?.id) return { success: false, error: { code: "UNAUTHORIZED", message: "Not logged in" } };

    const parsed = UpdateMutualFundSchema.safeParse(rawData);
    if (!parsed.success) {
      return { success: false, error: { code: "VALIDATION_ERROR", message: "Invalid input" } };
    }

    await db
      .update(mutualFundAssets)
      .set({
        totalUnits: parsed.data.totalUnits.toString(),
        totalInvested: parsed.data.totalInvested.toString(),
        currentNav: parsed.data.currentNav.toString(),
        navDate: new Date(),
        updatedAt: new Date(),
      })
      .where(and(eq(mutualFundAssets.id, parsed.data.id), eq(mutualFundAssets.userId, session.user.id)));

    revalidatePath("/dashboard/mutual-funds");
    revalidatePath("/dashboard");
    return { success: true };
  } catch (err) {
    return { success: false, error: { code: "DB_ERROR", message: getErrorMessage(err) } };
  }
}

export async function removeMutualFundAction(id: string): Promise<ActionResponse<void>> {
  try {
    const session = await auth();
    if (!session?.user?.id) return { success: false, error: { code: "UNAUTHORIZED", message: "Not logged in" } };

    await db
      .delete(mutualFundAssets)
      .where(and(eq(mutualFundAssets.id, id), eq(mutualFundAssets.userId, session.user.id)));

    revalidatePath("/dashboard/mutual-funds");
    revalidatePath("/dashboard");
    return { success: true };
  } catch (err) {
    return { success: false, error: { code: "DB_ERROR", message: getErrorMessage(err) } };
  }
}

export async function updateNavAction(id: string, newNav: number, fundCode?: string): Promise<ActionResponse<void>> {
  try {
    const session = await auth();
    if (!session?.user?.id) return { success: false, error: { code: "UNAUTHORIZED", message: "Not logged in" } };

    if (newNav <= 0) {
        return { success: false, error: { code: "VALIDATION_ERROR", message: "NAV must be positive" } };
    }

    const updateData: {
      currentNav: string;
      navDate: Date;
      updatedAt: Date;
      fundCode?: string | null;
    } = {
      currentNav: newNav.toString(),
      navDate: new Date(),
      updatedAt: new Date(),
    };

    if (fundCode !== undefined) {
      updateData.fundCode = fundCode === "" ? null : fundCode;
    }

    await db
      .update(mutualFundAssets)
      .set(updateData)
      .where(and(eq(mutualFundAssets.id, id), eq(mutualFundAssets.userId, session.user.id)));

    revalidatePath("/dashboard/mutual-funds");
    revalidatePath("/dashboard");
    return { success: true };
  } catch (err) {
    return { success: false, error: { code: "DB_ERROR", message: getErrorMessage(err) } };
  }
}

export async function bulkUpdateNavAction(
  updates: { id: string; nav: number }[]
): Promise<ActionResponse<void>> {
  try {
    const session = await auth();
    if (!session?.user?.id) return { success: false, error: { code: "UNAUTHORIZED", message: "Not logged in" } };

    await db.transaction(async (tx) => {
      for (const update of updates) {
        if (update.nav > 0) {
            await tx
            .update(mutualFundAssets)
            .set({
                currentNav: update.nav.toString(),
                navDate: new Date(),
                updatedAt: new Date(),
            })
            .where(and(eq(mutualFundAssets.id, update.id), eq(mutualFundAssets.userId, session.user.id)));
        }
      }
    });

    revalidatePath("/dashboard/mutual-funds");
    revalidatePath("/dashboard");
    return { success: true };
  } catch (err) {
    return { success: false, error: { code: "DB_ERROR", message: getErrorMessage(err) } };
  }
}

const MutualFundTransactionSchema = z.object({
  assetId: z.string(),
  type: z.enum(["BUY", "SELL"]),
  units: z.coerce.number().positive("Unit harus lebih dari 0"),
  pricePerUnit: z.coerce.number().positive("Harga per unit harus lebih dari 0"),
  feeAmount: z.coerce.number().min(0, "Biaya admin tidak boleh negatif").default(0),
  date: z.coerce.date(),
  addToWalletId: z.string().optional(),
});

export async function addMutualFundTransactionAction(
  rawData: z.infer<typeof MutualFundTransactionSchema>
): Promise<ActionResponse<void>> {
  try {
    const session = await auth();
    if (!session?.user?.id) return { success: false, error: { code: "UNAUTHORIZED", message: "Not logged in" } };

    const parsed = MutualFundTransactionSchema.safeParse(rawData);
    if (!parsed.success) {
      return { success: false, error: { code: "VALIDATION_ERROR", message: "Invalid input" } };
    }

    const { assetId, type, units, pricePerUnit, feeAmount, date } = parsed.data;
    const totalAmount = units * pricePerUnit;

    await db.transaction(async (tx) => {
      // 1. Verify asset belongs to user
      const asset = await tx.query.mutualFundAssets.findFirst({
        where: and(eq(mutualFundAssets.id, assetId), eq(mutualFundAssets.userId, session.user.id)),
      });

      if (!asset) {
        throw new Error("Reksadana tidak ditemukan");
      }

      if (type === "SELL" && Number(asset.totalUnits) < units) {
        throw new Error("Unit yang dijual melebihi saldo yang dimiliki");
      }

      // 2. Calculate WAC, new totals, and Realized PnL
      const currentUnits = Number(asset.totalUnits);
      const currentInvested = Number(asset.totalInvested);
      const avgCost = currentUnits > 0 ? currentInvested / currentUnits : 0;

      let newUnits = currentUnits;
      let newInvested = currentInvested;
      let realizedPnl: number | null = null;

      if (type === "BUY") {
        newUnits = currentUnits + units;
        // Include fee in cost basis (Opsi A)
        newInvested = currentInvested + totalAmount + feeAmount;
      } else if (type === "SELL") {
        newUnits = currentUnits - units;
        
        if (newUnits <= 0) {
          // Complete exit
          newUnits = 0;
          newInvested = 0;
        } else {
          // Proportional reduction based on WAC
          newInvested = currentInvested - (avgCost * units);
          if (newInvested < 0) newInvested = 0;
        }

        // Calculate Realized PnL
        realizedPnl = ((pricePerUnit - avgCost) * units) - feeAmount;
      }

      // 3. Insert transaction
      await tx.insert(mutualFundTransactions).values({
        assetId,
        type,
        units: units.toString(),
        pricePerUnit: pricePerUnit.toString(),
        feeAmount: feeAmount.toString(),
        totalAmount: totalAmount.toString(),
        realizedPnl: realizedPnl !== null ? realizedPnl.toString() : null,
        date,
      });

      await tx
        .update(mutualFundAssets)
        .set({
          totalUnits: newUnits.toString(),
          totalInvested: newInvested.toString(),
          updatedAt: new Date(),
        })
        .where(eq(mutualFundAssets.id, assetId));

      // 4. Handle Wallet Addition for SELL (Reverse Flow)
      if (type === "SELL" && parsed.data.addToWalletId) {
        const netPayout = totalAmount - feeAmount;

        const [wallet] = await tx
          .select()
          .from(wallets)
          .where(and(eq(wallets.id, parsed.data.addToWalletId), eq(wallets.userId, session.user.id)))
          .limit(1);

        if (!wallet) throw new Error("Dompet tujuan tidak ditemukan.");

        // Cari atau buat kategori "Pencairan Reksadana"
        const existingCats = await tx.select().from(categories).where(
          and(eq(categories.userId, session.user.id), eq(categories.name, "Pencairan Reksadana"), eq(categories.type, "INCOME"))
        ).limit(1);
        
        let categoryId = existingCats.length > 0 ? existingCats[0].id : null;
        if (!categoryId) {
          const [newCat] = await tx.insert(categories).values({
            userId: session.user.id,
            name: "Pencairan Reksadana",
            type: "INCOME",
            icon: "💸",
          }).returning();
          categoryId = newCat.id;
        }

        // Tambah Saldo (Aset fiat naik)
        await tx.update(wallets)
          .set({ balance: sql`${wallets.balance} + ${netPayout.toFixed(2)}` })
          .where(eq(wallets.id, parsed.data.addToWalletId));

        // Catat transaksi INCOME
        await tx.insert(transactions).values({
          walletId: parsed.data.addToWalletId,
          categoryId,
          amount: netPayout.toFixed(2),
          type: "INCOME",
          description: `Jual Reksadana: ${asset.fundName}`,
          date,
        });
      }
    });

    revalidatePath("/dashboard/mutual-funds");
    revalidatePath("/dashboard");
    return { success: true };
  } catch (err) {
    return { success: false, error: { code: "DB_ERROR", message: getErrorMessage(err) } };
  }
}

const MutualFundSplitSchema = z.object({
  assetId: z.string(),
  type: z.enum(["SPLIT", "REVERSE_SPLIT"]),
  ratioMultiplier: z.coerce.number().positive(),
  date: z.coerce.date(),
});

export async function addMutualFundSplitAction(
  rawData: z.infer<typeof MutualFundSplitSchema>
): Promise<ActionResponse<void>> {
  try {
    const session = await auth();
    if (!session?.user?.id) return { success: false, error: { code: "UNAUTHORIZED", message: "Not logged in" } };

    const parsed = MutualFundSplitSchema.safeParse(rawData);
    if (!parsed.success) {
      return { success: false, error: { code: "VALIDATION_ERROR", message: "Invalid input" } };
    }

    const { assetId, type, ratioMultiplier, date } = parsed.data;

    await db.transaction(async (tx) => {
      const asset = await tx.query.mutualFundAssets.findFirst({
        where: and(eq(mutualFundAssets.id, assetId), eq(mutualFundAssets.userId, session.user.id)),
      });

      if (!asset) {
        throw new Error("Reksadana tidak ditemukan");
      }

      const currentUnits = Number(asset.totalUnits);
      const currentInvested = Number(asset.totalInvested);
      const avgCost = currentUnits > 0 ? currentInvested / currentUnits : 0;

      let newUnits = currentUnits;
      let newAvgCost = avgCost;

      if (type === "SPLIT") {
        newUnits = currentUnits * ratioMultiplier;
        newAvgCost = avgCost / ratioMultiplier;
      } else if (type === "REVERSE_SPLIT") {
        newUnits = currentUnits / ratioMultiplier;
        newAvgCost = avgCost * ratioMultiplier;
      }

      // Invested amount remains the same, because newUnits * newAvgCost = currentInvested

      await tx.insert(mutualFundTransactions).values({
        assetId,
        type,
        units: currentUnits.toString(), // We can store the old units here or 0, let's use old units as reference
        pricePerUnit: avgCost.toString(),
        feeAmount: "0",
        totalAmount: "0",
        date,
      });

      await tx.update(mutualFundAssets).set({
        totalUnits: newUnits.toString(),
        updatedAt: new Date(),
      }).where(eq(mutualFundAssets.id, assetId));
    });

    revalidatePath("/dashboard/mutual-funds");
    revalidatePath("/dashboard");
    return { success: true };
  } catch (err) {
    return { success: false, error: { code: "DB_ERROR", message: getErrorMessage(err) } };
  }
}

