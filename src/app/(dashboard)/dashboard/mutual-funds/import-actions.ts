"use server";

import { auth } from "@/auth";
import { db } from "@/db";
import { mutualFundAssets, mutualFundTransactions } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { revalidatePath } from "next/cache";

type ImportedFund = {
  fundName: string;
  fundType: "PASAR_UANG" | "PENDAPATAN_TETAP" | "CAMPURAN" | "SAHAM" | "INDEX";
  platform: string;
  totalUnits: number;
  totalInvested: number;
  currentNav: number;
};

export async function importMutualFundsAction(
  funds: ImportedFund[]
): Promise<{ success: boolean; error?: string; count?: number }> {
  try {
    const session = await auth();
    if (!session?.user?.id) return { success: false, error: "Not logged in" };

    let importedCount = 0;

    await db.transaction(async (tx) => {
      for (const fund of funds) {
        // Simple deduplication: Check if fund already exists for this user with same platform
        const existing = await tx.query.mutualFundAssets.findFirst({
          where: and(
            eq(mutualFundAssets.userId, session.user.id),
            eq(mutualFundAssets.fundName, fund.fundName),
            eq(mutualFundAssets.platform, fund.platform)
          ),
        });

        if (existing) {
          // Skip or update? Let's skip for simplicity in batch import
          continue;
        }

        const [newMf] = await tx
          .insert(mutualFundAssets)
          .values({
            userId: session.user.id,
            fundName: fund.fundName,
            fundType: fund.fundType,
            platform: fund.platform,
            totalUnits: fund.totalUnits.toString(),
            totalInvested: fund.totalInvested.toString(),
            currentNav: fund.currentNav.toString(),
            navDate: new Date(),
          })
          .returning();

        if (fund.totalUnits > 0 && fund.totalInvested > 0) {
          // Create initial BUY transaction
          await tx.insert(mutualFundTransactions).values({
            assetId: newMf.id,
            type: "BUY",
            units: fund.totalUnits.toString(),
            pricePerUnit: (fund.totalInvested / fund.totalUnits).toString(),
            totalAmount: fund.totalInvested.toString(),
            feeAmount: "0",
            date: new Date(),
          });
        }
        importedCount++;
      }
    });

    revalidatePath("/dashboard/mutual-funds");
    revalidatePath("/dashboard");
    return { success: true, count: importedCount };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : String(err) };
  }
}
