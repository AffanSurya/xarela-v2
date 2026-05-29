"use server";

import { auth } from "@/auth";
import { db } from "@/db";
import { subscriptions, wallets } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { z } from "zod";
import { revalidatePath } from "next/cache";

export type ActionResponse<T> =
  | { success: true; data?: T }
  | { success: false; error: { code: string; message: string; fields?: Record<string, string> } };

function getErrorMessage(err: unknown): string {
  return err instanceof Error ? err.message : "An unexpected error occurred.";
}

export const CreateSubscriptionSchema = z.object({
  walletId: z.string().min(1, "Wallet is required"),
  name: z.string().min(1, "Subscription name is required").max(100, "Name must be under 100 characters"),
  amount: z.coerce.number().positive("Billing amount must be a positive number"),
  nextBillingDate: z.coerce.date(),
});

export interface SubscriptionWithWallet {
  id: string;
  userId: string;
  walletId: string;
  walletName: string;
  name: string;
  amount: string;
  nextBillingDate: Date;
  createdAt: Date;
}

export async function createSubscriptionAction(
  rawData: z.infer<typeof CreateSubscriptionSchema>
): Promise<ActionResponse<typeof subscriptions.$inferSelect>> {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return {
        success: false,
        error: {
          code: "UNAUTHORIZED",
          message: "You must be logged in to create a subscription.",
        },
      };
    }

    const parsed = CreateSubscriptionSchema.safeParse(rawData);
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

    const { walletId, name, amount, nextBillingDate } = parsed.data;
    const userId = session.user.id;

    // Verify wallet ownership
    const [wallet] = await db
      .select()
      .from(wallets)
      .where(and(eq(wallets.id, walletId), eq(wallets.userId, userId)))
      .limit(1);

    if (!wallet) {
      return {
        success: false,
        error: {
          code: "NOT_FOUND",
          message: "Wallet not found or access denied.",
        },
      };
    }

    const [newSubscription] = await db
      .insert(subscriptions)
      .values({
        userId,
        walletId,
        name,
        amount: amount.toFixed(2),
        nextBillingDate,
      })
      .returning();

    revalidatePath("/dashboard");

    return { success: true, data: newSubscription };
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

export async function getSubscriptionsAction(): Promise<ActionResponse<SubscriptionWithWallet[]>> {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return {
        success: false,
        error: {
          code: "UNAUTHORIZED",
          message: "You must be logged in to fetch subscriptions.",
        },
      };
    }

    const userId = session.user.id;

    const userSubs = await db
      .select({
        id: subscriptions.id,
        userId: subscriptions.userId,
        walletId: subscriptions.walletId,
        walletName: wallets.name,
        name: subscriptions.name,
        amount: subscriptions.amount,
        nextBillingDate: subscriptions.nextBillingDate,
        createdAt: subscriptions.createdAt,
      })
      .from(subscriptions)
      .innerJoin(wallets, eq(subscriptions.walletId, wallets.id))
      .where(eq(subscriptions.userId, userId))
      .orderBy(subscriptions.nextBillingDate);

    return { success: true, data: userSubs };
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

export async function deleteSubscriptionAction(
  subscriptionId: string
): Promise<ActionResponse<void>> {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return {
        success: false,
        error: {
          code: "UNAUTHORIZED",
          message: "You must be logged in to delete a subscription.",
        },
      };
    }

    const userId = session.user.id;

    // Verify subscription ownership
    const [existingSub] = await db
      .select()
      .from(subscriptions)
      .where(and(eq(subscriptions.id, subscriptionId), eq(subscriptions.userId, userId)))
      .limit(1);

    if (!existingSub) {
      return {
        success: false,
        error: {
          code: "NOT_FOUND",
          message: "Subscription not found or access denied.",
        },
      };
    }

    await db
      .delete(subscriptions)
      .where(eq(subscriptions.id, subscriptionId));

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
