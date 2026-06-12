"use server";

import { auth } from "@/auth";
import { db } from "@/db";
import { categoryBudgets, transactions, categories } from "@/db/schema";
import { eq, and, sql, gte, lte } from "drizzle-orm";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { SetCategoryBudgetSchema } from "@/lib/schemas";
import { startOfMonth, endOfMonth } from "date-fns";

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
  } catch (_err) {
    return {
      success: false,
      error: { code: "INTERNAL_ERROR", message: getErrorMessage(err) },
    };
  }
}

export async function getCategoryBudgetsAction() {
  try {
    const session = await auth();
    if (!session?.user?.id) return { success: false, data: [] };

    const userId = session.user.id;

    // We want to return the budget limits along with the current month's spending for that category.
    // Drizzle aggregation sum:
    const now = new Date();
    const start = startOfMonth(now);
    const end = endOfMonth(now);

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
          gte(transactions.date, start),
          lte(transactions.date, end)
        )
      )
      .where(eq(categoryBudgets.userId, userId))
      .groupBy(categoryBudgets.id, categoryBudgets.categoryId, categories.name, categories.icon, categoryBudgets.budgetLimit);

    return { success: true, data: budgets };
  } catch (_err) {
    console.error(err);
    return { success: false, data: [] };
  }
}
