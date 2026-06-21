"use server";

import { auth } from "@/auth";
import { db } from "@/db";
import { savingsGoals } from "@/db/schema";
import { encryptDeterministic, decryptDeterministic } from "@/lib/encryption";
import { eq, desc, asc, and } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";

export type ActionResponse<T> =
  | { success: true; data?: T }
  | { success: false; error: { code: string; message: string; fields?: Record<string, string> } };

function getErrorMessage(err: unknown): string {
  return err instanceof Error ? err.message : "An unexpected error occurred.";
}

const CreateSavingsGoalSchema = z.object({
  name: z.string().min(1, "Name is required"),
  targetAmount: z.number().positive("Target must be positive"),
  currentAmount: z.number().min(0).default(0),
  color: z.string().optional(),
});

export async function getSavingsGoalsAction(): Promise<ActionResponse<typeof savingsGoals.$inferSelect[]>> {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return { success: false, error: { code: "UNAUTHORIZED", message: "Not logged in" } };
    }

    const goals = await db
      .select()
      .from(savingsGoals)
      .where(eq(savingsGoals.userId, session.user.id))
      .orderBy(asc(savingsGoals.priority), desc(savingsGoals.createdAt));

    const decryptedGoals = goals.map(g => ({ ...g, name: decryptDeterministic(g.name) }));

    return { success: true, data: decryptedGoals };
  } catch (err) {
    return { success: false, error: { code: "DB_ERROR", message: getErrorMessage(err) } };
  }
}

export async function createSavingsGoalAction(
  rawData: z.infer<typeof CreateSavingsGoalSchema>
): Promise<ActionResponse<typeof savingsGoals.$inferSelect>> {
  try {
    const session = await auth();
    if (!session?.user?.id) return { success: false, error: { code: "UNAUTHORIZED", message: "Not logged in" } };

    const parsed = CreateSavingsGoalSchema.safeParse(rawData);
    if (!parsed.success) {
      return { success: false, error: { code: "VALIDATION_ERROR", message: "Invalid input" } };
    }

    // Get max priority
    const existing = await db
      .select({ priority: savingsGoals.priority })
      .from(savingsGoals)
      .where(eq(savingsGoals.userId, session.user.id))
      .orderBy(desc(savingsGoals.priority))
      .limit(1);

    const nextPriority = existing.length > 0 ? existing[0].priority + 1 : 0;

    const [goal] = await db
      .insert(savingsGoals)
      .values({
        userId: session.user.id,
        name: encryptDeterministic(parsed.data.name),
        targetAmount: parsed.data.targetAmount.toString(),
        currentAmount: parsed.data.currentAmount.toString(),
        color: parsed.data.color || "blue",
        priority: nextPriority,
      })
      .returning();

    revalidatePath("/dashboard");
    return { success: true, data: { ...goal, name: parsed.data.name } };
  } catch (err) {
    return { success: false, error: { code: "DB_ERROR", message: getErrorMessage(err) } };
  }
}

export async function updateSavingsGoalPriorityAction(
  items: { id: string; priority: number }[]
): Promise<ActionResponse<void>> {
  try {
    const session = await auth();
    if (!session?.user?.id) return { success: false, error: { code: "UNAUTHORIZED", message: "Not logged in" } };

    await db.transaction(async (tx) => {
      for (const item of items) {
        await tx
          .update(savingsGoals)
          .set({ priority: item.priority })
          .where(and(eq(savingsGoals.id, item.id), eq(savingsGoals.userId, session.user.id)));
      }
    });

    revalidatePath("/dashboard");
    return { success: true };
  } catch (err) {
    return { success: false, error: { code: "DB_ERROR", message: getErrorMessage(err) } };
  }
}

export async function deleteSavingsGoalAction(id: string): Promise<ActionResponse<void>> {
  try {
    const session = await auth();
    if (!session?.user?.id) return { success: false, error: { code: "UNAUTHORIZED", message: "Not logged in" } };

    await db
      .delete(savingsGoals)
      .where(and(eq(savingsGoals.id, id), eq(savingsGoals.userId, session.user.id)));

    revalidatePath("/dashboard");
    return { success: true };
  } catch (err) {
    return { success: false, error: { code: "DB_ERROR", message: getErrorMessage(err) } };
  }
}
