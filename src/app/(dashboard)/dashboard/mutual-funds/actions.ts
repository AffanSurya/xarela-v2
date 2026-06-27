"use server";

import { auth } from "@/auth";
import { db } from "@/db";
import { mutualFundAssets } from "@/db/schema";
import { eq, and } from "drizzle-orm";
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

    const [mf] = await db
      .insert(mutualFundAssets)
      .values({
        userId: session.user.id,
        fundName: parsed.data.fundName,
        managerName: parsed.data.managerName || null,
        fundType: parsed.data.fundType,
        platform: parsed.data.platform,
        totalUnits: parsed.data.totalUnits.toString(),
        totalInvested: parsed.data.totalInvested.toString(),
        currentNav: parsed.data.currentNav.toString(),
        navDate: new Date(), // Set nav date to now initially
      })
      .returning();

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

export async function updateNavAction(id: string, newNav: number): Promise<ActionResponse<void>> {
  try {
    const session = await auth();
    if (!session?.user?.id) return { success: false, error: { code: "UNAUTHORIZED", message: "Not logged in" } };

    if (newNav <= 0) {
        return { success: false, error: { code: "VALIDATION_ERROR", message: "NAV must be positive" } };
    }

    await db
      .update(mutualFundAssets)
      .set({
        currentNav: newNav.toString(),
        navDate: new Date(),
        updatedAt: new Date(),
      })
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
