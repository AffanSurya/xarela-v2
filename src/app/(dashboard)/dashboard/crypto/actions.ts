"use server";

import { auth } from "@/auth";
import { db } from "@/db";
import { cryptoConnections } from "@/db/schema";
import { encryptDeterministic } from "@/lib/encryption";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { inngest } from "@/inngest/client";

export async function addCryptoConnection(formData: FormData) {
  try {
    const session = await auth();
    if (!session?.user?.id) throw new Error("Unauthorized");
    
    const provider = formData.get("provider") as string;
    const providerName = formData.get("providerName") as string;
    const address = formData.get("address") as string | null;
    const apiKeyRaw = formData.get("apiKey") as string | null;
    const apiSecretRaw = formData.get("apiSecret") as string | null;
    
    const apiKey = apiKeyRaw ? encryptDeterministic(apiKeyRaw) : null;
    const apiSecret = apiSecretRaw ? encryptDeterministic(apiSecretRaw) : null;

    await db.insert(cryptoConnections).values({
      userId: session.user.id,
      provider,
      providerName,
      address,
      apiKey,
      apiSecret,
    });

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
