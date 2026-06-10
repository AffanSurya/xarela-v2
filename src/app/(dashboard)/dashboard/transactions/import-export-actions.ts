"use server";

import { auth } from "@/auth";
import { db } from "@/db";
import {
  transactions as transactionsTable,
  wallets as walletsTable,
  categories as categoriesTable,
} from "@/db/schema";
import { eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import * as XLSX from "xlsx";
import { z } from "zod";

const excelRowSchema = z.object({
  Date: z.union([z.string(), z.date(), z.number()]),
  Type: z.enum(["INCOME", "EXPENSE"]),
  "Wallet Name": z.string().min(1),
  "Category Name": z.string().min(1),
  Amount: z.number().positive(),
  Description: z.string().optional().default(""),
});

export async function importTransactionsExcel(formData: FormData) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return {
        success: false,
        error: { code: "UNAUTHORIZED", message: "Unauthorized access" },
      };
    }

    const file = formData.get("file") as File;
    if (!file) {
      return {
        success: false,
        error: { code: "BAD_REQUEST", message: "No file provided" },
      };
    }

    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(new Uint8Array(buffer), {
      type: "array",
      cellDates: true,
    });
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];

    // Convert sheet to JSON
    const rawData = XLSX.utils.sheet_to_json(sheet);
    if (!rawData || rawData.length === 0) {
      return {
        success: false,
        error: { code: "BAD_REQUEST", message: "Excel file is empty" },
      };
    }

    const parsedData: z.infer<typeof excelRowSchema>[] = [];
    for (let i = 0; i < rawData.length; i++) {
      const parsed = excelRowSchema.safeParse(rawData[i]);
      if (!parsed.success) {
        return {
          success: false,
          error: {
            code: "VALIDATION_ERROR",
            message: `Invalid format at row ${i + 2}. Check column names and values. Error: ${parsed.error.issues[0].message}`,
          },
        };
      }
      parsedData.push(parsed.data);
    }

    const userId = session.user.id;

    // Fetch existing wallets and categories
    const existingWallets = await db
      .select()
      .from(walletsTable)
      .where(eq(walletsTable.userId, userId));

    const existingCategories = await db
      .select()
      .from(categoriesTable)
      .where(eq(categoriesTable.userId, userId));

    const walletMap = new Map(existingWallets.map((w) => [w.name.toLowerCase(), w]));
    const categoryMap = new Map(
      existingCategories.map((c) => [c.name.toLowerCase(), c])
    );

    // We will collect new transactions to insert
    const transactionsToInsert: (typeof transactionsTable.$inferInsert)[] = [];

    // Using a single transaction to ensure atomicity
    await db.transaction(async (tx) => {
      for (const row of parsedData) {
        const walletKey = row["Wallet Name"].trim().toLowerCase();
        const categoryKey = row["Category Name"].trim().toLowerCase();

        // 1. Resolve Wallet (Auto-create if not exists)
        let walletId = walletMap.get(walletKey)?.id;
        if (!walletId) {
          const [newWallet] = await tx
            .insert(walletsTable)
            .values({
              userId,
              name: row["Wallet Name"].trim(),
              balance: "0",
            })
            .returning({ id: walletsTable.id });
          walletId = newWallet.id;
          walletMap.set(walletKey, { id: walletId, name: row["Wallet Name"].trim(), userId, balance: "0", isDefault: false, createdAt: new Date() });
        }

        // 2. Resolve Category (Auto-create if not exists)
        let categoryId = categoryMap.get(categoryKey)?.id;
        if (!categoryId) {
          const [newCategory] = await tx
            .insert(categoriesTable)
            .values({
              userId,
              name: row["Category Name"].trim(),
              type: row.Type,
              // default icon for auto-created category
              icon: row.Type === "INCOME" ? "💰" : "🛒",
            })
            .returning({ id: categoriesTable.id });
          categoryId = newCategory.id;
          categoryMap.set(categoryKey, { id: categoryId, name: row["Category Name"].trim(), userId, type: row.Type, icon: null });
        }

        // 3. Parse Date (Excel dates can be parsed as Date objects thanks to cellDates: true)
        let transactionDate = new Date();
        if (row.Date instanceof Date) {
          transactionDate = row.Date;
        } else if (typeof row.Date === "string" || typeof row.Date === "number") {
          transactionDate = new Date(row.Date);
        }

        transactionsToInsert.push({
          walletId: walletId!,
          categoryId: categoryId!,
          amount: row.Amount.toString(),
          type: row.Type,
          description: row.Description || null,
          date: transactionDate,
        });
      }

      if (transactionsToInsert.length > 0) {
        await tx.insert(transactionsTable).values(transactionsToInsert);

        // Update Wallet Balances manually since Drizzle doesn't do it automatically here
        // The previous implementation of single transactions also updates the wallet balance
        // We will aggregate balance changes per wallet
        const balanceChanges = new Map<string, number>();
        for (const t of transactionsToInsert) {
          const change = t.type === "INCOME" ? Number(t.amount) : -Number(t.amount);
          balanceChanges.set(t.walletId, (balanceChanges.get(t.walletId) || 0) + change);
        }

        for (const [wId, change] of balanceChanges.entries()) {
          const existingWallet = Array.from(walletMap.values()).find((w) => w.id === wId);
          if (existingWallet) {
            const newBalance = (Number(existingWallet.balance) + change).toString();
            await tx
              .update(walletsTable)
              .set({ balance: newBalance })
              .where(eq(walletsTable.id, wId));
          }
        }
      }
    });

    revalidatePath("/dashboard/transactions");
    revalidatePath("/dashboard/wallets");
    revalidatePath("/dashboard");

    return { success: true, data: { count: transactionsToInsert.length } };
  } catch (error: any) {
    console.error("Failed to import excel", error);
    return {
      success: false,
      error: { code: "INTERNAL_ERROR", message: error.message || "Failed to process excel file" },
    };
  }
}

export async function exportTransactionsToExcel() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return {
        success: false,
        error: { code: "UNAUTHORIZED", message: "Unauthorized access" },
      };
    }

    const userId = session.user.id;

    // Fetch user wallets
    const userWallets = await db
      .select()
      .from(walletsTable)
      .where(eq(walletsTable.userId, userId));
    const walletIds = userWallets.map((w) => w.id);

    if (walletIds.length === 0) {
      return { success: true, data: [] };
    }

    // Fetch all transactions with wallet and category names
    const allTransactions = await db
      .select({
        id: transactionsTable.id,
        amount: transactionsTable.amount,
        type: transactionsTable.type,
        description: transactionsTable.description,
        date: transactionsTable.date,
        walletName: walletsTable.name,
        categoryName: categoriesTable.name,
      })
      .from(transactionsTable)
      .leftJoin(walletsTable, eq(transactionsTable.walletId, walletsTable.id))
      .leftJoin(categoriesTable, eq(transactionsTable.categoryId, categoriesTable.id))
      .where(inArray(transactionsTable.walletId, walletIds));

    // Format data for Excel
    const excelData = allTransactions.map((tx) => ({
      Date: new Intl.DateTimeFormat("en-CA").format(tx.date), // YYYY-MM-DD
      Type: tx.type,
      "Wallet Name": tx.walletName,
      "Category Name": tx.categoryName || "Uncategorized",
      Amount: Number(tx.amount),
      Description: tx.description || "",
    }));

    return { success: true, data: excelData };
  } catch (error: any) {
    console.error("Failed to export excel", error);
    return {
      success: false,
      error: { code: "INTERNAL_ERROR", message: "Failed to export transactions" },
    };
  }
}
