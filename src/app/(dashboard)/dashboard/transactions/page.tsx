import React from "react";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { transactions as transactionsTable, wallets as walletsTable, categories as categoriesTable, savingsGoals as savingsGoalsTable } from "@/db/schema";
import { eq, desc, inArray, and, sql } from "drizzle-orm";
import { BentoCard } from "@/components/shared/BentoCard";
import { History, ArrowUpRight, ArrowDownRight, Search, Plus, Target } from "lucide-react";
import * as LucideIcons from "lucide-react";
import { Button } from "@/components/ui/button";
import { CreateTransactionModal } from "@/components/dashboard/CreateTransactionModal";
import { TransactionRowActions } from "@/components/dashboard/TransactionRowActions";
import { formatCurrency } from "@/lib/format";
import { ImportExportTransactions } from "@/components/dashboard/ImportExportTransactions";
import { CategoryIcon } from "@/components/shared/CategoryIcon";
import { PrivacyMask } from "@/components/shared/PrivacyMask";
import { TransactionFilters } from "@/components/dashboard/TransactionFilters";
import { TransactionPagination } from "@/components/dashboard/TransactionPagination";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function TransactionsPage(props: {
  searchParams?: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/api/auth/signin?callbackUrl=/dashboard/transactions");
  }

  const sp = await props.searchParams;
  
  const categoryIdRaw = sp?.category;
  const categoryId = Array.isArray(categoryIdRaw) ? categoryIdRaw[0] : categoryIdRaw;
  
  const pageParamRaw = sp?.page;
  const pageParam = Array.isArray(pageParamRaw) ? pageParamRaw[0] : pageParamRaw;
  const page = pageParam ? Math.max(1, parseInt(pageParam, 10)) : 1;
  
  const PAGE_SIZE = 20;
  const offset = (page - 1) * PAGE_SIZE;

  const userCurrency = session.user.currency || "IDR";

  let userWallets: (typeof walletsTable.$inferSelect)[] = [];
  let allCategories: (typeof categoriesTable.$inferSelect)[] = [];
  let userGoals: { id: string; name: string; goalType: "USER" | "SYSTEM" }[] = [];
  let loadError = false;

  let recentTransactions: {
    id: string;
    amount: string;
    type: string;
    transferFlow: string | null;
    isPlannedPurchase: boolean;
    savingsGoalName: string | null;
    description: string | null;
    date: Date;
    walletName: string | null;
    categoryName: string | null;
    categoryIcon: string | null;
  }[] = [];
  let totalItems = 0;

  try {
    // Fetch user's wallets, categories, and goals in parallel to avoid waterfall
    [userWallets, allCategories, userGoals] = await Promise.all([
      db.select().from(walletsTable).where(eq(walletsTable.userId, session.user.id)),
      db.select().from(categoriesTable).where(eq(categoriesTable.userId, session.user.id)),
      db.select({ id: savingsGoalsTable.id, name: savingsGoalsTable.name, goalType: savingsGoalsTable.goalType }).from(savingsGoalsTable).where(eq(savingsGoalsTable.userId, session.user.id)),
    ]);

    const walletIds = userWallets.map(w => w.id);

    if (walletIds.length > 0) {
      const whereCondition = categoryId
        ? and(
            inArray(transactionsTable.walletId, walletIds),
            eq(transactionsTable.categoryId, categoryId)
          )
        : inArray(transactionsTable.walletId, walletIds);

      const [countResult] = await db
        .select({ count: sql<number>`count(*)` })
        .from(transactionsTable)
        .where(whereCondition);

      totalItems = Number(countResult?.count || 0);

      // Left join with wallets, categories, and savings goals
      recentTransactions = await db
        .select({
          id: transactionsTable.id,
          amount: transactionsTable.amount,
          type: transactionsTable.type,
          transferFlow: transactionsTable.transferFlow,
          isPlannedPurchase: transactionsTable.isPlannedPurchase,
          savingsGoalName: savingsGoalsTable.name,
          description: transactionsTable.description,
          date: transactionsTable.date,
          walletName: walletsTable.name,
          categoryName: categoriesTable.name,
          categoryIcon: categoriesTable.icon,
        })
        .from(transactionsTable)
        .leftJoin(walletsTable, eq(transactionsTable.walletId, walletsTable.id))
        .leftJoin(categoriesTable, eq(transactionsTable.categoryId, categoriesTable.id))
        .leftJoin(savingsGoalsTable, eq(transactionsTable.savingsGoalId, savingsGoalsTable.id))
        .where(whereCondition)
        .orderBy(desc(transactionsTable.date))
        .limit(PAGE_SIZE)
        .offset(offset);
    }
  } catch (err) {
    console.error("TransactionsPage database query error:", err);
    loadError = true;
  }

  const totalPages = Math.ceil(totalItems / PAGE_SIZE);

  const groupedTransactions = recentTransactions.reduce((acc, tx) => {
    const txDate = new Date(tx.date);
    const dateStr = txDate.toLocaleDateString("id-ID", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
    
    const today = new Date();
    const isToday = txDate.getDate() === today.getDate() && txDate.getMonth() === today.getMonth() && txDate.getFullYear() === today.getFullYear();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const isYesterday = txDate.getDate() === yesterday.getDate() && txDate.getMonth() === yesterday.getMonth() && txDate.getFullYear() === yesterday.getFullYear();

    const groupKey = isToday ? "Today" : isYesterday ? "Yesterday" : dateStr;

    if (!acc[groupKey]) {
      acc[groupKey] = [];
    }
    acc[groupKey].push(tx);
    return acc;
  }, {} as Record<string, typeof recentTransactions>);

  return (
    <div className="space-y-6 sm:space-y-8 p-4 sm:p-6 md:p-8 animate-in fade-in duration-500">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-zinc-100">
            Transaction History
          </h1>
          <p className="text-zinc-500 text-sm mt-1">
            Track and manage cash flow across all your wallets.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto">
          <Button variant="outline" className="border-white/10 text-zinc-300 hover:text-white bg-zinc-900/50 hidden md:flex">
            <Search className="h-4 w-4 mr-2" />
            Search
          </Button>
          <div className="flex gap-2 w-full sm:w-auto">
            <div className="flex-1 sm:flex-initial">
              <TransactionFilters categories={allCategories} />
            </div>
            <div className="flex-1 sm:flex-initial">
              <ImportExportTransactions />
            </div>
          </div>
          <CreateTransactionModal wallets={userWallets} categories={allCategories} savingsGoals={userGoals}>
            <Button className="w-full sm:w-auto bg-emerald-500 hover:bg-emerald-600 text-black font-bold rounded-xl flex items-center justify-center gap-2">
              <Plus className="h-4 w-4" />
              Add Transaction
            </Button>
          </CreateTransactionModal>
        </div>
      </div>

      {/* Transactions List */}
      <BentoCard className="flex flex-col p-0 overflow-hidden border-white/5">
        <div className="p-4 sm:p-6 border-b border-white/5 bg-zinc-950/50 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <History className="h-5 w-5 text-zinc-400" />
            <h2 className="text-lg font-bold text-zinc-100">Transaction List</h2>
          </div>
          {categoryId && (
            <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-violet-500/10 text-violet-400 border border-violet-500/20">
              Active Filter
            </span>
          )}
        </div>

        <div className="divide-y divide-white/5">
          {Object.entries(groupedTransactions).map(([dateLabel, transactions]) => (
            <div key={dateLabel}>
              <div className="bg-zinc-900/30 px-4 sm:px-6 py-2.5 border-b border-white/5">
                <h3 className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                  {dateLabel}
                </h3>
              </div>
              <div className="divide-y divide-white/5">
                {transactions.map((tx) => {
                  const isIncome = tx.type === "INCOME" || (tx.type === "TRANSFER" && tx.transferFlow === "IN");

                  return (
                    <div key={tx.id} className="p-3 sm:p-4 md:p-6 flex items-center justify-between hover:bg-white/[0.02] transition-colors group gap-2.5 sm:gap-4">
                      <div className="flex items-center gap-2.5 sm:gap-4 flex-1 min-w-0">
                        <div className={`shrink-0 p-2 sm:p-3 rounded-xl flex items-center justify-center border transition-colors ${
                          isIncome 
                            ? "bg-emerald-500/5 border-emerald-500/10 text-emerald-500 group-hover:bg-emerald-500/10 group-hover:border-emerald-500/20" 
                            : "bg-rose-500/5 border-rose-500/10 text-rose-500 group-hover:bg-rose-500/10 group-hover:border-rose-500/20"
                        }`}>
                          <CategoryIcon icon={tx.categoryIcon} type={tx.type} className="h-4 w-4 sm:h-5 sm:w-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 sm:gap-2">
                            <h3 className="font-bold text-zinc-100 text-sm sm:text-base truncate">
                              {tx.description || tx.categoryName || "Uncategorized"}
                            </h3>
                            {tx.categoryName && (
                              <span className="hidden sm:inline-flex shrink-0 items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-white/5 text-zinc-400 border border-white/10">
                                {tx.categoryName}
                              </span>
                            )}
                            {tx.isPlannedPurchase && (
                              <span className="inline-flex shrink-0 items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                <Target className="h-2.5 w-2.5" />
                                {tx.savingsGoalName || "Terencana"}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 text-xs text-zinc-500 mt-0.5 sm:mt-1 truncate">
                            <span>{tx.walletName}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 sm:gap-4 shrink-0">
                        <div className={`font-mono font-bold tracking-tight text-right tabular-nums text-sm sm:text-base ${
                          isIncome ? "text-emerald-500" : "text-rose-500"
                        }`}>
                          {isIncome ? "+" : "-"}<PrivacyMask value={formatCurrency(tx.amount, userCurrency)} />
                        </div>
                        <TransactionRowActions
                          transactionId={tx.id}
                          type={tx.type}
                          isPlannedPurchase={tx.isPlannedPurchase}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}

          {recentTransactions.length === 0 && (
            <div className="p-12 text-center flex flex-col items-center justify-center">
              <div className="p-4 rounded-full bg-zinc-900 border border-white/5 mb-4">
                <History className="h-8 w-8 text-zinc-600" />
              </div>
              <h3 className="text-lg font-bold text-zinc-300">
                {loadError ? "Gagal Memuat Data Transaksi" : "No Transactions Yet"}
              </h3>
              <p className="text-sm text-zinc-500 mt-1 max-w-sm">
                {loadError
                  ? "Terjadi kendala saat mengambil data dari database. Silakan muat ulang halaman atau periksa migrasi skema database."
                  : categoryId
                    ? "No transactions match this category filter."
                    : "Your ledger is empty. Add your first transaction."}
              </p>
              {loadError && (
                <Link href="/dashboard/transactions" className="mt-4 inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring border border-white/10 bg-transparent hover:bg-zinc-800 text-zinc-300 h-9 px-4 py-2">
                  Muat Ulang
                </Link>
              )}
              {categoryId && !loadError && (
                <Link href="/dashboard/transactions" className="mt-4 inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-white/10 bg-transparent hover:bg-zinc-800 text-zinc-300 h-9 px-4 py-2">
                  Clear Filter
                </Link>
              )}
            </div>
          )}
        </div>
        {totalPages > 1 && (
          <TransactionPagination currentPage={page} totalPages={totalPages} />
        )}
      </BentoCard>
    </div>
  );
}

