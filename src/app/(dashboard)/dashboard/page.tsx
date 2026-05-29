import { BentoCard } from "@/components/shared/BentoCard";
import { Button } from "@/components/ui/button";
import { 
  Sparkles, 
  Calendar 
} from "lucide-react";
import { getWalletsAction } from "@/actions/wallet";
import { getTransactionsAction } from "@/actions/transaction";
import { BalanceCard } from "@/components/dashboard/BalanceCard";
import { TransactionList } from "@/components/dashboard/TransactionList";
import { NetWorthChart } from "@/components/dashboard/NetWorthChart";
import { ExpenseBarChart } from "@/components/dashboard/ExpenseBarChart";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const walletsRes = await getWalletsAction();
  const transactionsRes = await getTransactionsAction();

  const wallets = walletsRes.success ? walletsRes.data || [] : [];
  const transactions = transactionsRes.success ? transactionsRes.data || [] : [];

  const currentBalance = wallets.reduce(
    (sum, w) => sum + parseFloat(w.balance || "0"),
    0
  );

  const mockSubscriptions = [
    { name: "Netflix Premium", amount: "$15.49/mo", due: "June 02, 2026", active: true },
    { name: "Spotify Family", amount: "$16.99/mo", due: "June 08, 2026", active: true },
    { name: "Vercel Pro", amount: "$20.00/mo", due: "June 12, 2026", active: true },
  ];

  return (
    <div className="p-6 md:p-10 space-y-8">
      {/* Dynamic Header with SEO single h1 */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-white via-zinc-200 to-zinc-500 bg-clip-text text-transparent">
            Financial Dashboard
          </h1>
          <p className="text-sm text-zinc-500 font-medium">
            Welcome back. Here is your automated wealth overview.
          </p>
        </div>

        <Button className="bg-emerald-500 hover:bg-emerald-600 text-black font-semibold rounded-xl flex items-center gap-2 transition-all duration-300 shadow-[0_0_15px_rgba(16,185,129,0.3)] hover:shadow-[0_0_20px_rgba(16,185,129,0.5)]">
          <Sparkles className="h-4 w-4" />
          Intelligent Report
        </Button>
      </div>

      {/* Bento Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
        
        {/* Card 1: Wallet Balance Card (spans 2 columns on desktop) */}
        <BalanceCard wallets={wallets} />

        {/* Card 2: Smart Reconciliation Action */}
        <BentoCard className="flex flex-col justify-between min-h-[220px]">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-zinc-400">
              <Sparkles className="h-4 w-4 text-blue-400" />
              <span className="text-xs uppercase font-bold tracking-widest text-zinc-500">
                Quick Sync
              </span>
            </div>
            <h3 className="text-sm font-bold text-zinc-100 pt-1">
              One-Click Reconciliation
            </h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Align physical cash with records. Systems automatically balance differences under a secure penyesuaian log.
            </p>
          </div>

          <div className="pt-4">
            <Button size="sm" className="w-full bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-white/10 rounded-xl transition-all duration-200 text-xs">
              Reconcile Saldo
            </Button>
          </div>
        </BentoCard>

        {/* Card 3: Net Worth Analytics Chart (spans 3 columns on desktop) */}
        <NetWorthChart currentBalance={currentBalance} />

        {/* Card 4: Expense Category Bar Chart */}
        <ExpenseBarChart transactions={transactions} />

        {/* Card 5: Transaction History (spans 2 columns on desktop) */}
        <TransactionList transactions={transactions} />

        {/* Card 6: Subscriptions Monitor */}
        <BentoCard className="min-h-[350px] flex flex-col justify-between">
          <div className="space-y-4 flex-1">
            <div className="flex items-center justify-between pb-4 border-b border-white/5">
              <span className="text-xs uppercase font-bold tracking-widest text-zinc-500">
                Subscriptions due
              </span>
              <Calendar className="h-4 w-4 text-blue-400" />
            </div>

            <div className="space-y-3">
              {mockSubscriptions.map((sub) => (
                <div key={sub.name} className="p-3 rounded-xl bg-zinc-950/30 border border-white/5 flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-zinc-200 truncate">{sub.name}</span>
                    <span className="text-[10px] font-black text-zinc-400 font-mono">{sub.amount}</span>
                  </div>
                  <div className="flex justify-between items-center text-[9px] text-zinc-500">
                    <span>Due: {sub.due}</span>
                    <span className="text-emerald-500 font-semibold">Auto-pay active</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-white/5 mt-4">
            <Button size="sm" className="w-full bg-zinc-950 hover:bg-zinc-900 text-zinc-400 border border-white/5 rounded-xl transition-all duration-200 text-xs">
              Manage Auto-Pay
            </Button>
          </div>
        </BentoCard>

      </div>
    </div>
  );
}
