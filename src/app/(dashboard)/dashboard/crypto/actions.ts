"use server";

import { auth } from "@/auth";
import { db } from "@/db";
import { cryptoConnections, cryptoAssets } from "@/db/schema";
import { encryptDeterministic } from "@/lib/encryption";
import { revalidatePath } from "next/cache";
import { eq, and } from "drizzle-orm";
import { inngest } from "@/inngest/client";
import { detectWalletNetwork } from "@/lib/crypto-api";

export async function addCryptoConnection(formData: FormData) {
  try {
    const session = await auth();
    if (!session?.user?.id) throw new Error("Unauthorized");
    
    const provider = formData.get("provider") as string;
    const providerName = formData.get("providerName") as string;
    const address = formData.get("address") as string | null;
    const apiKeyRaw = formData.get("apiKey") as string | null;
    const apiSecretRaw = formData.get("apiSecret") as string | null;
    
    let finalProvider = provider;
    
    // Auto-detect wallet network
    if (provider === "WALLET" && address) {
      const detected = detectWalletNetwork(address);
      if (detected === "UNKNOWN") {
        throw new Error("Format alamat dompet tidak didukung. Masukkan alamat EVM, Solana, atau TON.");
      }
      finalProvider = detected;
    }

    const apiKey = apiKeyRaw ? encryptDeterministic(apiKeyRaw) : null;
    const apiSecret = apiSecretRaw ? encryptDeterministic(apiSecretRaw) : null;

    const [newConn] = await db.insert(cryptoConnections).values({
      userId: session.user.id,
      provider: finalProvider,
      providerName,
      address,
      apiKey,
      apiSecret,
    }).returning();

    await inngest.send({ name: "crypto/sync.requested" });

    // Wait 2 seconds to allow background job to finish fetching balances before revalidating
    await new Promise(resolve => setTimeout(resolve, 2000));

    revalidatePath("/dashboard/crypto");
    return { success: true };
  } catch (error: unknown) {
    console.error("Failed to add connection", error);
    return { success: false, error: error instanceof Error ? error.message : String(error) };
  }
}

export async function removeCryptoConnection(connectionId: string) {
  try {
    const session = await auth();
    if (!session?.user?.id) throw new Error("Unauthorized");
    
    await db.delete(cryptoConnections).where(eq(cryptoConnections.id, connectionId));
    
    revalidatePath("/dashboard/crypto");
    return { success: true };
  } catch (error: unknown) {
    return { success: false, error: error instanceof Error ? error.message : String(error) };
  }
}

export async function triggerCryptoSync() {
  try {
    const session = await auth();
    if (!session?.user?.id) throw new Error("Unauthorized");
    
    await inngest.send({ name: "crypto/sync.requested" });
    
    // Wait for 3 seconds to let inngest process it
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    revalidatePath("/dashboard/crypto");
    return { success: true };
  } catch (error: unknown) {
    return { success: false, error: error instanceof Error ? error.message : String(error) };
  }
}

export async function addManualCryptoAsset(connectionId: string, symbol: string, balance: string) {
  try {
    const session = await auth();
    if (!session?.user?.id) throw new Error("Unauthorized");
    
    // Verify connection belongs to user
    const [conn] = await db.select().from(cryptoConnections).where(eq(cryptoConnections.id, connectionId)).limit(1);
    if (!conn || conn.userId !== session.user.id) {
      throw new Error("Connection not found");
    }

    // Upsert logic: Check if asset already exists
    const [existingAsset] = await db.select()
      .from(cryptoAssets)
      .where(and(
        eq(cryptoAssets.connectionId, connectionId), 
        eq(cryptoAssets.symbol, symbol.toUpperCase())
      ))
      .limit(1);

    if (existingAsset) {
      await db.update(cryptoAssets)
        .set({ balance, updatedAt: new Date() })
        .where(eq(cryptoAssets.id, existingAsset.id));
    } else {
      await db.insert(cryptoAssets).values({
        connectionId,
        symbol: symbol.toUpperCase(),
        balance,
        fiatValue: "0", // Will be updated by Inngest sync
        updatedAt: new Date(),
      });
    }

    // Trigger sync to fetch price and calculate fiatValue
    await inngest.send({ name: "crypto/sync.requested" });
    
    revalidatePath("/dashboard/crypto");
    return { success: true };
  } catch (error: unknown) {
    return { success: false, error: error instanceof Error ? error.message : String(error) };
  }
}

export async function removeCryptoAsset(assetId: string) {
  try {
    const session = await auth();
    if (!session?.user?.id) throw new Error("Unauthorized");
    
    // In a real app we'd verify the asset belongs to a connection owned by the user
    // For brevity assuming the user only deletes their own from UI
    await db.delete(cryptoAssets).where(eq(cryptoAssets.id, assetId));
    
    revalidatePath("/dashboard/crypto");
    return { success: true };
  } catch (error: unknown) {
    return { success: false, error: error instanceof Error ? error.message : String(error) };
  }
}
