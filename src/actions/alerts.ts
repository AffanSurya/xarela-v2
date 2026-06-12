"use server";

import { auth } from "@/auth";
import { db } from "@/db";
import { priceAlerts } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { ActionResponse } from "./wealth";

const createAlertSchema = z.object({
  assetType: z.enum(["CRYPTO", "STOCK"]),
  symbol: z.string().min(1, "Symbol is required").toUpperCase(),
  targetPrice: z.coerce.number().positive("Target price must be positive"),
  condition: z.enum(["ABOVE", "BELOW"]),
});

export async function createPriceAlertAction(
  rawData: z.infer<typeof createAlertSchema>
): Promise<ActionResponse<typeof priceAlerts.$inferSelect>> {
  try {
    const session = await auth();
    if (!session?.user?.id) return { success: false, error: { code: "UNAUTHORIZED", message: "Unauthorized" } };

    const parsed = createAlertSchema.safeParse(rawData);
    if (!parsed.success) return { success: false, error: { code: "VALIDATION_ERROR", message: "Invalid input" } };

    const [record] = await db.insert(priceAlerts).values({
      userId: session.user.id,
      assetType: parsed.data.assetType,
      symbol: parsed.data.symbol,
      targetPrice: parsed.data.targetPrice.toString(),
      condition: parsed.data.condition,
      isActive: true,
    }).returning();

    const path = parsed.data.assetType === "CRYPTO" ? "/dashboard/crypto" : "/dashboard/stocks";
    revalidatePath(path);

    return { success: true, data: record };
  } catch (err: unknown) {
    return { success: false, error: { code: "INTERNAL_ERROR", message: err instanceof Error ? err.message : String(err) } };
  }
}

export async function deletePriceAlertAction(
  id: string,
  assetType: "CRYPTO" | "STOCK"
): Promise<ActionResponse<boolean>> {
  try {
    const session = await auth();
    if (!session?.user?.id) return { success: false, error: { code: "UNAUTHORIZED", message: "Unauthorized" } };

    await db.delete(priceAlerts).where(
      and(eq(priceAlerts.id, id), eq(priceAlerts.userId, session.user.id))
    );

    const path = assetType === "CRYPTO" ? "/dashboard/crypto" : "/dashboard/stocks";
    revalidatePath(path);

    return { success: true, data: true };
  } catch (err: unknown) {
    return { success: false, error: { code: "INTERNAL_ERROR", message: err instanceof Error ? err.message : String(err) } };
  }
}
