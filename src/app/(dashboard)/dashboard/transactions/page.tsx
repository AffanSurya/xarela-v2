import React from "react";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { transactions as transactionsTable, wallets as walletsTable, categories as categoriesTable } from "@/db/schema";
import { eq, desc, inArray } from "drizzle-orm";
import { BentoCard } from "@/components/shared/BentoCard";
import { History, ArrowUpRight, ArrowDownRight, Search } from "lucide-react";
import * as LucideIcons from "lucide-react";
import { Button } from "@/components/ui/button";
import { CreateTransactionModal } from "@/components/dashboard/CreateTransactionModal";
import { TransactionRowActions } from "@/components/dashboard/TransactionRowActions";
import { formatCurrency } from "@/lib/format";
import { ImportExportTransactions } from "@/components/dashboard/ImportExportTransactions";
import { PrivacyMask } from "@/components/shared/PrivacyMask";

export const dynamic = "force-dynamic";

export default async function TransactionsPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/api/auth/signin?callbackUrl=/dashboard/transactions");
  }

  const userCurrency = session.user.currency || "IDR";

  // Get user's wallets first to filter transactions
  const userWallets = await db
    .select()
    .from(walletsTable)
    .where(eq(walletsTable.userId, session.user.id));

  const walletIds = userWallets.map((w) => w.id);

  const allCategories = await db
    .select()
    .from(categoriesTable)
    .where(eq(categoriesTable.userId, session.user.id));

  let recentTransactions: {
    id: string;
    amount: string;
    type: string;
    description: string | null;
    date: Date;
    walletName: string | null;
    categoryName: string | null;
    categoryIcon: string | null;
  }[] = [];
  
  if (walletIds.length > 0) {
    // Left join with wallets and categories
    recentTransactions = await db
      .select({
        id: transactionsTable.id,
        amount: transactionsTable.amount,
        type: transactionsTable.type,
        description: transactionsTable.description,
        date: transactionsTable.date,
        walletName: walletsTable.name,
        categoryName: categoriesTable.name,
        categoryIcon: categoriesTable.icon,
      })
      .from(transactionsTable)
      .leftJoin(walletsTable, eq(transactionsTable.walletId, walletsTable.id))
      .leftJoin(categoriesTable, eq(transactionsTable.categoryId, categoriesTable.id))
      .where(inArray(transactionsTable.walletId, walletIds))
      .orderBy(desc(transactionsTable.date))
      .limit(50);
  }

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(date);
  };

  return (
    <div className="space-y-8 p-6 md:p-8 animate-in fade-in duration-500">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-zinc-100">
            Ledger History
          </h1>
          <p className="text-zinc-500 text-sm mt-1">
            Track and reconcile your income and expenses across all wallets.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" className="border-white/10 text-zinc-300 hover:text-white bg-zinc-900/50 hidden md:flex">
            <Search className="h-4 w-4 mr-2" />
            Search
          </Button>
          <ImportExportTransactions />
          <CreateTransactionModal wallets={userWallets} categories={allCategories} />
        </div>
      </div>

      {/* Transactions List */}
      <BentoCard className="flex flex-col p-0 overflow-hidden border-white/5">
        <div className="p-6 border-b border-white/5 bg-zinc-950/50 flex items-center gap-3">
          <History className="h-5 w-5 text-zinc-400" />
          <h2 className="text-lg font-bold text-zinc-100">Recent Transactions</h2>
        </div>

        <div className="divide-y divide-white/5">
          {recentTransactions.map((tx) => {
            const isIncome = tx.type === "INCOME";
            const IconComponent = tx.categoryIcon 
              ? (LucideIcons as unknown as Record<string, React.ElementType>)[tx.categoryIcon] || LucideIcons.HelpCircle
              : (isIncome ? ArrowDownRight : ArrowUpRight);

            return (
              <div key={tx.id} className="p-4 md:p-6 flex items-center justify-between hover:bg-white/[0.02] transition-colors">
                <div className="flex items-center gap-4">
                  <div className={`p-3 rounded-xl flex items-center justify-center ${
                    isIncome ? "bg-emerald-500/10 text-emerald-400" : "bg-rose-500/10 text-rose-400"
                  }`}>
                    <IconComponent className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-zinc-100 text-sm md:text-base">
                      {tx.description || tx.categoryName || "Uncategorized"}
                    </h3>
                    <div className="flex items-center gap-2 text-xs text-zinc-500 mt-1">
                      <span>{formatDate(tx.date)}</span>
                      <span className="w-1 h-1 rounded-full bg-zinc-700" />
                      <span>{tx.walletName}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center">
                  <div className={`font-mono font-bold tracking-tight text-right ${
                    isIncome ? "text-emerald-500" : "text-rose-500"
                  }`}>
                    {isIncome ? "+" : "-"}<PrivacyMask value={formatCurrency(tx.amount, userCurrency)} />
                  </div>
                  <TransactionRowActions transactionId={tx.id} />
                </div>
              </div>
            );
          })}

          {recentTransactions.length === 0 && (
            <div className="p-12 text-center flex flex-col items-center justify-center">
              <div className="p-4 rounded-full bg-zinc-900 border border-white/5 mb-4">
                <History className="h-8 w-8 text-zinc-600" />
              </div>
              <h3 className="text-lg font-bold text-zinc-300">No Transactions Yet</h3>
              <p className="text-sm text-zinc-500 mt-1">
                Your ledger is empty. Add a transaction to start tracking your cash flow.
              </p>
            </div>
          )}
        </div>
      </BentoCard>
    </div>
  );
}
