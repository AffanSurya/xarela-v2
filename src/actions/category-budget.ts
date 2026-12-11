"use server";

import { auth } from "@/auth";
import { db } from "@/db";
import { categoryBudgets, transactions, categories, users } from "@/db/schema";
import { eq, and, sql, gte, lte } from "drizzle-orm";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { SetCategoryBudgetSchema } from "@/lib/schemas";
import { getCurrentBillingCycle, getBillingCycleForMonthYear } from "@/lib/date-cycle";

export type ActionResponse<T> =
  | { success: true; data?: T }
  | { success: false; error: { code: string; message: string; fields?: Record<string, string> } };

function getErrorMessage(err: unknown): string {
  return err instanceof Error ? err.message : "An unexpected error occurred.";
}

export async function setCategoryBudgetAction(
  rawData: z.infer<typeof SetCategoryBudgetSchema>
): Promise<ActionResponse<typeof categoryBudgets.$inferSelect>> {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return {
        success: false,
        error: { code: "UNAUTHORIZED", message: "You must be logged in." },
      };
    }

    const parsed = SetCategoryBudgetSchema.safeParse(rawData);
    if (!parsed.success) {
      const fields: Record<string, string> = {};
      for (const [key, value] of Object.entries(parsed.error.flatten().fieldErrors)) {
        if (value && value.length > 0) fields[key] = value[0];
      }
      return {
        success: false,
        error: { code: "VALIDATION_ERROR", message: "Invalid input fields.", fields },
      };
    }

    const { categoryId, budgetLimit } = parsed.data;
    const userId = session.user.id;

    const [upserted] = await db
      .insert(categoryBudgets)
      .values({
        userId,
        categoryId,
        budgetLimit: budgetLimit.toString(),
      })
      .onConflictDoUpdate({
        target: [categoryBudgets.userId, categoryBudgets.categoryId],
        set: { budgetLimit: budgetLimit.toString() },
      })
      .returning();

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/settings/categories");

    return { success: true, data: upserted };
  } catch (err) {
    return {
      success: false,
      error: { code: "INTERNAL_ERROR", message: getErrorMessage(err) },
    };
  }
}

export async function getCategoryBudgetsAction(month?: number, year?: number) {
  try {
    const session = await auth();
    if (!session?.user?.id) return { success: false, data: [] };

    const userId = session.user.id;
    const [userRow] = await db
      .select({ budgetResetDay: users.budgetResetDay })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);
    const resetDay = userRow?.budgetResetDay ?? session.user.budgetResetDay ?? 1;

    // Use user's billing cycle range
    const cycle = (month && year) 
      ? getBillingCycleForMonthYear(month, year, resetDay)
      : getCurrentBillingCycle(resetDay);
    const start = cycle.startDate;
    const end = cycle.endDate;

    const budgets = await db
      .select({
        id: categoryBudgets.id,
        categoryId: categoryBudgets.categoryId,
        categoryName: categories.name,
        categoryIcon: categories.icon,
        budgetLimit: categoryBudgets.budgetLimit,
        spent: sql<number>`COALESCE(SUM(${transactions.amount}), 0)`.mapWith(Number),
      })
      .from(categoryBudgets)
      .innerJoin(categories, eq(categoryBudgets.categoryId, categories.id))
      .leftJoin(
        transactions,
        and(
          eq(transactions.categoryId, categoryBudgets.categoryId),
          eq(transactions.type, "EXPENSE"),
          eq(transactions.isPlannedPurchase, false),
          gte(transactions.date, start),
          lte(transactions.date, end)
        )
      )
      .where(eq(categoryBudgets.userId, userId))
      .groupBy(categoryBudgets.id, categoryBudgets.categoryId, categories.name, categories.icon, categoryBudgets.budgetLimit);

    return { success: true, data: budgets };
  } catch (err) {
    console.error(err);
    return { success: false, data: [] };
  }
}
