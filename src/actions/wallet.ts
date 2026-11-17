"use server";

import { auth } from "@/auth";
import { db } from "@/db";
import { wallets, transactions, categories, walletShares, walletInvites } from "@/db/schema";
import { eq, and, or, isNull } from "drizzle-orm";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { CreateWalletSchema, UpdateWalletSchema, AdjustBalanceSchema } from "@/lib/schemas";
import { encryptDeterministic } from "@/lib/encryption";

export type ActionResponse<T> =
  | { success: true; data?: T }
  | { success: false; error: { code: string; message: string; fields?: Record<string, string> } };

function getErrorMessage(err: unknown): string {
  return err instanceof Error ? err.message : "An unexpected error occurred.";
}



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

    const { name, currency, balance, isDefault, isLiquid } = parsed.data;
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
          currency,
          balance: balance.toFixed(2),
          isDefault,
          isLiquid,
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

    const myWallets = await db
      .select()
      .from(wallets)
      .where(eq(wallets.userId, session.user.id))
      .orderBy(wallets.createdAt);

    const shared = await db
      .select({ wallet: wallets })
      .from(walletShares)
      .innerJoin(wallets, eq(walletShares.walletId, wallets.id))
      .where(eq(walletShares.sharedWithUserId, session.user.id));

    const sharedWallets = shared.map((s) => s.wallet);
    
    // Sort combined wallets by createdAt
    const allWallets = [...myWallets, ...sharedWallets].sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );

    return { success: true, data: allWallets };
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

    const { id, name, isDefault, isLiquid } = parsed.data;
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
          isLiquid,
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



export async function adjustWalletBalanceAction(
  rawData: z.infer<typeof AdjustBalanceSchema>
): Promise<ActionResponse<{ transaction: typeof transactions.$inferSelect | null; wallet: typeof wallets.$inferSelect }>> {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return {
        success: false,
        error: {
          code: "UNAUTHORIZED",
          message: "You must be logged in to adjust balance.",
        },
      };
    }

    const parsed = AdjustBalanceSchema.safeParse(rawData);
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

    const { walletId, actualBalance } = parsed.data;
    const userId = session.user.id;

    const result = await db.transaction(async (tx) => {
      // 1. Fetch wallet and verify ownership
      const [wallet] = await tx
        .select()
        .from(wallets)
        .where(and(eq(wallets.id, walletId), eq(wallets.userId, userId)))
        .limit(1);

      if (!wallet) {
        throw new Error("Wallet not found or access denied.");
      }

      const recordedBalance = Number(wallet.balance);
      const difference = actualBalance - recordedBalance;

      // 2. If difference is zero, do nothing and return early
      if (difference === 0) {
        return { transaction: null, wallet };
      }

      const type = difference > 0 ? "INCOME" : "EXPENSE";
      const amount = Math.abs(difference);

      // 3. Resolve or create "Penyesuaian" category
      let category = await tx
        .select()
        .from(categories)
        .where(
          and(
            eq(categories.name, "Penyesuaian"),
            or(eq(categories.userId, userId), isNull(categories.userId))
          )
        )
        .limit(1)
        .then((res) => res[0]);

      if (!category) {
        [category] = await tx
          .insert(categories)
          .values({
            userId,
            name: "Penyesuaian",
            type: "EXPENSE",
            icon: "Sliders",
          })
          .returning();
      }

      // 4. Record adjustment transaction
      const [transaction] = await tx
        .insert(transactions)
        .values({
          walletId,
          categoryId: category.id,
          amount: amount.toFixed(2),
          type,
          description: encryptDeterministic("Penyesuaian Saldo"),
          date: new Date(),
        })
        .returning();

      // 5. Update wallet balance directly
      const [updatedWallet] = await tx
        .update(wallets)
        .set({ balance: actualBalance.toFixed(2) })
        .where(eq(wallets.id, walletId))
        .returning();

      return { transaction, wallet: updatedWallet };
    });

    revalidatePath("/dashboard");

    return { success: true, data: result };
  } catch (err) {
    return {
      success: false,
      error: {
        code: "DATABASE_ERROR",
        message: getErrorMessage(err),
      },
    };
  }
}

export async function generateWalletInviteAction(walletId: string, role: "VIEWER" | "EDITOR" = "VIEWER"): Promise<ActionResponse<string>> {
  try {
    const session = await auth();
    if (!session?.user?.id) return { success: false, error: { code: "UNAUTHORIZED", message: "Not logged in" } };

    // Verify ownership
    const [wallet] = await db.select().from(wallets).where(and(eq(wallets.id, walletId), eq(wallets.userId, session.user.id))).limit(1);
    if (!wallet) return { success: false, error: { code: "NOT_FOUND", message: "Wallet not found or access denied" } };

    const token = crypto.randomUUID();
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7); // 7 days valid

    await db.insert(walletInvites).values({
      walletId,
      token,
      role,
      expiresAt,
    });

    return { success: true, data: token };
  } catch (err) {
    return { success: false, error: { code: "DB_ERROR", message: getErrorMessage(err) } };
  }
}

export async function acceptWalletInviteAction(token: string): Promise<ActionResponse<void>> {
  try {
    const session = await auth();
    if (!session?.user?.id) return { success: false, error: { code: "UNAUTHORIZED", message: "Not logged in" } };

    return await db.transaction(async (tx) => {
      const [invite] = await tx.select().from(walletInvites).where(eq(walletInvites.token, token)).limit(1);
      if (!invite) throw new Error("Invalid or expired invite token.");
      if (new Date() > invite.expiresAt) throw new Error("Invite token has expired.");

      // Check if user is the owner
      const [wallet] = await tx.select().from(wallets).where(eq(wallets.id, invite.walletId)).limit(1);
      if (wallet && wallet.userId === session.user.id) throw new Error("You already own this wallet.");

      // Check if already shared
      const [existing] = await tx.select().from(walletShares).where(and(eq(walletShares.walletId, invite.walletId), eq(walletShares.sharedWithUserId, session.user.id))).limit(1);
      if (existing) throw new Error("You already have access to this wallet.");

      await tx.insert(walletShares).values({
        walletId: invite.walletId,
        sharedWithUserId: session.user.id,
        role: invite.role,
      });

      return { success: true };
    });
  } catch (err) {
    return { success: false, error: { code: "INVITE_ERROR", message: getErrorMessage(err) } };
  }
}
