"use server";

import { auth } from "@/auth";
import { db } from "@/db";
import { wallets } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { z } from "zod";
import { revalidatePath } from "next/cache";

export type ActionResponse<T> =
  | { success: true; data?: T }
  | { success: false; error: { code: string; message: string; fields?: Record<string, string> } };

function getErrorMessage(err: unknown): string {
  return err instanceof Error ? err.message : "An unexpected error occurred.";
}

export const CreateWalletSchema = z.object({
  name: z.string().min(1, "Name is required").max(50, "Name must be under 50 characters"),
  balance: z.coerce.number().min(0, "Balance cannot be negative").default(0),
  isDefault: z.boolean().default(false),
});

export const UpdateWalletSchema = z.object({
  id: z.string().min(1, "Wallet ID is required"),
  name: z.string().min(1, "Name is required").max(50, "Name must be under 50 characters"),
  isDefault: z.boolean(),
});

export async function createWalletAction(
  rawData: z.infer<typeof CreateWalletSchema>
): Promise<ActionResponse<typeof wallets.$inferSelect>> {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return {
        success: false,
        error: {
          code: "UNAUTHORIZED",
          message: "You must be logged in to create a wallet.",
        },
      };
    }

    const parsed = CreateWalletSchema.safeParse(rawData);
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

    const { name, balance, isDefault } = parsed.data;
    const userId = session.user.id;

    const newWallet = await db.transaction(async (tx) => {
      if (isDefault) {
        // Unset any default wallet for this user
        await tx
          .update(wallets)
          .set({ isDefault: false })
          .where(eq(wallets.userId, userId));
      }

      const [wallet] = await tx
        .insert(wallets)
        .values({
          userId,
          name,
          balance: balance.toFixed(2),
          isDefault,
        })
        .returning();

      return wallet;
    });

    revalidatePath("/dashboard");

    return { success: true, data: newWallet };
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

export async function getWalletsAction(): Promise<ActionResponse<(typeof wallets.$inferSelect)[]>> {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return {
        success: false,
        error: {
          code: "UNAUTHORIZED",
          message: "You must be logged in to fetch wallets.",
        },
      };
    }

    const userWallets = await db
      .select()
      .from(wallets)
      .where(eq(wallets.userId, session.user.id))
      .orderBy(wallets.createdAt);

    return { success: true, data: userWallets };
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

export async function updateWalletAction(
  rawData: z.infer<typeof UpdateWalletSchema>
): Promise<ActionResponse<typeof wallets.$inferSelect>> {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return {
        success: false,
        error: {
          code: "UNAUTHORIZED",
          message: "You must be logged in to update a wallet.",
        },
      };
    }

    const parsed = UpdateWalletSchema.safeParse(rawData);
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

    const { id, name, isDefault } = parsed.data;
    const userId = session.user.id;

    // Verify wallet ownership
    const [existingWallet] = await db
      .select()
      .from(wallets)
      .where(and(eq(wallets.id, id), eq(wallets.userId, userId)))
      .limit(1);

    if (!existingWallet) {
      return {
        success: false,
        error: {
          code: "NOT_FOUND",
          message: "Wallet not found or access denied.",
        },
      };
    }

    const updatedWallet = await db.transaction(async (tx) => {
      if (isDefault && !existingWallet.isDefault) {
        // Unset any default wallet for this user
        await tx
          .update(wallets)
          .set({ isDefault: false })
          .where(eq(wallets.userId, userId));
      }

      const [wallet] = await tx
        .update(wallets)
        .set({
          name,
          isDefault,
        })
        .where(eq(wallets.id, id))
        .returning();

      return wallet;
    });

    revalidatePath("/dashboard");

    return { success: true, data: updatedWallet };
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

export async function deleteWalletAction(
  walletId: string
): Promise<ActionResponse<void>> {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return {
        success: false,
        error: {
          code: "UNAUTHORIZED",
          message: "You must be logged in to delete a wallet.",
        },
      };
    }

    const userId = session.user.id;

    // Verify wallet ownership
    const [existingWallet] = await db
      .select()
      .from(wallets)
      .where(and(eq(wallets.id, walletId), eq(wallets.userId, userId)))
      .limit(1);

    if (!existingWallet) {
      return {
        success: false,
        error: {
          code: "NOT_FOUND",
          message: "Wallet not found or access denied.",
        },
      };
    }

    await db
      .delete(wallets)
      .where(eq(wallets.id, walletId));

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
