import { BentoCard } from "@/components/shared/BentoCard";
import { Button } from "@/components/ui/button";
import { 
  Sparkles 
} from "lucide-react";
import { getWalletsAction } from "@/actions/wallet";
import { getTransactionsAction } from "@/actions/transaction";
import { getSubscriptionsAction } from "@/actions/subscription";
import { getCategoriesAction } from "@/actions/category";
import { getSavingsGoalsAction } from "@/actions/savings";
import { getDebtsAction } from "@/actions/debt";
import { getHistoricalNetWorthAction, ensureDailySnapshotAction } from "@/actions/wealth";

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

export const dynamic = "force-dynamic";

import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { users, cryptoConnections, cryptoAssets, stockAssets } from "@/db/schema";
import { eq, inArray } from "drizzle-orm";
import { convertCurrency } from "@/lib/forex";

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/api/auth/signin?callbackUrl=/dashboard");
  }

  const userCurrency = session.user.currency || "IDR";

  const userId = session.user.id;

  const [walletsRes, transactionsRes, subscriptionsRes, categoriesRes, savingsRes, debtsRes, userRecord, historicalRes, _, cryptoConns] = await Promise.all([
    getWalletsAction(),
    getTransactionsAction(),
    getSubscriptionsAction(),
    getCategoriesAction(),
    getSavingsGoalsAction(),
    getDebtsAction(),
    db.select().from(users).where(eq(users.id, userId)).limit(1).then(res => res[0]),
    getHistoricalNetWorthAction(),
    ensureDailySnapshotAction(),
    db.select().from(cryptoConnections).where(eq(cryptoConnections.userId, userId)),
  ]);

  const wallets = walletsRes.success ? (walletsRes.data || []) : [];
  const transactions = transactionsRes.success ? (transactionsRes.data || []) : [];
  const subscriptions = subscriptionsRes.success ? (subscriptionsRes.data || []) : [];
  const categories = categoriesRes.success ? (categoriesRes.data || []) : [];
  const savingsGoals = savingsRes.success ? (savingsRes.data || []) : [];
  const debts = debtsRes.success ? (debtsRes.data || []) : [];
  const historicalNetWorthData = historicalRes.success ? (historicalRes.data || []) : [];

  // Fetch crypto assets
  const connIds = cryptoConns.map(c => c.id);
  const cAssets = connIds.length > 0
    ? await db.select().from(cryptoAssets).where(inArray(cryptoAssets.connectionId, connIds))
    : [];
  const cryptoSummary = {
    totalFiatValue: cAssets.reduce((sum, a) => sum + Number(a.fiatValue), 0),
    count: cAssets.length,
  };

  // Fetch stock assets
  const sAssets = await db.select().from(stockAssets).where(eq(stockAssets.userId, userId));
  const stockSummary = {
    totalMarketValue: sAssets.reduce((sum, a) => sum + Number(a.shares) * Number(a.currentPrice), 0),
    totalInvestment: sAssets.reduce((sum, a) => sum + Number(a.shares) * Number(a.averageBuyPrice), 0),
    count: sAssets.length,
  };

  const totalLockedSavings = savingsGoals.reduce((sum, g) => sum + Number(g.currentAmount), 0);

  let currentBalance = 0;
  for (const w of wallets) {
    const val = parseFloat(w.balance || "0");
    if (w.currency !== userCurrency) {
      currentBalance += await convertCurrency(val, w.currency, userCurrency);
    } else {
      currentBalance += val;
    }
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Dynamic Header with SEO single h1 */}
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

        {/* Card 1: Wallet Balance — spans 2 cols on sm, 2 cols on lg */}
        <BalanceCard wallets={wallets} debts={debts} userCurrency={userCurrency} convertedTotalBalance={currentBalance} />

        {/* Card 2: Quick Sync — 1 col on all sizes */}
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

        {/* Card 3: Budget Tracker — 1 col on all sizes */}
        <BudgetTracker transactions={transactions} userCurrency={userCurrency} initialBudget={Number(userRecord?.monthlyBudgetLimit || 5000000)} lockedSavings={totalLockedSavings} />

        {/* Card 3.2: Category Budgets */}
        <CategoryBudgetList />

        {/* Card 3.5: Wealth Overview — Fiat + Crypto + Stocks */}
        <WealthOverviewCard
          fiatTotal={currentBalance}
          crypto={cryptoSummary}
          stocks={stockSummary}
          userCurrency={userCurrency}
        />

        {/* Card 4: Net Worth Chart — full width on mobile, spans 2 cols on sm, full 4 on lg */}
        <NetWorthChart currentBalance={currentBalance} historicalData={historicalNetWorthData} userCurrency={userCurrency} />

        {/* Card 5: Expense Bar Chart — full width on mobile, 2 cols on sm, full 4 on lg */}
        <ExpenseBarChart transactions={transactions} userCurrency={userCurrency} />

        {/* Card 5.1 + 5.2: Donut Charts — stacked on mobile, side-by-side on sm+ */}
        <div className="col-span-1 sm:col-span-2 lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
          <CategoryDonutChart
            type="INCOME"
            transactions={transactions}
            userCurrency={userCurrency}
          />
          <CategoryDonutChart
            type="EXPENSE"
            transactions={transactions}
            userCurrency={userCurrency}
          />
        </div>

        {/* Card 6: Transaction History */}
        <TransactionList transactions={transactions} wallets={wallets} categories={categories} userCurrency={userCurrency} />

        {/* Card 7: Subscriptions Monitor */}
        <SubscriptionList initialSubscriptions={subscriptions} wallets={wallets} userCurrency={userCurrency} />

        {/* Card 7.5: Savings & Debts — stacked on mobile, side-by-side on lg */}
        <div className="col-span-1 sm:col-span-2 lg:col-span-2 grid grid-cols-1 lg:grid-cols-2 gap-4">
          <SavingsGoals userCurrency={userCurrency} initialGoals={savingsGoals} />
          <DebtTracker debts={debts} wallets={wallets} userCurrency={userCurrency} />
        </div>

        {/* Card 8: AI Chat — full width */}
        <AiChat />
      </div>
    </div>
  );
}
