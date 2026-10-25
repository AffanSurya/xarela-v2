"use server";

import { auth } from "@/auth";
import { db } from "@/db";
import { transactions, wallets, categories } from "@/db/schema";
import { eq, and, gte, lte, asc } from "drizzle-orm";
import { decryptDeterministic } from "@/lib/encryption";
import type { ActionResponse, TransactionWithDetails } from "@/actions/transaction";

export interface DayCalendarData {
  date: string; // YYYY-MM-DD
  totalIncome: number;
  totalExpense: number;
  netBalance: number;
  transactionCount: number;
  transactions: TransactionWithDetails[];
}

export interface MonthCalendarData {
  year: number;
  month: number; // 1-12
  totalIncome: number;
  totalExpense: number;
  netBalance: number;
  transactionCount: number;
}

export interface YearCalendarData {
  year: number;
  totalIncome: number;
  totalExpense: number;
  netBalance: number;
  transactionCount: number;
}

function getErrorMessage(err: unknown): string {
  return err instanceof Error ? err.message : "An unexpected error occurred.";
}

/**
 * Fetch daily summarized transactions for a specific month (1-indexed month: 1 - 12)
 */
export async function getCalendarDailyDataAction(
  year: number,
  month: number
): Promise<ActionResponse<{ days: Record<string, DayCalendarData>; summary: { totalIncome: number; totalExpense: number; netBalance: number } }>> {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return {
        success: false,
        error: { code: "UNAUTHORIZED", message: "You must be logged in to fetch calendar data." },
      };
    }

    const userId = session.user.id;
    const startDate = new Date(year, month - 1, 1, 0, 0, 0, 0);
    const endDate = new Date(year, month, 0, 23, 59, 59, 999);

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
          gte(transactions.date, startDate),
          lte(transactions.date, endDate)
        )
      )
      .orderBy(asc(transactions.date));

    const days: Record<string, DayCalendarData> = {};
    let totalIncome = 0;
    let totalExpense = 0;

    for (const t of userTransactions) {
      const decryptedDescription = t.description ? decryptDeterministic(t.description) : null;
      const txItem: TransactionWithDetails = {
        ...t,
        description: decryptedDescription,
      };

      const dateObj = new Date(t.date);
      const y = dateObj.getFullYear();
      const m = String(dateObj.getMonth() + 1).padStart(2, "0");
      const d = String(dateObj.getDate()).padStart(2, "0");
      const dateKey = `${y}-${m}-${d}`;

      if (!days[dateKey]) {
        days[dateKey] = {
          date: dateKey,
          totalIncome: 0,
          totalExpense: 0,
          netBalance: 0,
          transactionCount: 0,
          transactions: [],
        };
      }

      const numAmount = Number(t.amount) || 0;
      days[dateKey].transactions.push(txItem);
      days[dateKey].transactionCount += 1;

      if (t.type === "INCOME") {
        days[dateKey].totalIncome += numAmount;
        totalIncome += numAmount;
      } else if (t.type === "EXPENSE") {
        days[dateKey].totalExpense += numAmount;
        totalExpense += numAmount;
      }
      days[dateKey].netBalance = days[dateKey].totalIncome - days[dateKey].totalExpense;
    }

    return {
      success: true,
      data: {
        days,
        summary: {
          totalIncome,
          totalExpense,
          netBalance: totalIncome - totalExpense,
        },
      },
    };
  } catch (err) {
    return {
      success: false,
      error: { code: "INTERNAL_ERROR", message: getErrorMessage(err) },
    };
  }
}

/**
 * Fetch monthly summarized transactions for a whole year (12 months)
 */
export async function getCalendarMonthlyDataAction(
  year: number
): Promise<ActionResponse<{ months: MonthCalendarData[]; summary: { totalIncome: number; totalExpense: number; netBalance: number } }>> {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return {
        success: false,
        error: { code: "UNAUTHORIZED", message: "You must be logged in to fetch calendar data." },
      };
    }

    const userId = session.user.id;
    const startDate = new Date(year, 0, 1, 0, 0, 0, 0);
    const endDate = new Date(year, 11, 31, 23, 59, 59, 999);

    const userTransactions = await db
      .select({
        amount: transactions.amount,
        type: transactions.type,
        date: transactions.date,
      })
      .from(transactions)
      .innerJoin(wallets, eq(transactions.walletId, wallets.id))
      .where(
        and(
          eq(wallets.userId, userId),
          gte(transactions.date, startDate),
          lte(transactions.date, endDate)
        )
      );

    const months: MonthCalendarData[] = Array.from({ length: 12 }, (_, i) => ({
      year,
      month: i + 1,
      totalIncome: 0,
      totalExpense: 0,
      netBalance: 0,
      transactionCount: 0,
    }));

    let totalIncome = 0;
    let totalExpense = 0;

    for (const t of userTransactions) {
      const dateObj = new Date(t.date);
      const mIdx = dateObj.getMonth();
      const numAmount = Number(t.amount) || 0;

      months[mIdx].transactionCount += 1;
      if (t.type === "INCOME") {
        months[mIdx].totalIncome += numAmount;
        totalIncome += numAmount;
      } else if (t.type === "EXPENSE") {
        months[mIdx].totalExpense += numAmount;
        totalExpense += numAmount;
      }
      months[mIdx].netBalance = months[mIdx].totalIncome - months[mIdx].totalExpense;
    }

    return {
      success: true,
      data: {
        months,
        summary: {
          totalIncome,
          totalExpense,
          netBalance: totalIncome - totalExpense,
        },
      },
    };
  } catch (err) {
    return {
      success: false,
      error: { code: "INTERNAL_ERROR", message: getErrorMessage(err) },
    };
  }
}

/**
 * Fetch yearly summarized transactions for multi-year view
 */
export async function getCalendarYearlyDataAction(
  startYear?: number,
  endYear?: number
): Promise<ActionResponse<{ years: YearCalendarData[]; summary: { totalIncome: number; totalExpense: number; netBalance: number } }>> {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return {
        success: false,
        error: { code: "UNAUTHORIZED", message: "You must be logged in to fetch calendar data." },
      };
    }

    const currentYear = new Date().getFullYear();
    const sYear = startYear || currentYear - 4;
    const eYear = endYear || currentYear + 1;

    const userId = session.user.id;
    const startDate = new Date(sYear, 0, 1, 0, 0, 0, 0);
    const endDate = new Date(eYear, 11, 31, 23, 59, 59, 999);

    const userTransactions = await db
      .select({
        amount: transactions.amount,
        type: transactions.type,
        date: transactions.date,
      })
      .from(transactions)
      .innerJoin(wallets, eq(transactions.walletId, wallets.id))
      .where(
        and(
          eq(wallets.userId, userId),
          gte(transactions.date, startDate),
          lte(transactions.date, endDate)
        )
      );

    const yearMap: Record<number, YearCalendarData> = {};
    for (let yr = sYear; yr <= eYear; yr++) {
      yearMap[yr] = {
        year: yr,
        totalIncome: 0,
        totalExpense: 0,
        netBalance: 0,
        transactionCount: 0,
      };
    }

    let totalIncome = 0;
    let totalExpense = 0;

    for (const t of userTransactions) {
      const dateObj = new Date(t.date);
      const yr = dateObj.getFullYear();
      if (!yearMap[yr]) {
        yearMap[yr] = {
          year: yr,
          totalIncome: 0,
          totalExpense: 0,
          netBalance: 0,
          transactionCount: 0,
        };
      }

      const numAmount = Number(t.amount) || 0;
      yearMap[yr].transactionCount += 1;

      if (t.type === "INCOME") {
        yearMap[yr].totalIncome += numAmount;
        totalIncome += numAmount;
      } else if (t.type === "EXPENSE") {
        yearMap[yr].totalExpense += numAmount;
        totalExpense += numAmount;
      }
      yearMap[yr].netBalance = yearMap[yr].totalIncome - yearMap[yr].totalExpense;
    }

    const years = Object.values(yearMap).sort((a, b) => a.year - b.year);

    return {
      success: true,
      data: {
        years,
        summary: {
          totalIncome,
          totalExpense,
          netBalance: totalIncome - totalExpense,
        },
      },
    };
  } catch (err) {
    return {
      success: false,
      error: { code: "INTERNAL_ERROR", message: getErrorMessage(err) },
    };
  }
}
