"use server";

import { auth } from "@/auth";
import { db } from "@/db";
import { historicalNetWorth, passiveIncome, wallets, cryptoConnections, cryptoAssets, stockAssets, mutualFundAssets } from "@/db/schema";
import { eq, desc, asc, inArray, and } from "drizzle-orm";
import { z } from "zod";
import { revalidatePath } from "next/cache";

export type ActionResponse<T> =
  | { success: true; data?: T }
  | { success: false; error: { code: string; message: string; fields?: Record<string, string> } };

export async function getHistoricalNetWorthAction(): Promise<ActionResponse<(typeof historicalNetWorth.$inferSelect)[]>> {
  try {
    const session = await auth();
    if (!session?.user?.id) return { success: false, error: { code: "UNAUTHORIZED", message: "Unauthorized" } };

    const data = await db
      .select()
      .from(historicalNetWorth)
      .where(eq(historicalNetWorth.userId, session.user.id))
      .orderBy(asc(historicalNetWorth.date));

    return { success: true, data };
  } catch (err: unknown) {
    return { success: false, error: { code: "INTERNAL_ERROR", message: err instanceof Error ? err.message : String(err) } };
  }
}

export async function getPassiveIncomeAction(): Promise<ActionResponse<(typeof passiveIncome.$inferSelect)[]>> {
  try {
    const session = await auth();
    if (!session?.user?.id) return { success: false, error: { code: "UNAUTHORIZED", message: "Unauthorized" } };

    const data = await db
      .select()
      .from(passiveIncome)
      .where(eq(passiveIncome.userId, session.user.id))
      .orderBy(desc(passiveIncome.date));

    return { success: true, data };
  } catch (err: unknown) {
    return { success: false, error: { code: "INTERNAL_ERROR", message: err instanceof Error ? err.message : String(err) } };
  }
}

const CreatePassiveIncomeSchema = z.object({
  assetName: z.string().min(1, "Asset name is required"),
  type: z.enum(["DIVIDEND", "STAKING", "INTEREST", "OTHER"]),
  amount: z.coerce.number().positive(),
  currency: z.string().length(3).default("IDR"),
  status: z.enum(["PAID_TO_WALLET", "REINVESTED", "HELD_IN_BROKER"]),
  date: z.coerce.date(),
});

export async function addPassiveIncomeAction(
  rawData: z.infer<typeof CreatePassiveIncomeSchema>
): Promise<ActionResponse<typeof passiveIncome.$inferSelect>> {
  try {
    const session = await auth();
    if (!session?.user?.id) return { success: false, error: { code: "UNAUTHORIZED", message: "Unauthorized" } };

    const parsed = CreatePassiveIncomeSchema.safeParse(rawData);
    if (!parsed.success) return { success: false, error: { code: "VALIDATION_ERROR", message: "Invalid input" } };

    const [record] = await db.insert(passiveIncome).values({
      userId: session.user.id,
      ...parsed.data,
      amount: parsed.data.amount.toString(),
    }).returning();

    revalidatePath("/dashboard/wealth");
    return { success: true, data: record };
  } catch (err: unknown) {
    return { success: false, error: { code: "INTERNAL_ERROR", message: err instanceof Error ? err.message : String(err) } };
  }
}

export async function captureSnapshotAction(): Promise<ActionResponse<boolean>> {
  try {
    const session = await auth();
    if (!session?.user?.id) return { success: false, error: { code: "UNAUTHORIZED", message: "Unauthorized" } };
    const userId = session.user.id;

    const userWallets = await db.select().from(wallets).where(eq(wallets.userId, userId));
    const fiatTotal = userWallets.reduce((sum, w) => sum + Number(w.balance), 0);
    
    const cryptoConns = await db.select().from(cryptoConnections).where(eq(cryptoConnections.userId, userId));
    let cryptoTotal = 0;
    if (cryptoConns.length > 0) {
      const connIds = cryptoConns.map(c => c.id);
      const cAssets = await db.select().from(cryptoAssets).where(inArray(cryptoAssets.connectionId, connIds));
      cryptoTotal = cAssets.reduce((sum, a) => sum + Number(a.fiatValue), 0);
    }

    const sAssets = await db.select().from(stockAssets).where(eq(stockAssets.userId, userId));
    const stockTotal = sAssets.reduce((sum, a) => sum + (Number(a.shares) * Number(a.currentPrice)), 0);

    const mfAssets = await db.select()
      .from(mutualFundAssets)
      .where(eq(mutualFundAssets.userId, userId));
    const mutualFundTotal = mfAssets.reduce((sum, a) =>
      sum + Number(a.totalUnits) * Number(a.currentNav), 0);

    const grandTotal = fiatTotal + cryptoTotal + stockTotal + mutualFundTotal;

    await db.insert(historicalNetWorth).values({
      userId,
      fiatTotal: fiatTotal.toString(),
      cryptoTotal: cryptoTotal.toString(),
      stockTotal: stockTotal.toString(),
      mutualFundTotal: mutualFundTotal.toString(),
      grandTotal: grandTotal.toString(),
    });

    try {
      revalidatePath("/dashboard/wealth");
    } catch {
      // Ignore during SSR or if called in non-action context
    }
    return { success: true, data: true };
  } catch (err: unknown) {
    return { success: false, error: { code: "INTERNAL_ERROR", message: err instanceof Error ? err.message : String(err) } };
  }
}

export async function ensureDailySnapshotAction(): Promise<void> {
  try {
    const session = await auth();
    if (!session?.user?.id) return;
    const userId = session.user.id;

    // Check if snapshot exists for today
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // we need gte and lt from drizzle-orm
    const { gte, lt } = await import("drizzle-orm");

    const existing = await db.select().from(historicalNetWorth).where(
      and(
        eq(historicalNetWorth.userId, userId),
        gte(historicalNetWorth.date, today),
        lt(historicalNetWorth.date, tomorrow)
      )
    ).limit(1);

    if (existing.length === 0) {
      await captureSnapshotAction();
    }
  } catch (err) {
    console.error("Failed to ensure daily snapshot:", err);
  }
}
