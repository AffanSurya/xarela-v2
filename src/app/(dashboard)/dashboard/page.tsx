import { Suspense } from "react";
import { BentoCard } from "@/components/shared/BentoCard";
import { Button } from "@/components/ui/button";
import { Sparkles } from "lucide-react";

import { BalanceCard } from "@/components/dashboard/BalanceCard";
import { TransactionList } from "@/components/dashboard/TransactionList";
import { NetWorthChart } from "@/components/dashboard/NetWorthChart";
import { ExpenseBarChart } from "@/components/dashboard/ExpenseBarChart";
import { CategoryDonutChart } from "@/components/dashboard/CategoryDonutChart";
import { SubscriptionList } from "@/components/dashboard/SubscriptionList";
import { BudgetTracker } from "@/components/dashboard/BudgetTracker";
import { CategoryBudgetList } from "@/components/dashboard/CategoryBudgetList";
import { AiChat } from "@/components/dashboard/AiChat";
import { ReconcileWalletModal } from "@/components/dashboard/ReconcileWalletModal";
import { SavingsGoals } from "@/components/wealth/SavingsGoals";
import { DebtTracker } from "@/components/wealth/DebtTracker";
import { WealthOverviewCard } from "@/components/dashboard/WealthOverviewCard";

import { 
  BalanceSkeleton, 
  QuickSyncSkeleton, 
  BudgetTrackerSkeleton, 
  NetWorthChartSkeleton, 
  ExpenseBarChartSkeleton, 
  DonutChartSkeleton, 
  GenericListSkeleton 
} from "@/components/dashboard/DashboardSkeletons";

import { 
  getCachedWallets, 
  getCachedTransactions, 
  getCachedSubscriptions, 
  getCachedCategories, 
  getCachedSavingsGoals, 
  getCachedDebts, 
  getCachedUserRecord, 
  getCachedHistoricalNetWorth, 
  getCachedCryptoSummary, 
  getCachedStockSummary 
} from "@/data/dashboard-cache";

export const dynamic = "force-dynamic";

import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { convertCurrency } from "@/lib/forex";

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/api/auth/signin?callbackUrl=/dashboard");
  }

  const userCurrency = session.user.currency || "IDR";
  const userId = session.user.id;

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Dynamic Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-white via-zinc-200 to-zinc-500 bg-clip-text text-transparent">
            Financial Dashboard
          </h1>
          <p className="text-sm text-zinc-500 font-medium">
            Welcome back, {session.user.name || "User"}. Here is your automated wealth overview.
          </p>
        </div>

        <Button className="bg-emerald-500 hover:bg-emerald-600 text-black font-semibold rounded-xl flex items-center gap-2 transition-all duration-300 shadow-[0_0_15px_rgba(16,185,129,0.3)] hover:shadow-[0_0_20px_rgba(16,185,129,0.5)]">
          <Sparkles className="h-4 w-4" />
          Intelligent Report
        </Button>
      </div>

      {/* Bento Grid — mobile-first: 1 col → md: 2 col → lg: 4 col */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">

        {/* Overview Section (Cards 1 to 3.5) */}
        <Suspense fallback={
          <>
            <BalanceSkeleton />
            <QuickSyncSkeleton />
            <BudgetTrackerSkeleton />
            <BudgetTrackerSkeleton />
            <BalanceSkeleton />
          </>
        }>
          <OverviewSection userId={userId} userCurrency={userCurrency} />
        </Suspense>

        {/* Card 4: Net Worth Chart */}
        <Suspense fallback={<NetWorthChartSkeleton />}>
          <NetWorthSection userCurrency={userCurrency} />
        </Suspense>

        {/* Card 5: Expense Bar Chart */}
        <Suspense fallback={<ExpenseBarChartSkeleton />}>
          <ExpenseChartSection userCurrency={userCurrency} />
        </Suspense>

        {/* Card 5.1 + 5.2: Donut Charts */}
        <div className="col-span-1 sm:col-span-2 lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
          <Suspense fallback={<DonutChartSkeleton />}>
            <DonutSection type="INCOME" userCurrency={userCurrency} />
          </Suspense>
          <Suspense fallback={<DonutChartSkeleton />}>
            <DonutSection type="EXPENSE" userCurrency={userCurrency} />
          </Suspense>
        </div>

        {/* Card 6: Transaction History */}
        <Suspense fallback={<GenericListSkeleton />}>
          <TransactionListSection userCurrency={userCurrency} />
        </Suspense>

        {/* Card 7: Subscriptions Monitor */}
        <Suspense fallback={<GenericListSkeleton />}>
          <SubscriptionListSection userCurrency={userCurrency} />
        </Suspense>

        {/* Card 7.5: Savings & Debts */}
        <div className="col-span-1 sm:col-span-2 lg:col-span-2 grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Suspense fallback={<GenericListSkeleton />}>
            <SavingsSection userCurrency={userCurrency} />
          </Suspense>
          <Suspense fallback={<GenericListSkeleton />}>
            <DebtSection userCurrency={userCurrency} />
          </Suspense>
        </div>

        {/* Card 8: AI Chat */}
        <AiChat />
      </div>
    </div>
  );
}

// ============================================================================
// DATA FETCHING WRAPPERS
// ============================================================================

async function getConvertedBalance(userCurrency: string) {
  const walletsRes = await getCachedWallets();
  const wallets = walletsRes.success ? (walletsRes.data || []) : [];
  let currentBalance = 0;
  for (const w of wallets) {
    const val = parseFloat(w.balance || "0");
    if (w.currency !== userCurrency) {
      currentBalance += await convertCurrency(val, w.currency, userCurrency);
    } else {
      currentBalance += val;
    }
  }
  return { wallets, currentBalance };
}

async function OverviewSection({ userId, userCurrency }: { userId: string, userCurrency: string }) {
  const [{ wallets, currentBalance }, debtsRes, transactionsRes, userRecord, savingsRes, cryptoSummary, stockSummary] = await Promise.all([
    getConvertedBalance(userCurrency),
    getCachedDebts(),
    getCachedTransactions(),
    getCachedUserRecord(userId),
    getCachedSavingsGoals(),
    getCachedCryptoSummary(userId),
    getCachedStockSummary(userId),
  ]);

  const debts = debtsRes.success ? (debtsRes.data || []) : [];
  const transactions = transactionsRes.success ? (transactionsRes.data || []) : [];
  const savingsGoals = savingsRes.success ? (savingsRes.data || []) : [];
  const totalLockedSavings = savingsGoals.reduce((sum, g) => sum + Number(g.currentAmount), 0);

  return (
    <>
      <BalanceCard wallets={wallets} debts={debts} userCurrency={userCurrency} convertedTotalBalance={currentBalance} />
      
      <BentoCard className="flex flex-col justify-between min-h-[200px]">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-blue-400" />
            <h3 className="font-bold text-zinc-100">Quick Sync</h3>
          </div>
          <p className="text-xs text-zinc-400 leading-relaxed">
            Sync physical cash or bank balance. Xarela will auto-generate an adjustment ledger.
          </p>
        </div>
        <div className="pt-4">
          <ReconcileWalletModal wallets={wallets}>
            <Button size="sm" className="w-full bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-white/10 rounded-xl transition-all duration-200 text-xs">
              Reconcile Saldo
            </Button>
          </ReconcileWalletModal>
        </div>
      </BentoCard>

      <BudgetTracker transactions={transactions} userCurrency={userCurrency} initialBudget={Number(userRecord?.monthlyBudgetLimit || 5000000)} lockedSavings={totalLockedSavings} />
      
      <CategoryBudgetList />
      
      <WealthOverviewCard fiatTotal={currentBalance} crypto={cryptoSummary} stocks={stockSummary} userCurrency={userCurrency} />
    </>
  );
}

async function NetWorthSection({ userCurrency }: { userCurrency: string }) {
  const [{ currentBalance }, historicalRes] = await Promise.all([
    getConvertedBalance(userCurrency),
    getCachedHistoricalNetWorth(),
  ]);
  const historicalNetWorthData = historicalRes.success ? (historicalRes.data || []) : [];
  return <NetWorthChart currentBalance={currentBalance} historicalData={historicalNetWorthData} userCurrency={userCurrency} />;
}

async function ExpenseChartSection({ userCurrency }: { userCurrency: string }) {
  const transactionsRes = await getCachedTransactions();
  const transactions = transactionsRes.success ? (transactionsRes.data || []) : [];
  return <ExpenseBarChart transactions={transactions} userCurrency={userCurrency} />;
}

async function DonutSection({ type, userCurrency }: { type: "INCOME" | "EXPENSE", userCurrency: string }) {
  const transactionsRes = await getCachedTransactions();
  const transactions = transactionsRes.success ? (transactionsRes.data || []) : [];
  return <CategoryDonutChart type={type} transactions={transactions} userCurrency={userCurrency} />;
}

async function TransactionListSection({ userCurrency }: { userCurrency: string }) {
  const [transactionsRes, walletsRes, categoriesRes] = await Promise.all([
    getCachedTransactions(),
    getCachedWallets(),
    getCachedCategories(),
  ]);
  const transactions = transactionsRes.success ? (transactionsRes.data || []) : [];
  const wallets = walletsRes.success ? (walletsRes.data || []) : [];
  const categories = categoriesRes.success ? (categoriesRes.data || []) : [];
  return <TransactionList transactions={transactions} wallets={wallets} categories={categories} userCurrency={userCurrency} />;
}

async function SubscriptionListSection({ userCurrency }: { userCurrency: string }) {
  const [subscriptionsRes, walletsRes] = await Promise.all([
    getCachedSubscriptions(),
    getCachedWallets(),
  ]);
  const subscriptions = subscriptionsRes.success ? (subscriptionsRes.data || []) : [];
  const wallets = walletsRes.success ? (walletsRes.data || []) : [];
  return <SubscriptionList initialSubscriptions={subscriptions} wallets={wallets} userCurrency={userCurrency} />;
}

async function SavingsSection({ userCurrency }: { userCurrency: string }) {
  const savingsRes = await getCachedSavingsGoals();
  const savingsGoals = savingsRes.success ? (savingsRes.data || []) : [];
  return <SavingsGoals userCurrency={userCurrency} initialGoals={savingsGoals} />;
}

async function DebtSection({ userCurrency }: { userCurrency: string }) {
  const [debtsRes, walletsRes] = await Promise.all([
    getCachedDebts(),
    getCachedWallets(),
  ]);
  const debts = debtsRes.success ? (debtsRes.data || []) : [];
  const wallets = walletsRes.success ? (walletsRes.data || []) : [];
  return <DebtTracker debts={debts} wallets={wallets} userCurrency={userCurrency} />;
}
