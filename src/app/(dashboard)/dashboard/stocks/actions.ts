"use server";

import { auth } from "@/auth";
import { db } from "@/db";
import { stockAssets, wallets, transactions, categories } from "@/db/schema";
import { eq, and, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { fetchStockPrice } from "@/lib/stock-api";

export async function addStockAssetAction(formData: FormData) {
  try {
    const session = await auth();
    if (!session?.user?.id) throw new Error("Unauthorized");

    const brokerName = formData.get("brokerName") as string;
    const ticker = (formData.get("ticker") as string).toUpperCase();
    const lots = Number(formData.get("lots"));
    const averageBuyPrice = Number(formData.get("averageBuyPrice"));
    const market = (formData.get("market") as string) || "IDX";
    const deductWalletId = formData.get("deductWalletId") as string | null;

    if (!ticker || isNaN(lots) || isNaN(averageBuyPrice) || lots <= 0 || averageBuyPrice <= 0) {
      throw new Error("Invalid input data");
    }

    const shares = market === "IDX" ? lots * 100 : lots;
    const totalCost = shares * averageBuyPrice;

    const stockData = await fetchStockPrice(ticker);
    const currentPrice = stockData ? stockData.currentPrice : averageBuyPrice;
    const currency = stockData ? stockData.currency : (market === "IDX" ? "IDR" : "USD");

    await db.transaction(async (tx) => {
      // Handle Wallet Deduction if requested
      if (deductWalletId) {
        const [wallet] = await tx
          .select()
          .from(wallets)
          .where(and(eq(wallets.id, deductWalletId), eq(wallets.userId, session.user.id)))
          .limit(1);

        if (!wallet) throw new Error("Dompet tidak ditemukan.");
        if (Number(wallet.balance) < totalCost) {
          throw new Error(`Saldo dompet tidak mencukupi untuk transaksi ini. Saldo: ${wallet.balance}, Dibutuhkan: ${totalCost}`);
        }

        // Get or Create "Investasi" Category
        const existingCats = await tx.select().from(categories).where(
          and(eq(categories.userId, session.user.id), eq(categories.name, "Investasi"), eq(categories.type, "EXPENSE"))
        ).limit(1);
        
        let categoryId = existingCats.length > 0 ? existingCats[0].id : null;
        if (!categoryId) {
          const [newCat] = await tx.insert(categories).values({
            userId: session.user.id,
            name: "Investasi",
            type: "EXPENSE",
            icon: "📈",
          }).returning();
          categoryId = newCat.id;
        }

        // Deduct Balance
        await tx.update(wallets)
          .set({ balance: sql`${wallets.balance} - ${totalCost.toFixed(2)}` })
          .where(eq(wallets.id, deductWalletId));

        // Insert Transaction
        await tx.insert(transactions).values({
          walletId: deductWalletId,
          categoryId,
          amount: totalCost.toFixed(2),
          type: "EXPENSE",
          description: `Pembelian Saham: ${ticker}`,
          date: new Date(),
        });
      }

      await tx.insert(stockAssets).values({
        userId: session.user.id,
        brokerName: brokerName || (market === "IDX" ? "Stockbit" : "Broker"),
        ticker: stockData ? stockData.ticker.replace(".JK", "") : ticker,
        shares: shares.toString(),
        averageBuyPrice: averageBuyPrice.toString(),
        currentPrice: currentPrice.toString(),
        currency,
      });
    });

    revalidatePath("/dashboard/stocks");
    return { success: true };
  } catch (error: unknown) {
    return { success: false, error: error instanceof Error ? error.message : String(error) };
  }
}

export async function removeStockAssetAction(id: string) {
  try {
    const session = await auth();
    if (!session?.user?.id) throw new Error("Unauthorized");

    await db.delete(stockAssets).where(eq(stockAssets.id, id));

    revalidatePath("/dashboard/stocks");
    return { success: true };
  } catch (error: unknown) {
    return { success: false, error: error instanceof Error ? error.message : String(error) };
  }
}

export async function triggerStockSync() {
  try {
    const session = await auth();
    if (!session?.user?.id) throw new Error("Unauthorized");

    // Lakukan sync secara sinkron untuk memastikan langsung terupdate
    const stocks = await db.select().from(stockAssets).where(eq(stockAssets.userId, session.user.id));
    
    // Ambil data harga secara paralel menggunakan Promise.all agar jauh lebih cepat
    await Promise.all(stocks.map(async (stock) => {
      const stockData = await fetchStockPrice(stock.ticker);
      if (stockData && stockData.currentPrice) {
        await db.update(stockAssets)
          .set({ 
            currentPrice: stockData.currentPrice.toString(),
            updatedAt: new Date()
          })
          .where(eq(stockAssets.id, stock.id));
      }
    }));

    revalidatePath("/dashboard/stocks");
    return { success: true };
  } catch (error: unknown) {
    return { success: false, error: error instanceof Error ? error.message : String(error) };
  }
}

export async function updateStockAssetAction(formData: FormData) {
  try {
    const session = await auth();
    if (!session?.user?.id) throw new Error("Unauthorized");

    const id = formData.get("id") as string;
    const lots = Number(formData.get("lots"));
    const averageBuyPrice = Number(formData.get("averageBuyPrice"));

    if (!id || isNaN(lots) || isNaN(averageBuyPrice) || lots <= 0 || averageBuyPrice <= 0) {
      throw new Error("Invalid input data");
    }

    const shares = lots * 100;

    await db
      .update(stockAssets)
      .set({
        shares: shares.toString(),
        averageBuyPrice: averageBuyPrice.toString(),
        updatedAt: new Date(),
      })
      .where(eq(stockAssets.id, id));

    revalidatePath("/dashboard/stocks");
    return { success: true };
  } catch (error: unknown) {
    return { success: false, error: error instanceof Error ? error.message : String(error) };
  }
}
