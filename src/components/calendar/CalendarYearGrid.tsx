"use client";

import type { MonthCalendarData } from "@/actions/calendar";
import { ArrowUpRight, ArrowDownRight, ArrowRight } from "lucide-react";

interface CalendarYearGridProps {
  year: number;
  monthsData: MonthCalendarData[];
  onSelectMonth: (month: number) => void;
  currency?: string;
}

const MONTH_NAMES = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember"
];

function formatCurrency(val: number): string {
  if (Math.abs(val) >= 1_000_000_000) {
    return (val / 1_000_000_000).toFixed(2).replace(/\.00$/, "") + " M";
  }
  if (Math.abs(val) >= 1_000_000) {
    return (val / 1_000_000).toFixed(1).replace(/\.0$/, "") + " jt";
  }
  if (Math.abs(val) >= 1_000) {
    return (val / 1_000).toFixed(0) + " rb";
  }
  return val.toLocaleString("id-ID");
}

export function CalendarYearGrid({
  year,
  monthsData,
  onSelectMonth,
}: CalendarYearGridProps) {
  const currentMonthIdx = new Date().getMonth();
  const currentYear = new Date().getFullYear();

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      {monthsData.map((mData, index) => {
        const isCurrentMonth = year === currentYear && index === currentMonthIdx;
        const hasTransactions = mData.transactionCount > 0;
        const isNetPositive = mData.netBalance >= 0;

        return (
          <div
            key={mData.month}
            onClick={() => onSelectMonth(mData.month)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onSelectMonth(mData.month);
              }
            }}
            className={`group p-4 rounded-2xl border transition-all duration-200 cursor-pointer text-left flex flex-col justify-between min-h-[160px] ${
              isCurrentMonth
                ? "border-emerald-500/60 bg-emerald-500/5 shadow-[0_0_15px_rgba(16,185,129,0.15)]"
                : "border-white/10 bg-zinc-900/60 hover:bg-zinc-800/80 hover:border-white/20"
            }`}
          >
            {/* Header: Month Name & Badge */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="font-bold text-zinc-100 group-hover:text-emerald-400 transition-colors">
                  {MONTH_NAMES[index]}
                </span>
                {isCurrentMonth && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-semibold border border-emerald-500/30">
                    Bulan Ini
                  </span>
                )}
              </div>
              <ArrowRight className="h-4 w-4 text-zinc-500 group-hover:text-zinc-300 group-hover:translate-x-0.5 transition-all" />
            </div>

            {/* Income & Expense rows */}
            <div className="space-y-2 my-3">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5 text-zinc-400">
                  <ArrowUpRight className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Masuk</span>
                </div>
                <span className="font-semibold text-emerald-400 font-mono">
                  Rp {formatCurrency(mData.totalIncome)}
                </span>
              </div>

              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5 text-zinc-400">
                  <ArrowDownRight className="h-3.5 w-3.5 text-rose-400" />
                  <span>Keluar</span>
                </div>
                <span className="font-semibold text-rose-400 font-mono">
                  Rp {formatCurrency(mData.totalExpense)}
                </span>
              </div>
            </div>

            {/* Net & Count footer */}
            <div className="pt-2 border-t border-white/5 flex items-center justify-between text-xs">
              <span className="text-[11px] text-zinc-500">
                {hasTransactions ? `${mData.transactionCount} transaksi` : "Tidak ada transaksi"}
              </span>
              <span
                className={`font-semibold font-mono ${
                  hasTransactions
                    ? isNetPositive
                      ? "text-blue-400"
                      : "text-rose-400"
                    : "text-zinc-500"
                }`}
              >
                {hasTransactions ? (isNetPositive ? "+Rp " : "-Rp ") : "Rp "}
                {formatCurrency(Math.abs(mData.netBalance))}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
