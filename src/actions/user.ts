"use server";

import { auth } from "@/auth";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";

export type ActionResponse<T> =
  | { success: true; data?: T }
  | { success: false; error: { code: string; message: string; fields?: Record<string, string> } };

const UpdateUserSchema = z.object({
  name: z.string().min(1, "Name cannot be empty").optional(),
  currency: z.string().length(3, "Invalid currency code").optional(),
  language: z.string().length(2, "Invalid language code").optional(),
  monthlyBudgetLimit: z.string().min(1).optional(),
  riskProfile: z.enum(["CONSERVATIVE", "MODERATE", "AGGRESSIVE"]).optional(),
  budgetResetDay: z.number().int().min(1).max(31).optional(),
});

export async function updateUserPreferencesAction(
  rawData: z.infer<typeof UpdateUserSchema>
): Promise<ActionResponse<null>> {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return {
        success: false,
        error: { code: "UNAUTHORIZED", message: "You must be logged in to update preferences." },
      };
    }

    const parsed = UpdateUserSchema.safeParse(rawData);
    if (!parsed.success) {
      const fields: Record<string, string> = {};
      for (const [key, value] of Object.entries(parsed.error.flatten().fieldErrors)) {
        if (value && value.length > 0) {
          fields[key] = value[0];
        }
      }
      return {
        success: false,
        error: { code: "VALIDATION_ERROR", message: "Invalid input fields.", fields },
      };
    }

    const updates = parsed.data;
    if (Object.keys(updates).length === 0) {
      return { success: true };
    }

    await db
      .update(users)
      .set(updates)
      .where(eq(users.id, session.user.id));

    if (updates.language) {
      const cookieStore = await cookies();
      cookieStore.set("NEXT_LOCALE", updates.language, { maxAge: 31536000, path: "/" });
    }

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/settings");
    revalidatePath("/dashboard/settings/profile");

    return { success: true };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "An unexpected error occurred.";
    return {
      success: false,
      error: { code: "INTERNAL_ERROR", message },
    };
  }
}

export async function completeOnboardingAction(): Promise<ActionResponse<null>> {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return {
        success: false,
        error: { code: "UNAUTHORIZED", message: "You must be logged in." },
      };
    }

    await db
      .update(users)
      .set({ hasCompletedOnboarding: true })
      .where(eq(users.id, session.user.id));

    // Force Next.js router to update its cache, allowing the guard to read the new status on next navigation
    revalidatePath("/dashboard");
    revalidatePath("/onboarding");
    
    return { success: true };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "An unexpected error occurred.";
    return {
      success: false,
      error: { code: "INTERNAL_ERROR", message },
    };
  }
}
