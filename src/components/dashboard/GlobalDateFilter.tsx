"use client";

import React, { useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, CalendarDays, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/components/providers/I18nProvider";
import { getBillingCycleForMonthYear, getActiveCycleMonthYear } from "@/lib/date-cycle";

export function GlobalDateFilter({ resetDay = 1 }: { resetDay?: number }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const { t, locale } = useI18n();

  const currentMonthParam = searchParams.get("month");
  const currentYearParam = searchParams.get("year");

  const now = new Date();
  const defaultCycle = getActiveCycleMonthYear(now, resetDay);
  const currentMonth = currentMonthParam ? parseInt(currentMonthParam) : defaultCycle.month;
  const currentYear = currentYearParam ? parseInt(currentYearParam) : defaultCycle.year;

  const isAllTime = currentMonth === 0 && currentYear === 0;

  const handlePrevMonth = () => {
    if (isAllTime) return;
    let newMonth = currentMonth - 1;
    let newYear = currentYear;
    if (newMonth < 1) {
      newMonth = 12;
      newYear -= 1;
    }
    updateUrl(newMonth, newYear);
  };

  const handleNextMonth = () => {
    if (isAllTime) return;
    let newMonth = currentMonth + 1;
    let newYear = currentYear;
    if (newMonth > 12) {
      newMonth = 1;
      newYear += 1;
    }
    updateUrl(newMonth, newYear);
  };

  const handleResetToCurrent = () => {
    updateUrl(defaultCycle.month, defaultCycle.year);
  };

  const handleAllTime = () => {
    updateUrl(0, 0);
  };

  const updateUrl = (m: number, y: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("month", m.toString());
    params.set("year", y.toString());
    
    startTransition(() => {
      router.push(`?${params.toString()}`, { scroll: false });
    });
  };

  const formatMonthYear = () => {
    if (isAllTime) return t("dashboard.filter.all_time") || "All Time";
    const cycle = getBillingCycleForMonthYear(currentMonth, currentYear, resetDay, locale as "id" | "en");
    return cycle.label;
  };

  return (
    <div className="flex items-center gap-1 bg-zinc-900/50 border border-white/5 p-1 rounded-2xl backdrop-blur-md overflow-x-auto w-full sm:w-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
      <Button
        variant="ghost"
        size="icon"
        onClick={handlePrevMonth}
        disabled={isPending || isAllTime}
        className="h-8 w-8 rounded-xl text-zinc-400 hover:text-white hover:bg-white/5"
      >
        <ChevronLeft className="h-4 w-4" />
      </Button>

      <div className="flex items-center justify-center min-w-[140px] px-2 text-sm font-medium text-zinc-200">
        {isPending ? (
          <Loader2 className="h-4 w-4 animate-spin text-zinc-500" />
        ) : (
          <div className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 text-emerald-500" />
            <span>{formatMonthYear()}</span>
          </div>
        )}
      </div>

      <Button
        variant="ghost"
        size="icon"
        onClick={handleNextMonth}
        disabled={isPending || isAllTime}
        className="h-8 w-8 rounded-xl text-zinc-400 hover:text-white hover:bg-white/5"
      >
        <ChevronRight className="h-4 w-4" />
      </Button>
      
      {/* Quick Actions for Filter */}
      <div className="flex items-center gap-1 border-l border-white/10 pl-1 ml-1">
        <Button
          variant="ghost"
          size="sm"
          onClick={handleResetToCurrent}
          disabled={isPending || (!isAllTime && currentMonth === defaultCycle.month && currentYear === defaultCycle.year)}
          className="h-8 px-2 text-[11px] rounded-xl text-zinc-400 hover:text-white hover:bg-white/5"
        >
          {t("dashboard.filter.this_month") || "This Month"}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={handleAllTime}
          disabled={isPending || isAllTime}
          className="h-8 px-2 text-[11px] rounded-xl text-zinc-400 hover:text-white hover:bg-white/5"
        >
          {t("dashboard.filter.all_time") || "All Time"}
        </Button>
      </div>
    </div>
  );
}
