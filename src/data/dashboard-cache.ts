import { cache } from "react";
import { getWalletsAction } from "@/actions/wallet";
import { getTransactionsAction } from "@/actions/transaction";
import { getSubscriptionsAction } from "@/actions/subscription";
import { getCategoriesAction } from "@/actions/category";
import { getSavingsGoalsAction } from "@/actions/savings";
import { getDebtsAction } from "@/actions/debt";
import { getHistoricalNetWorthAction, ensureDailySnapshotAction } from "@/actions/wealth";
import { db } from "@/db";
import { users, cryptoConnections, cryptoAssets, stockAssets, mutualFundAssets } from "@/db/schema";
import { eq, inArray } from "drizzle-orm";
import { auth } from "@/auth";

export const getCachedSession = cache(async () => {
  return await auth();
});

export const getCachedWallets = cache(async () => {
  return await getWalletsAction();
});

export const getCachedTransactions = cache(async (month?: number, year?: number) => {
  let startDate: Date | undefined;
  let endDate: Date | undefined;

  if (month && year) {
    startDate = new Date(year, month - 1, 1);
    endDate = new Date(year, month, 0, 23, 59, 59, 999);
  } else if (month !== 0 && year !== 0) {
    // Default to current month if no params and not explicitly requesting all-time (0, 0)
    const now = new Date();
    startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
  }

  return await getTransactionsAction({ startDate, endDate });
});

export const getCachedSubscriptions = cache(async () => {
  return await getSubscriptionsAction();
});

export const getCachedCategories = cache(async () => {
  return await getCategoriesAction();
});

export const getCachedSavingsGoals = cache(async () => {
  return await getSavingsGoalsAction();
});

export const getCachedDebts = cache(async () => {
  return await getDebtsAction();
});

export const getCachedUserRecord = cache(async (userId: string) => {
  const result = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  return result[0] || null;
});

export const getCachedHistoricalNetWorth = cache(async () => {
  // ensureDailySnapshotAction is also called here implicitly since it's part of the historical data process
  // We wrap ensureDailySnapshotAction inside getHistoricalNetWorthAction or run it alongside it.
  await ensureDailySnapshotAction();
  return await getHistoricalNetWorthAction();
});

export const getCachedCryptoSummary = cache(async (userId: string) => {
  const cryptoConns = await db.select().from(cryptoConnections).where(eq(cryptoConnections.userId, userId));
  const connIds = cryptoConns.map((c) => c.id);
  const cAssets = connIds.length > 0
    ? await db.select().from(cryptoAssets).where(inArray(cryptoAssets.connectionId, connIds))
    : [];
    
  return {
    totalFiatValue: cAssets.reduce((sum, a) => sum + Number(a.fiatValue), 0),
    count: cAssets.length,
  };
});

export const getCachedStockSummary = cache(async (userId: string) => {
  const sAssets = await db.select().from(stockAssets).where(eq(stockAssets.userId, userId));
  return {
    totalMarketValue: sAssets.reduce((sum, a) => sum + Number(a.shares) * Number(a.currentPrice), 0),
    totalInvestment: sAssets.reduce((sum, a) => sum + Number(a.shares) * Number(a.averageBuyPrice), 0),
    count: sAssets.length,
  };
});

export const getCachedMutualFundSummary = cache(async (userId: string) => {
  const mfAssets = await db.select()
    .from(mutualFundAssets)
    .where(eq(mutualFundAssets.userId, userId));

  return {
    totalMarketValue: mfAssets.reduce((sum, a) => sum + Number(a.totalUnits) * Number(a.currentNav), 0),
    totalInvested: mfAssets.reduce((sum, a) => sum + Number(a.totalInvested), 0),
    count: mfAssets.length,
  };
});

