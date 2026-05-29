import { BentoCard } from "@/components/shared/BentoCard";
import { Button } from "@/components/ui/button";
import { 
  ArrowUpRight, 
  ArrowDownRight, 
  Sparkles, 
  TrendingUp, 
  Calendar, 
  Percent, 
  Zap 
} from "lucide-react";

export const dynamic = "force-dynamic";

export default function DashboardPage() {
  // Mock data for high-fidelity visual layout
  const mockTransactions = [
    { id: "1", name: "Salary Credit", amount: "+$4,800.00", type: "INCOME", date: "Today, 10:00 AM", category: "Income" },
    { id: "2", name: "Netflix Subscription", amount: "-$15.49", type: "EXPENSE", date: "Yesterday, 2:15 PM", category: "Langganan" },
    { id: "3", name: "Groceries Supermarket", amount: "-$142.50", type: "EXPENSE", date: "May 27, 6:30 PM", category: "Food" },
    { id: "4", name: "Crypto Transfer", amount: "+$350.00", type: "INCOME", date: "May 26, 11:15 AM", category: "Investments" },
  ];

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
        <BentoCard className="md:col-span-2 relative overflow-hidden flex flex-col justify-between min-h-[220px]">
          {/* Neon ambient aura gradient background */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/10 rounded-full blur-[100px] pointer-events-none" />
          <div className="absolute -bottom-10 -left-10 w-48 h-48 bg-blue-500/10 rounded-full blur-[80px] pointer-events-none" />
          
          <div className="relative z-10 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase font-bold tracking-widest text-zinc-500">
                Primary Net Worth
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-950/40 text-emerald-400 border border-emerald-500/20">
                +12.4% this month
              </span>
            </div>
            
            <div className="pt-2">
              <span className="text-4xl md:text-5xl font-black tracking-tight text-white font-sans">
                $25,480.00
              </span>
              <p className="text-xs text-zinc-400 font-medium mt-1">
                Across 3 connected wallets
              </p>
            </div>
          </div>

          <div className="relative z-10 flex items-center justify-between pt-6 border-t border-white/5 mt-4">
            <span className="text-xs text-zinc-500 font-medium">
              Last synced: Just now
            </span>
            <Button size="sm" className="bg-blue-500 hover:bg-blue-600 text-white font-semibold rounded-xl text-xs flex items-center gap-1.5 transition-all duration-300">
              <Zap className="h-3 w-3" />
              Adjust Balance
            </Button>
          </div>
        </BentoCard>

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

        {/* Card 3: Net Worth Analytics Chart placeholder (spans 3 columns on desktop) */}
        <BentoCard className="md:col-span-3 min-h-[300px] flex flex-col justify-between">
          <div className="flex items-center justify-between pb-4 border-b border-white/5">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-emerald-400" />
              <span className="text-xs uppercase font-bold tracking-widest text-zinc-500">
                Net Worth Evolution
              </span>
            </div>
            <span className="text-xs font-semibold text-zinc-400">
              Last 6 Months
            </span>
          </div>

          {/* Placeholder Visual Design Chart Area */}
          <div className="flex-1 flex items-center justify-center py-6">
            <div className="w-full h-full min-h-[160px] bg-zinc-950/40 rounded-xl border border-white/5 flex flex-col items-center justify-center p-4 relative overflow-hidden">
              {/* Neon abstract wave texture backdrop */}
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-zinc-900/80 via-transparent to-transparent z-0" />
              
              {/* Mock visual chart lines */}
              <svg className="w-full h-24 text-emerald-500/20 absolute bottom-0 left-0 right-0 z-10" viewBox="0 0 100 100" preserveAspectRatio="none">
                <path d="M0,80 Q20,60 40,65 T80,30 T100,20 L100,100 L0,100 Z" fill="currentColor" />
                <path d="M0,80 Q20,60 40,65 T80,30 T100,20" fill="none" stroke="#10b981" strokeWidth="2" />
              </svg>
              
              <span className="text-xs text-zinc-500 font-semibold uppercase tracking-wider relative z-20">
                Tremor Analytics Engine
              </span>
              <span className="text-[10px] text-zinc-600 font-medium relative z-20 mt-1">
                Visualizing crypto and fiat cash flow trend...
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-zinc-500 pt-2">
            <span>Dec 2025</span>
            <span>May 2026</span>
          </div>
        </BentoCard>

        {/* Card 4: Budget Tracker Progress */}
        <BentoCard className="flex flex-col justify-between min-h-[300px]">
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-white/5">
              <span className="text-xs uppercase font-bold tracking-widest text-zinc-500">
                Monthly Budget
              </span>
              <Percent className="h-4 w-4 text-rose-500" />
            </div>

            <div className="space-y-1">
              <span className="text-2xl font-black text-white">
                $1,250.00
              </span>
              <p className="text-xs text-zinc-400">
                Spent of $1,800.00 limit
              </p>
            </div>

            {/* Custom Premium progress bar */}
            <div className="space-y-2 pt-4">
              <div className="h-2 w-full bg-zinc-950 rounded-full overflow-hidden border border-white/5">
                <div className="h-full w-[69%] bg-gradient-to-r from-emerald-500 to-rose-500 rounded-full" />
              </div>
              <div className="flex justify-between text-[10px] font-bold text-zinc-500 uppercase">
                <span>69% spent</span>
                <span>$550.00 left</span>
              </div>
            </div>
          </div>

          <div className="bg-rose-950/20 border border-rose-900/20 rounded-xl p-3 mt-4">
            <p className="text-[11px] text-rose-400 font-medium leading-normal">
              Warning: Subscriptions rollover on June 02 may push this close to 85% limit.
            </p>
          </div>
        </BentoCard>

        {/* Card 5: Transaction History (spans 2 columns on desktop) */}
        <BentoCard className="lg:col-span-2 min-h-[350px] flex flex-col justify-between">
          <div className="space-y-4 flex-1">
            <div className="flex items-center justify-between pb-4 border-b border-white/5">
              <span className="text-xs uppercase font-bold tracking-widest text-zinc-500">
                Recent Ledger
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded bg-zinc-800 text-zinc-400 font-semibold border border-white/5">
                Real-time
              </span>
            </div>

            <div className="space-y-3">
              {mockTransactions.map((tx) => {
                const isIncome = tx.type === "INCOME";
                return (
                  <div key={tx.id} className="flex items-center justify-between p-3 rounded-xl bg-zinc-950/40 border border-white/5 hover:border-white/10 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-lg ${isIncome ? "bg-emerald-950/40 text-emerald-400 border border-emerald-900/30" : "bg-rose-950/40 text-rose-400 border border-rose-900/30"}`}>
                        {isIncome ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownRight className="h-4 w-4" />}
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="text-xs font-bold text-zinc-200 truncate">{tx.name}</span>
                        <span className="text-[10px] text-zinc-500 mt-0.5">{tx.date} • {tx.category}</span>
                      </div>
                    </div>
                    <span className={`text-xs font-black font-mono ${isIncome ? "text-emerald-400" : "text-rose-400"}`}>
                      {tx.amount}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t border-white/5 mt-4">
            <Button size="sm" className="w-full bg-zinc-950 hover:bg-zinc-900 text-zinc-400 border border-white/5 rounded-xl transition-all duration-200 text-xs">
              View Complete Ledger
            </Button>
          </div>
        </BentoCard>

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
