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
import { IntelligentReportModal } from "@/components/dashboard/IntelligentReportModal";
import { CreateTransactionModal } from "@/components/dashboard/CreateTransactionModal";
import { SavingsGoals } from "@/components/wealth/SavingsGoals";
import { DebtTracker } from "@/components/wealth/DebtTracker";
import { WealthOverviewCard } from "@/components/dashboard/WealthOverviewCard";
import { DashboardTabs } from "@/components/dashboard/DashboardTabs";
import { GlobalDateFilter } from "@/components/dashboard/GlobalDateFilter";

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
  getCachedStockSummary,
  getCachedMutualFundSummary
} from "@/data/dashboard-cache";

export const dynamic = "force-dynamic";

import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { convertCurrency } from "@/lib/forex";
import { getDictionary } from "@/lib/i18n";
import { getActiveCycleMonthYear } from "@/lib/date-cycle";

export default async function DashboardPage(props: { searchParams?: Promise<{ [key: string]: string | string[] | undefined }> }) {
  const searchParams = await props.searchParams;
  const monthStr = searchParams?.month as string | undefined;
  const yearStr = searchParams?.year as string | undefined;
  const month = monthStr ? parseInt(monthStr) : undefined;
  const year = yearStr ? parseInt(yearStr) : undefined;
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/api/auth/signin?callbackUrl=/dashboard");
  }

  const userId = session.user.id;
  const userRecord = await getCachedUserRecord(userId);
  const userCurrency = userRecord?.currency || session.user.currency || "IDR";
  const resetDay = userRecord?.budgetResetDay ?? session.user.budgetResetDay ?? 1;
  const locale = ((userRecord?.language || session.user.language) as "en" | "id") || "en";
  const dict = await getDictionary(locale);

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Dynamic Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-white via-zinc-200 to-zinc-500 bg-clip-text text-transparent">
            {dict.dashboard?.title || "Financial Dashboard"}
          </h1>
          <p className="text-sm text-zinc-500 font-medium">
            {(dict.dashboard?.welcome || "Welcome back, {name}. Here is your automated wealth overview.").replace("{name}", session.user.name || "User")}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row w-full md:w-auto items-stretch sm:items-center gap-2">
          <Suspense fallback={<div className="h-9 w-40 bg-zinc-900/50 rounded-2xl animate-pulse" />}>
            <GlobalDateFilter resetDay={resetDay} />
          </Suspense>
          <IntelligentReportModal />
        </div>
      </div>

      <div className="flex flex-col xl:flex-row gap-4">
        {/* Left Side: Tabbed Bento Grid */}
        <div className="flex-1 min-w-0">
          <DashboardTabs 
            overviewTab={
              <Suspense fallback={
                <>
                  <BalanceSkeleton />
                  <QuickSyncSkeleton />
                  <BudgetTrackerSkeleton />
                  <BudgetTrackerSkeleton />
                  <BalanceSkeleton />
                </>
              }>
                <OverviewSection userId={userId} userCurrency={userCurrency} month={month} year={year} resetDay={resetDay} />
              </Suspense>
            }
            analyticsTab={
              <>
                {/* Card 4: Net Worth Chart */}
                <Suspense fallback={<NetWorthChartSkeleton />}>
                  <NetWorthSection userCurrency={userCurrency} />
                </Suspense>

                {/* Card 5: Expense Bar Chart */}
                <Suspense fallback={<ExpenseBarChartSkeleton />}>
                  <ExpenseChartSection userCurrency={userCurrency} month={month} year={year} resetDay={resetDay} />
                </Suspense>

                {/* Card 5.1 + 5.2: Donut Charts */}
                <div className="col-span-1 sm:col-span-2 lg:col-span-3 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Suspense fallback={<DonutChartSkeleton />}>
                    <DonutSection type="INCOME" userCurrency={userCurrency} month={month} year={year} resetDay={resetDay} />
                  </Suspense>
                  <Suspense fallback={<DonutChartSkeleton />}>
                    <DonutSection type="EXPENSE" userCurrency={userCurrency} month={month} year={year} resetDay={resetDay} />
                  </Suspense>
                </div>

                {/* Card 6: Transaction History */}
                <Suspense fallback={<GenericListSkeleton />}>
                  <TransactionListSection userCurrency={userCurrency} month={month} year={year} resetDay={resetDay} />
                </Suspense>
              </>
            }
            liabilitiesTab={
              <>
                {/* Card 7: Subscriptions Monitor */}
                <Suspense fallback={<GenericListSkeleton />}>
                  <SubscriptionListSection userCurrency={userCurrency} />
                </Suspense>

                {/* Card 7.5: Savings & Debts */}
                <div className="col-span-1 sm:col-span-2 lg:col-span-3 grid grid-cols-1 gap-4">
                  <Suspense fallback={<GenericListSkeleton />}>
                    <SavingsSection userCurrency={userCurrency} />
                  </Suspense>
                  <Suspense fallback={<GenericListSkeleton />}>
                    <DebtSection userCurrency={userCurrency} />
                  </Suspense>
                </div>
              </>
            }
          />
        </div>

        {/* Right Side: Pinned AI Chat (Sticky) */}
        <div className="w-full xl:w-[400px] shrink-0">
          <div className="sticky top-6">
            <AiChat />
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// DATA FETCHING WRAPPERS
// ============================================================================

type RawWallet = typeof import("@/db/schema").wallets.$inferSelect;
type ConvertedWallet = RawWallet & { convertedBalance: number };
type ExtractData<T> = T extends { data?: infer D } ? NonNullable<D> : never;

type DebtData = ExtractData<Awaited<ReturnType<typeof getCachedDebts>>>;
type TransactionData = ExtractData<Awaited<ReturnType<typeof getCachedTransactions>>>;
type UserRecordData = Awaited<ReturnType<typeof getCachedUserRecord>>;
type SavingsGoalData = ExtractData<Awaited<ReturnType<typeof getCachedSavingsGoals>>>;
type CategoryData = ExtractData<Awaited<ReturnType<typeof getCachedCategories>>>;
type HistoricalData = ExtractData<Awaited<ReturnType<typeof getCachedHistoricalNetWorth>>>;
type SubscriptionData = ExtractData<Awaited<ReturnType<typeof getCachedSubscriptions>>>;

async function getConvertedBalance(userCurrency: string): Promise<{ wallets: ConvertedWallet[]; currentBalance: number }> {
  let rawWallets: RawWallet[] = [];
  try {
    const walletsRes = await getCachedWallets();
    rawWallets = (walletsRes.success && walletsRes.data ? walletsRes.data : []) as RawWallet[];
  } catch (err) {
    console.error("getCachedWallets error:", err);
  }
  
  // Fetch exchange rates in parallel
  const fxPromises = rawWallets.map(async (w): Promise<ConvertedWallet> => {
    const val = parseFloat(w.balance || "0");
    if (w.currency !== userCurrency) {
      try {
        const converted = await convertCurrency(val, w.currency, userCurrency);
        return { ...w, convertedBalance: converted };
      } catch {
        return { ...w, convertedBalance: val };
      }
    }
    return { ...w, convertedBalance: val };
  });

  const wallets = await Promise.all(fxPromises);
  const currentBalance = wallets.reduce((sum: number, w: ConvertedWallet) => sum + (w.convertedBalance || 0), 0);

  return { wallets, currentBalance };
}

async function OverviewSection({ userId, userCurrency, month, year, resetDay = 1 }: { userId: string, userCurrency: string, month?: number, year?: number, resetDay?: number }) {
  let wallets: ConvertedWallet[] = [];
  let currentBalance = 0;
  let debts: DebtData = [];
  let transactions: TransactionData = [];
  let userRecord: UserRecordData = null;
  let savingsGoals: SavingsGoalData = [];
  let cryptoSummary = { totalFiatValue: 0, count: 0 };
  let stockSummary = { totalMarketValue: 0, totalInvestment: 0, count: 0 };
  let mutualFundSummary = { totalMarketValue: 0, totalInvested: 0, count: 0 };
  let categories: CategoryData = [];

  try {
    const [converted, debtsRes, transactionsRes, user, savingsRes, crypto, stock, mf, categoriesRes] = await Promise.all([
      getConvertedBalance(userCurrency),
      getCachedDebts(),
      getCachedTransactions(month, year, resetDay),
      getCachedUserRecord(userId),
      getCachedSavingsGoals(),
      getCachedCryptoSummary(userId),
      getCachedStockSummary(userId),
      getCachedMutualFundSummary(userId),
      getCachedCategories(),
    ]);

    wallets = converted.wallets;
    currentBalance = converted.currentBalance;
    debts = debtsRes.success && debtsRes.data ? debtsRes.data : [];
    transactions = transactionsRes.success && transactionsRes.data ? transactionsRes.data : [];
    userRecord = user;
    savingsGoals = savingsRes.success && savingsRes.data ? savingsRes.data : [];
    cryptoSummary = crypto || { totalFiatValue: 0, count: 0 };
    stockSummary = stock || { totalMarketValue: 0, totalInvestment: 0, count: 0 };
    mutualFundSummary = mf || { totalMarketValue: 0, totalInvested: 0, count: 0 };
    categories = categoriesRes.success && categoriesRes.data ? categoriesRes.data : [];
  } catch (err) {
    console.error("OverviewSection data fetch error:", err);
  }

  const systemSavings = savingsGoals.filter(s => s.goalType === "SYSTEM");
  const dedicatedWalletIds = systemSavings.filter(s => s.linkedWalletId).map(s => s.linkedWalletId as string);

  const dedicatedWalletsBalance = wallets
    .filter((w: ConvertedWallet) => dedicatedWalletIds.includes(w.id))
    .reduce((sum: number, w: ConvertedWallet) => sum + (w.convertedBalance || 0), 0);

  const lockedWalletsBalance = wallets
    .filter((w: ConvertedWallet) => !w.isLiquid && !dedicatedWalletIds.includes(w.id))
    .reduce((sum: number, w: ConvertedWallet) => sum + (w.convertedBalance || 0), 0);

  const mingledSavingsBalance = systemSavings
    .filter(s => !s.linkedWalletId)
    .reduce((sum, s) => sum + parseFloat(s.currentAmount || "0"), 0);

  const protectedWealthTotal = dedicatedWalletsBalance + lockedWalletsBalance + mingledSavingsBalance;
  const totalLockedSavings = savingsGoals.reduce((sum, g) => sum + Number(g.currentAmount || 0), 0);

  const locale = (userRecord?.language as "en" | "id") || "en";
  const dict = await getDictionary(locale);

  return (
    <>
      <BalanceCard 
        wallets={wallets} 
        debts={debts} 
        userCurrency={userCurrency} 
        convertedTotalBalance={currentBalance}
        cryptoTotal={cryptoSummary?.totalFiatValue || 0}
        stockTotal={stockSummary?.totalMarketValue || 0}
        mutualFundTotal={mutualFundSummary?.totalMarketValue || 0}
        protectedWealthTotal={protectedWealthTotal}
        dedicatedWalletIds={dedicatedWalletIds}
      />
      
      <BentoCard className="flex flex-col justify-between min-h-[200px]">
        <div className="space-y-2">
          <div className="flex items-center gap-4">
            <Sparkles className="h-4 w-4 text-emerald-400" />
            <h3 className="font-bold text-zinc-100">{dict.dashboard?.quick_actions?.title || "Quick Actions"}</h3>
          </div>
          <p className="text-xs text-zinc-400 leading-relaxed">
            {dict.dashboard?.quick_actions?.desc || "Quickly log your daily transactions to keep your automated cash flow and bento-grid analysis accurate."}
          </p>
        </div>
        <div className="pt-4">
          <CreateTransactionModal wallets={wallets} categories={categories} savingsGoals={savingsGoals}>
            <Button size="sm" className="w-full bg-emerald-500 hover:bg-emerald-600 text-black font-bold rounded-xl transition-all duration-200 text-sm py-5">
              {dict.dashboard?.quick_actions?.add_transaction || "Add Transaction"}
            </Button>
          </CreateTransactionModal>
        </div>
      </BentoCard>

      <BudgetTracker transactions={transactions} userCurrency={userCurrency} initialBudget={Number(userRecord?.monthlyBudgetLimit || 5000000)} lockedSavings={totalLockedSavings} month={month} year={year} resetDay={resetDay} />
      
      <CategoryBudgetList userCurrency={userCurrency} />
      
      <WealthOverviewCard fiatTotal={currentBalance} crypto={cryptoSummary} stocks={stockSummary} mutualFunds={mutualFundSummary} userCurrency={userCurrency} />
    </>
  );
}

async function NetWorthSection({ userCurrency }: { userCurrency: string }) {
  let currentBalance = 0;
  let historicalNetWorthData: HistoricalData = [];
  try {
    const [{ currentBalance: cb }, historicalRes] = await Promise.all([
      getConvertedBalance(userCurrency),
      getCachedHistoricalNetWorth(),
    ]);
    currentBalance = cb;
    historicalNetWorthData = historicalRes.success && historicalRes.data ? historicalRes.data : [];
  } catch (err) {
    console.error("NetWorthSection data fetch error:", err);
  }
  return <NetWorthChart currentBalance={currentBalance} historicalData={historicalNetWorthData} userCurrency={userCurrency} />;
}

async function ExpenseChartSection({ userCurrency, month, year, resetDay = 1 }: { userCurrency: string, month?: number, year?: number, resetDay?: number }) {
  let transactions: TransactionData = [];
  try {
    const transactionsRes = await getCachedTransactions(month, year, resetDay);
    transactions = transactionsRes.success && transactionsRes.data ? transactionsRes.data : [];
  } catch (err) {
    console.error("ExpenseChartSection data fetch error:", err);
  }
  return <ExpenseBarChart transactions={transactions} userCurrency={userCurrency} month={month} year={year} resetDay={resetDay} />;
}

async function DonutSection({ type, userCurrency, month, year, resetDay = 1 }: { type: "INCOME" | "EXPENSE", userCurrency: string, month?: number, year?: number, resetDay?: number }) {
  const now = new Date();
  const isAllTime = month === 0 && year === 0;
  let transactions: TransactionData = [];
  let previousTransactions: TransactionData = [];

  try {
    const currentTransactionsPromise = getCachedTransactions(month, year, resetDay);
    let previousTransactionsPromise: ReturnType<typeof getCachedTransactions> = Promise.resolve({ success: true, data: [] });

    if (!isAllTime) {
      const active = getActiveCycleMonthYear(now, resetDay);
      const activeMonth = month ?? active.month;
      const activeYear = year ?? active.year;
      
      let prevMonth = activeMonth - 1;
      let prevYear = activeYear;
      if (prevMonth < 1) {
        prevMonth = 12;
        prevYear -= 1;
      }
      previousTransactionsPromise = getCachedTransactions(prevMonth, prevYear, resetDay);
    }

    const [currentRes, prevRes] = await Promise.all([
      currentTransactionsPromise,
      previousTransactionsPromise
    ]);

    transactions = currentRes.success && currentRes.data ? currentRes.data : [];
    previousTransactions = prevRes.success && prevRes.data ? prevRes.data : [];
  } catch (err) {
    console.error("DonutSection data fetch error:", err);
  }

  return (
    <CategoryDonutChart 
      type={type} 
      transactions={transactions} 
      previousTransactions={isAllTime ? undefined : previousTransactions}
      userCurrency={userCurrency} 
      month={month}
      year={year}
      resetDay={resetDay}
    />
  );
}

async function TransactionListSection({ userCurrency, month, year, resetDay = 1 }: { userCurrency: string, month?: number, year?: number, resetDay?: number }) {
  let transactions: TransactionData = [];
  let wallets: ConvertedWallet[] = [];
  let categories: CategoryData = [];
  try {
    const [transactionsRes, walletsRes, categoriesRes] = await Promise.all([
      getCachedTransactions(month, year, resetDay),
      getCachedWallets(),
      getCachedCategories(),
    ]);
    transactions = transactionsRes.success && transactionsRes.data ? transactionsRes.data : [];
    const rawWallets = (walletsRes.success && walletsRes.data ? walletsRes.data : []) as RawWallet[];
    wallets = rawWallets.map(w => ({ ...w, convertedBalance: parseFloat(w.balance || "0") }));
    categories = categoriesRes.success && categoriesRes.data ? categoriesRes.data : [];
  } catch (err) {
    console.error("TransactionListSection data fetch error:", err);
  }
  return <TransactionList transactions={transactions} wallets={wallets} categories={categories} userCurrency={userCurrency} />;
}

async function SubscriptionListSection({ userCurrency }: { userCurrency: string }) {
  let subscriptions: SubscriptionData = [];
  let wallets: ConvertedWallet[] = [];
  try {
    const [subscriptionsRes, walletsRes] = await Promise.all([
      getCachedSubscriptions(),
      getCachedWallets(),
    ]);
    subscriptions = subscriptionsRes.success && subscriptionsRes.data ? subscriptionsRes.data : [];
    const rawWallets = (walletsRes.success && walletsRes.data ? walletsRes.data : []) as RawWallet[];
    wallets = rawWallets.map(w => ({ ...w, convertedBalance: parseFloat(w.balance || "0") }));
  } catch (err) {
    console.error("SubscriptionListSection data fetch error:", err);
  }
  return <SubscriptionList initialSubscriptions={subscriptions} wallets={wallets} userCurrency={userCurrency} />;
}

async function SavingsSection({ userCurrency }: { userCurrency: string }) {
  let savingsGoals: SavingsGoalData = [];
  let wallets: ConvertedWallet[] = [];
  try {
    const [savingsRes, walletsRes] = await Promise.all([
      getCachedSavingsGoals(),
      getCachedWallets(),
    ]);
    savingsGoals = savingsRes.success && savingsRes.data ? savingsRes.data : [];
    const rawWallets = (walletsRes.success && walletsRes.data ? walletsRes.data : []) as RawWallet[];
    wallets = rawWallets.map(w => ({ ...w, convertedBalance: parseFloat(w.balance || "0") }));
  } catch (err) {
    console.error("SavingsSection data fetch error:", err);
  }
  return <SavingsGoals userCurrency={userCurrency} initialGoals={savingsGoals} wallets={wallets} />;
}

async function DebtSection({ userCurrency }: { userCurrency: string }) {
  let debts: DebtData = [];
  let wallets: ConvertedWallet[] = [];
  try {
    const [debtsRes, walletsRes] = await Promise.all([
      getCachedDebts(),
      getCachedWallets(),
    ]);
    debts = debtsRes.success && debtsRes.data ? debtsRes.data : [];
    const rawWallets = (walletsRes.success && walletsRes.data ? walletsRes.data : []) as RawWallet[];
    wallets = rawWallets.map(w => ({ ...w, convertedBalance: parseFloat(w.balance || "0") }));
  } catch (err) {
    console.error("DebtSection data fetch error:", err);
  }
  return <DebtTracker debts={debts} wallets={wallets} userCurrency={userCurrency} />;
}
