"use client";

import type { DayCalendarData } from "@/actions/calendar";
import { X, ArrowUpRight, ArrowDownRight, RefreshCw, Calendar, Tag } from "lucide-react";

interface CalendarDayDetailProps {
  dateKey: string | null;
  dayData?: DayCalendarData;
  onClose: () => void;
  currency?: string;
}

export function CalendarDayDetail({
  dateKey,
  dayData,
  onClose,
  currency = "IDR",
}: CalendarDayDetailProps) {
  if (!dateKey) return null;

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: currency,
      maximumFractionDigits: 0,
    }).format(val);
  };

  const parsedDate = new Date(`${dateKey}T00:00:00`);
  const formattedDateTitle = parsedDate.toLocaleDateString("id-ID", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const txList = dayData?.transactions || [];

  return (
    <div className="fixed inset-y-0 right-0 z-50 w-full sm:w-[420px] bg-zinc-950 border-l border-white/10 p-6 flex flex-col shadow-2xl backdrop-blur-xl animate-in slide-in-from-right duration-300">
      {/* Top Header */}
      <div className="flex items-center justify-between pb-4 border-b border-white/10">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-white/5 border border-white/10 text-emerald-400">
            <Calendar className="h-4 w-4" />
          </div>
          <div>
            <h3 className="font-bold text-sm sm:text-base text-zinc-100 leading-tight">
              Detail Transaksi
            </h3>
            <p className="text-xs text-zinc-400">{formattedDateTitle}</p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
          title="Tutup"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Daily Metrics summary */}
      <div className="grid grid-cols-2 gap-3 my-4">
        <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
          <span className="text-[10px] font-semibold text-emerald-400 uppercase tracking-wider block">
            Masuk
          </span>
          <span className="text-sm sm:text-base font-bold text-emerald-300 font-mono">
            +{formatCurrency(dayData?.totalIncome || 0)}
          </span>
        </div>
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20">
          <span className="text-[10px] font-semibold text-rose-400 uppercase tracking-wider block">
            Keluar
          </span>
          <span className="text-sm sm:text-base font-bold text-rose-300 font-mono">
            -{formatCurrency(dayData?.totalExpense || 0)}
          </span>
        </div>
      </div>

      {/* Net Balance Row */}
      <div className="pb-3 border-b border-white/10 flex items-center justify-between text-xs px-1">
        <span className="text-zinc-400">Total Arus Kas Bersih:</span>
        <span
          className={`font-bold font-mono ${
            (dayData?.netBalance || 0) >= 0 ? "text-blue-400" : "text-rose-400"
          }`}
        >
          {(dayData?.netBalance || 0) >= 0 ? "+" : ""}
          {formatCurrency(dayData?.netBalance || 0)}
        </span>
      </div>

      {/* Transactions List */}
      <div className="flex-1 overflow-y-auto my-4 space-y-2.5 pr-1">
        {txList.length === 0 ? (
          <div className="h-48 flex flex-col items-center justify-center text-center p-4">
            <Tag className="h-8 w-8 text-zinc-600 mb-2" />
            <p className="text-sm text-zinc-400 font-medium">Tidak ada transaksi</p>
            <p className="text-xs text-zinc-600 mt-1">
              Belum ada catatan aktivitas finansial pada tanggal ini.
            </p>
          </div>
        ) : (
          txList.map((tx) => {
            const isIncome = tx.type === "INCOME";
            const isExpense = tx.type === "EXPENSE";
            const isTransfer = tx.type === "TRANSFER";
            const numAmount = Number(tx.amount) || 0;

            return (
              <div
                key={tx.id}
                className="p-3 rounded-xl bg-zinc-900/60 border border-white/10 hover:border-white/20 transition-all flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`p-2 rounded-xl shrink-0 ${
                      isIncome
                        ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                        : isExpense
                        ? "bg-rose-500/10 text-rose-400 border border-rose-500/20"
                        : "bg-blue-500/10 text-blue-400 border border-blue-500/20"
                    }`}
                  >
                    {isIncome && <ArrowUpRight className="h-4 w-4" />}
                    {isExpense && <ArrowDownRight className="h-4 w-4" />}
                    {isTransfer && <RefreshCw className="h-4 w-4" />}
                  </div>

                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-zinc-200 truncate">
                      {tx.description || tx.categoryName || "Transaksi"}
                    </p>
                    <div className="flex items-center gap-2 text-[10px] text-zinc-400 mt-0.5">
                      <span>{tx.walletName}</span>
                      {tx.categoryName && (
                        <>
                          <span>•</span>
                          <span className="truncate">{tx.categoryName}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <p
                    className={`text-xs sm:text-sm font-bold font-mono ${
                      isIncome
                        ? "text-emerald-400"
                        : isExpense
                        ? "text-rose-400"
                        : "text-blue-400"
                    }`}
                  >
                    {isIncome ? "+" : isExpense ? "-" : ""}
                    {formatCurrency(numAmount)}
                  </p>
                  <span className="text-[9px] uppercase px-1.5 py-0.2 rounded font-medium bg-white/5 text-zinc-400 border border-white/5 inline-block mt-0.5">
                    {tx.type}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Footer count */}
      <div className="pt-3 border-t border-white/10 text-[11px] text-zinc-500 text-center">
        Menampilkan {txList.length} transaksi
      </div>
    </div>
  );
}
