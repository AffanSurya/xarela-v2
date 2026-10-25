"use client";

import { TrendingUp, TrendingDown, Scale } from "lucide-react";

interface CalendarSummaryBarProps {
  totalIncome: number;
  totalExpense: number;
  netBalance: number;
  currency?: string;
}

export function CalendarSummaryBar({
  totalIncome,
  totalExpense,
  netBalance,
  currency = "IDR",
}: CalendarSummaryBarProps) {
  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: currency,
      maximumFractionDigits: 0,
    }).format(val);
  };

  const isNetPositive = netBalance >= 0;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 my-6">
      {/* Income Card */}
      <div className="flex items-center gap-3.5 p-4 rounded-2xl bg-zinc-900/60 border border-white/10 shadow-sm backdrop-blur-sm">
        <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 shrink-0">
          <TrendingUp className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <span className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider block">
            Total Pemasukan
          </span>
          <span className="text-base sm:text-lg font-bold text-emerald-400 tracking-tight truncate block">
            +{formatCurrency(totalIncome)}
          </span>
        </div>
      </div>

      {/* Expense Card */}
      <div className="flex items-center gap-3.5 p-4 rounded-2xl bg-zinc-900/60 border border-white/10 shadow-sm backdrop-blur-sm">
        <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 shrink-0">
          <TrendingDown className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <span className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider block">
            Total Pengeluaran
          </span>
          <span className="text-base sm:text-lg font-bold text-rose-400 tracking-tight truncate block">
            -{formatCurrency(totalExpense)}
          </span>
        </div>
      </div>

      {/* Net Balance Card */}
      <div className="flex items-center gap-3.5 p-4 rounded-2xl bg-zinc-900/60 border border-white/10 shadow-sm backdrop-blur-sm">
        <div
          className={`p-2.5 rounded-xl border shrink-0 ${
            isNetPositive
              ? "bg-blue-500/10 border-blue-500/20 text-blue-400"
              : "bg-amber-500/10 border-amber-500/20 text-amber-400"
          }`}
        >
          <Scale className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <span className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider block">
            Arus Kas Bersih (Net)
          </span>
          <span
            className={`text-base sm:text-lg font-bold tracking-tight truncate block ${
              isNetPositive ? "text-blue-400" : "text-amber-400"
            }`}
          >
            {isNetPositive ? "+" : ""}
            {formatCurrency(netBalance)}
          </span>
        </div>
      </div>
    </div>
  );
}
