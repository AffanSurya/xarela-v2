"use client";

import { ArrowUpRight, ArrowDownRight, CalendarRange, ArrowRight } from "lucide-react";
import type { YearCalendarData } from "@/actions/calendar";

interface CalendarMultiYearGridProps {
  yearsData: YearCalendarData[];
  onSelectYear: (year: number) => void;
  currency?: string;
}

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

export function CalendarMultiYearGrid({
  yearsData,
  onSelectYear,
}: CalendarMultiYearGridProps) {
  const currentYear = new Date().getFullYear();

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {yearsData.map((yData) => {
        const isCurrentYear = yData.year === currentYear;
        const hasTransactions = yData.transactionCount > 0;
        const isNetPositive = yData.netBalance >= 0;

        return (
          <div
            key={yData.year}
            onClick={() => onSelectYear(yData.year)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onSelectYear(yData.year);
              }
            }}
            className={`group p-5 rounded-2xl border transition-all duration-200 cursor-pointer text-left flex flex-col justify-between min-h-[180px] ${
              isCurrentYear
                ? "border-emerald-500/60 bg-emerald-500/5 shadow-[0_0_15px_rgba(16,185,129,0.15)]"
                : "border-white/10 bg-zinc-900/60 hover:bg-zinc-800/80 hover:border-white/20"
            }`}
          >
            {/* Header: Year & Current badge */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-white/5 border border-white/10 text-emerald-400">
                  <CalendarRange className="h-4 w-4" />
                </div>
                <div>
                  <span className="text-lg font-bold text-zinc-100 group-hover:text-emerald-400 transition-colors">
                    {yData.year}
                  </span>
                  {isCurrentYear && (
                    <span className="ml-2 text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-semibold border border-emerald-500/30">
                      Tahun Ini
                    </span>
                  )}
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-zinc-500 group-hover:text-zinc-300 group-hover:translate-x-0.5 transition-all" />
            </div>

            {/* Inflows & Outflows */}
            <div className="space-y-2.5 my-4">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5 text-zinc-400">
                  <ArrowUpRight className="h-4 w-4 text-emerald-400" />
                  <span>Total Pemasukan</span>
                </div>
                <span className="font-semibold text-emerald-400 font-mono text-sm">
                  Rp {formatCurrency(yData.totalIncome)}
                </span>
              </div>

              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5 text-zinc-400">
                  <ArrowDownRight className="h-4 w-4 text-rose-400" />
                  <span>Total Pengeluaran</span>
                </div>
                <span className="font-semibold text-rose-400 font-mono text-sm">
                  Rp {formatCurrency(yData.totalExpense)}
                </span>
              </div>
            </div>

            {/* Net & Count footer */}
            <div className="pt-3 border-t border-white/5 flex items-center justify-between text-xs">
              <span className="text-[11px] text-zinc-500">
                {hasTransactions ? `${yData.transactionCount} transaksi` : "Tidak ada transaksi"}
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
                {formatCurrency(Math.abs(yData.netBalance))}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
