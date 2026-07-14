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

import { z } from "zod";
import { stockTransactions } from "@/db/schema";

const StockTransactionSchema = z.object({
  assetId: z.string(),
  type: z.enum(["BUY", "SELL"]),
  shares: z.coerce.number().positive("Jumlah lembar harus lebih dari 0"),
  pricePerShare: z.coerce.number().positive("Harga per lembar harus lebih dari 0"),
  feeAmount: z.coerce.number().min(0).default(0),
  date: z.coerce.date(),
  walletId: z.string().optional(),
});

export async function addStockTransactionAction(
  rawData: z.infer<typeof StockTransactionSchema>
) {
  try {
    const session = await auth();
    if (!session?.user?.id) throw new Error("Unauthorized");

    const parsed = StockTransactionSchema.safeParse(rawData);
    if (!parsed.success) {
      throw new Error("Invalid input");
    }

    const { assetId, type, shares, pricePerShare, feeAmount, date, walletId } = parsed.data;
    const grossAmount = shares * pricePerShare;
    
    // For BUY: total cost = shares * price + fee
    // For SELL: total payout = shares * price - fee
    const totalAmount = type === "BUY" ? grossAmount + feeAmount : grossAmount - feeAmount;

    await db.transaction(async (tx) => {
      // 1. Verify asset
      const asset = await tx.query.stockAssets.findFirst({
        where: and(eq(stockAssets.id, assetId), eq(stockAssets.userId, session.user.id)),
      });

      if (!asset) throw new Error("Saham tidak ditemukan");

      const currentShares = Number(asset.shares);
      const currentAvgPrice = Number(asset.averageBuyPrice);

      if (type === "SELL" && currentShares < shares) {
        throw new Error("Jumlah lembar yang dijual melebihi yang dimiliki");
      }

      let newShares = currentShares;
      let newAvgPrice = currentAvgPrice;
      let realizedPnl: number | null = null;

      if (type === "BUY") {
        newShares = currentShares + shares;
        const currentInvested = currentShares * currentAvgPrice;
        const newInvested = (shares * pricePerShare) + feeAmount;
        newAvgPrice = (currentInvested + newInvested) / newShares;
      } else if (type === "SELL") {
        newShares = currentShares - shares;
        realizedPnl = ((pricePerShare - currentAvgPrice) * shares) - feeAmount;
      }

      // 2. Insert transaction
      await tx.insert(stockTransactions).values({
        assetId,
        type,
        shares: shares.toString(),
        pricePerShare: pricePerShare.toString(),
        feeAmount: feeAmount.toString(),
        totalAmount: totalAmount.toString(),
        realizedPnl: realizedPnl !== null ? realizedPnl.toString() : null,
        date,
      });

      // 3. Handle wallet transfers
      if (type === "BUY") {
        if (walletId) {
          const [wallet] = await tx.select().from(wallets).where(and(eq(wallets.id, walletId), eq(wallets.userId, session.user.id))).limit(1);
          if (!wallet) throw new Error("Dompet tidak ditemukan");
          if (Number(wallet.balance) < totalAmount) throw new Error("Saldo tidak mencukupi");

          const existingCats = await tx.select().from(categories).where(and(eq(categories.userId, session.user.id), eq(categories.name, "Investasi"), eq(categories.type, "EXPENSE"))).limit(1);
          let categoryId = existingCats.length > 0 ? existingCats[0].id : null;
          if (!categoryId) {
            const [newCat] = await tx.insert(categories).values({ userId: session.user.id, name: "Investasi", type: "EXPENSE", icon: "📈" }).returning();
            categoryId = newCat.id;
          }

          await tx.update(wallets).set({ balance: sql`${wallets.balance} - ${totalAmount.toFixed(2)}` }).where(eq(wallets.id, walletId));
          await tx.insert(transactions).values({
            walletId,
            categoryId,
            amount: totalAmount.toFixed(2),
            type: "EXPENSE",
            description: `Beli Saham: ${asset.ticker}`,
            date,
          });
        }
      } else if (type === "SELL") {
        newShares = currentShares - shares;
        // WAC remains the same on SELL.
        
        // Calculate Realized PnL: ((Sell Price - WAC) * Shares) - Fee
        realizedPnl = ((pricePerShare - currentAvgPrice) * shares) - feeAmount;

        // Add to wallet
        if (walletId) {
          const [wallet] = await tx.select().from(wallets).where(and(eq(wallets.id, walletId), eq(wallets.userId, session.user.id))).limit(1);
          if (!wallet) throw new Error("Dompet tidak ditemukan");

          const existingCats = await tx.select().from(categories).where(and(eq(categories.userId, session.user.id), eq(categories.name, "Pencairan Investasi"), eq(categories.type, "INCOME"))).limit(1);
          let categoryId = existingCats.length > 0 ? existingCats[0].id : null;
          if (!categoryId) {
            const [newCat] = await tx.insert(categories).values({ userId: session.user.id, name: "Pencairan Investasi", type: "INCOME", icon: "💰" }).returning();
            categoryId = newCat.id;
          }

          await tx.insert(transactions).values({
            walletId,
            categoryId,
            type: "INCOME",
            amount: totalAmount.toString(),
            date,
            description: `Jual ${shares} lbr Saham ${asset.ticker}`,
          });
          await tx.update(wallets).set({ balance: (Number(wallet.balance) + totalAmount).toString() }).where(eq(wallets.id, walletId));
        }
      }

      // 4. Update stock asset
      await tx.update(stockAssets).set({
        shares: newShares.toString(),
        averageBuyPrice: newAvgPrice.toString(),
        updatedAt: new Date(),
      }).where(eq(stockAssets.id, assetId));
    });

    revalidatePath("/dashboard/stocks");
    return { success: true };
  } catch (error) {
    const err = error as Error;
    console.error("Error adding stock transaction:", err);
    return { success: false, error: { code: "TRANSACTION_FAILED", message: err.message || "Gagal menambahkan transaksi" } };
  }
}

const StockSplitSchema = z.object({
  assetId: z.string(),
  type: z.enum(["SPLIT", "REVERSE_SPLIT"]),
  ratioMultiplier: z.coerce.number().positive(),
  date: z.coerce.date(),
});

export async function addStockSplitAction(
  rawData: z.infer<typeof StockSplitSchema>
) {
  try {
    const session = await auth();
    if (!session?.user?.id) throw new Error("Unauthorized");

    const parsed = StockSplitSchema.safeParse(rawData);
    if (!parsed.success) throw new Error("Invalid input");

    const { assetId, type, ratioMultiplier, date } = parsed.data;

    await db.transaction(async (tx) => {
      const asset = await tx.query.stockAssets.findFirst({
        where: and(eq(stockAssets.id, assetId), eq(stockAssets.userId, session.user.id)),
      });

      if (!asset) throw new Error("Saham tidak ditemukan");

      const currentShares = Number(asset.shares);
      const currentAvgPrice = Number(asset.averageBuyPrice);

      let newShares = currentShares;
      let newAvgPrice = currentAvgPrice;

      if (type === "SPLIT") {
        newShares = currentShares * ratioMultiplier;
        newAvgPrice = currentAvgPrice / ratioMultiplier;
      } else if (type === "REVERSE_SPLIT") {
        newShares = currentShares / ratioMultiplier;
        newAvgPrice = currentAvgPrice * ratioMultiplier;
      }

      // Record this as a corporate action transaction
      await tx.insert(stockTransactions).values({
        assetId,
        type,
        shares: currentShares.toString(),
        pricePerShare: currentAvgPrice.toString(),
        feeAmount: "0",
        totalAmount: "0",
        date,
      });

      await tx.update(stockAssets).set({
        shares: newShares.toString(),
        averageBuyPrice: newAvgPrice.toString(),
        updatedAt: new Date(),
      }).where(eq(stockAssets.id, assetId));
    });

    revalidatePath("/dashboard/stocks");
    revalidatePath("/dashboard");
    return { success: true };
  } catch (error) {
    const err = error as Error;
    console.error("Error adding stock split:", err);
    return { success: false, error: { code: "TRANSACTION_FAILED", message: err.message || "Gagal menambahkan corporate action" } };
  }
}
