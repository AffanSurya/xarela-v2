"use client";

import type { DayCalendarData } from "@/actions/calendar";

interface CalendarDayCellProps {
  dayNumber: number;
  dateKey: string;
  isCurrentMonth: boolean;
  isToday: boolean;
  isSelected: boolean;
  data?: DayCalendarData;
  onClick: () => void;
  currency?: string;
}

function formatCompactNumber(val: number): string {
  if (val >= 1_000_000_000) {
    return (val / 1_000_000_000).toFixed(1).replace(/\.0$/, "") + "M";
  }
  if (val >= 1_000_000) {
    return (val / 1_000_000).toFixed(1).replace(/\.0$/, "") + "jt";
  }
  if (val >= 1_000) {
    return (val / 1_000).toFixed(0) + "rb";
  }
  return val.toString();
}

export function CalendarDayCell({
  dayNumber,
  isCurrentMonth,
  isToday,
  isSelected,
  data,
  onClick,
}: CalendarDayCellProps) {
  const hasIncome = (data?.totalIncome || 0) > 0;
  const hasExpense = (data?.totalExpense || 0) > 0;
  const hasTransactions = (data?.transactionCount || 0) > 0;

  // Background and border styling logic
  let glowClasses = "border-white/5 bg-zinc-900/40 hover:bg-zinc-800/60";
  if (!isCurrentMonth) {
    glowClasses = "border-transparent bg-zinc-950/20 text-zinc-600 opacity-40 hover:opacity-75";
  } else if (isSelected) {
    glowClasses = "border-blue-500 bg-blue-500/10 shadow-[0_0_15px_rgba(59,130,246,0.3)]";
  } else if (isToday) {
    glowClasses = "border-emerald-500/60 bg-emerald-500/5 shadow-[0_0_12px_rgba(16,185,129,0.2)]";
  } else if (hasTransactions) {
    if ((data?.netBalance || 0) > 0) {
      glowClasses = "border-emerald-500/20 bg-zinc-900/60 hover:border-emerald-500/40";
    } else if ((data?.netBalance || 0) < 0) {
      glowClasses = "border-rose-500/20 bg-zinc-900/60 hover:border-rose-500/40";
    }
  }

  return (
    <div
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onClick();
        }
      }}
      className={`relative min-h-[95px] sm:min-h-[110px] p-2 sm:p-2.5 rounded-xl border flex flex-col justify-between transition-all duration-200 cursor-pointer select-none text-left ${glowClasses}`}
    >
      {/* Top row: Day Number & Today/Transaction pill indicator */}
      <div className="flex items-center justify-between">
        <span
          className={`text-xs sm:text-sm font-semibold rounded-md px-1.5 py-0.5 ${
            isToday
              ? "bg-emerald-500 text-zinc-950 font-bold shadow-sm"
              : isCurrentMonth
              ? "text-zinc-200"
              : "text-zinc-600"
          }`}
        >
          {dayNumber}
        </span>

        {hasTransactions && (
          <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-white/10 text-zinc-300 font-mono">
            {data?.transactionCount}
          </span>
        )}
      </div>

      {/* Middle/Bottom: Financial Flows */}
      <div className="flex flex-col gap-1 mt-1">
        {hasIncome && (
          <div className="flex items-center justify-between text-[10px] sm:text-[11px] font-medium text-emerald-400 bg-emerald-500/10 rounded px-1.5 py-0.5 truncate">
            <span className="truncate">+{formatCompactNumber(data?.totalIncome || 0)}</span>
          </div>
        )}
        {hasExpense && (
          <div className="flex items-center justify-between text-[10px] sm:text-[11px] font-medium text-rose-400 bg-rose-500/10 rounded px-1.5 py-0.5 truncate">
            <span className="truncate">-{formatCompactNumber(data?.totalExpense || 0)}</span>
          </div>
        )}
        {!hasIncome && !hasExpense && isCurrentMonth && (
          <div className="h-4" />
        )}
      </div>

      {/* Net Balance Dot / Bar Indicator */}
      {hasTransactions && (
        <div className="mt-1 flex items-center justify-between text-[9px] text-zinc-500 font-mono">
          <span>Net</span>
          <span
            className={
              (data?.netBalance || 0) >= 0 ? "text-emerald-400 font-medium" : "text-rose-400 font-medium"
            }
          >
            {(data?.netBalance || 0) >= 0 ? "+" : ""}
            {formatCompactNumber(data?.netBalance || 0)}
          </span>
        </div>
      )}
    </div>
  );
}
