"use server";

import { auth } from "@/auth";
import { db } from "@/db";
import { categories } from "@/db/schema";
import { eq, and, or, isNull } from "drizzle-orm";
import { z } from "zod";
import { revalidatePath } from "next/cache";

export type ActionResponse<T> =
  | { success: true; data?: T }
  | { success: false; error: { code: string; message: string; fields?: Record<string, string> } };

function getErrorMessage(err: unknown): string {
  return err instanceof Error ? err.message : "An unexpected error occurred.";
}

export const CreateCategorySchema = z.object({
  name: z.string().min(1, "Name is required").max(50, "Name must be under 50 characters"),
  type: z.enum(["INCOME", "EXPENSE"]),
  icon: z.string().optional().nullable(),
});

export const UpdateCategorySchema = z.object({
  id: z.string().min(1, "Category ID is required"),
  name: z.string().min(1, "Name is required").max(50, "Name must be under 50 characters"),
  type: z.enum(["INCOME", "EXPENSE"]),
  icon: z.string().optional().nullable(),
});

export async function createCategoryAction(
  rawData: z.infer<typeof CreateCategorySchema>
): Promise<ActionResponse<typeof categories.$inferSelect>> {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return {
        success: false,
        error: {
          code: "UNAUTHORIZED",
          message: "You must be logged in to create a category.",
        },
      };
    }

    const parsed = CreateCategorySchema.safeParse(rawData);
    if (!parsed.success) {
      const fields: Record<string, string> = {};
      for (const [key, value] of Object.entries(parsed.error.flatten().fieldErrors)) {
        if (value && value.length > 0) {
          fields[key] = value[0];
        }
      }
      return {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid input fields.",
          fields,
        },
      };
    }

    const { name, type, icon } = parsed.data;
    const userId = session.user.id;

    const [newCategory] = await db
      .insert(categories)
      .values({
        userId,
        name,
        type,
        icon: icon || null,
      })
      .returning();

    revalidatePath("/dashboard");

    return { success: true, data: newCategory };
  } catch (err) {
    return {
      success: false,
      error: {
        code: "INTERNAL_ERROR",
        message: getErrorMessage(err),
      },
    };
  }
}

export async function getCategoriesAction(): Promise<ActionResponse<(typeof categories.$inferSelect)[]>> {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return {
        success: false,
        error: {
          code: "UNAUTHORIZED",
          message: "You must be logged in to fetch categories.",
        },
      };
    }

    const userId = session.user.id;

    // Fetch user's custom categories plus global/default ones (where userId is null)
    const userCategories = await db
      .select()
      .from(categories)
      .where(or(eq(categories.userId, userId), isNull(categories.userId)))
      .orderBy(categories.name);

    return { success: true, data: userCategories };
  } catch (err) {
    return {
      success: false,
      error: {
        code: "INTERNAL_ERROR",
        message: getErrorMessage(err),
      },
    };
  }
}

export async function updateCategoryAction(
  rawData: z.infer<typeof UpdateCategorySchema>
): Promise<ActionResponse<typeof categories.$inferSelect>> {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return {
        success: false,
        error: {
          code: "UNAUTHORIZED",
          message: "You must be logged in to update a category.",
        },
      };
    }

    const parsed = UpdateCategorySchema.safeParse(rawData);
    if (!parsed.success) {
      const fields: Record<string, string> = {};
      for (const [key, value] of Object.entries(parsed.error.flatten().fieldErrors)) {
        if (value && value.length > 0) {
          fields[key] = value[0];
        }
      }
      return {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid input fields.",
          fields,
        },
      };
    }

    const { id, name, type, icon } = parsed.data;
    const userId = session.user.id;

    // Verify category ownership (cannot update global categories)
    const [existingCategory] = await db
      .select()
      .from(categories)
      .where(and(eq(categories.id, id), eq(categories.userId, userId)))
      .limit(1);

    if (!existingCategory) {
      return {
        success: false,
        error: {
          code: "NOT_FOUND",
          message: "Category not found or access denied.",
        },
      };
    }

    const [updatedCategory] = await db
      .update(categories)
      .set({
        name,
        type,
        icon: icon || null,
      })
      .where(eq(categories.id, id))
      .returning();

    revalidatePath("/dashboard");

    return { success: true, data: updatedCategory };
  } catch (err) {
    return {
      success: false,
      error: {
        code: "INTERNAL_ERROR",
        message: getErrorMessage(err),
      },
    };
  }
}

export async function deleteCategoryAction(
  categoryId: string
): Promise<ActionResponse<void>> {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return {
        success: false,
        error: {
          code: "UNAUTHORIZED",
          message: "You must be logged in to delete a category.",
        },
      };
    }

    const userId = session.user.id;

    // Verify category ownership (cannot delete global categories)
    const [existingCategory] = await db
      .select()
      .from(categories)
      .where(and(eq(categories.id, categoryId), eq(categories.userId, userId)))
      .limit(1);

    if (!existingCategory) {
      return {
        success: false,
        error: {
          code: "NOT_FOUND",
          message: "Category not found or access denied.",
        },
      };
    }

    await db
      .delete(categories)
      .where(eq(categories.id, categoryId));

    revalidatePath("/dashboard");

    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: {
        code: "INTERNAL_ERROR",
        message: getErrorMessage(err),
      },
    };
  }
}
