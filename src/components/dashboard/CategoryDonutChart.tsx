"use client";

import React from "react";
import { DonutChart, Legend } from "@tremor/react";
import { BentoCard } from "@/components/shared/BentoCard";
import { PieChart, Plus } from "lucide-react";
import { EmptyState } from "@/components/shared/EmptyState";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { PrivacyBlur } from "@/components/shared/PrivacyBlur";
import { useI18n } from "@/components/providers/I18nProvider";
import { cn } from "@/lib/utils";
import { getBillingCycleForMonthYear, getCurrentBillingCycle } from "@/lib/date-cycle";

interface Transaction {
  id: string;
  type: "INCOME" | "EXPENSE" | "TRANSFER";
  transferFlow?: string | null;
  amount: string;
  categoryName: string | null;
}

interface CategoryDonutChartProps {
  transactions: Transaction[];
  previousTransactions?: Transaction[];
  type: "INCOME" | "EXPENSE";
  userCurrency?: string;
  className?: string;
  month?: number;
  year?: number;
  resetDay?: number;
}

export function CategoryDonutChart({ 
  transactions, 
  previousTransactions, 
  type, 
  userCurrency = "IDR", 
  className,
  month,
  year,
  resetDay = 1,
}: CategoryDonutChartProps) {
  const { t, locale } = useI18n();

  const isAllTime = month === 0 && year === 0;
  const cycle = (month && year)
    ? getBillingCycleForMonthYear(month, year, resetDay, locale as "id" | "en")
    : getCurrentBillingCycle(resetDay, locale as "id" | "en");
  // Filter transactions by type
  const filteredTx = transactions.filter((tx) => tx.type === type);
  
  const categoryTotals = filteredTx.reduce((acc, tx) => {
    const cat = tx.categoryName || "Uncategorized";
    acc[cat] = (acc[cat] || 0) + parseFloat(tx.amount || "0");
    return acc;
  }, {} as Record<string, number>);

  let chartData: { name: string; value: number }[] = [];
  const hasData = Object.keys(categoryTotals).length > 0;
  
  if (!hasData) {
    chartData = [
      { name: "No Data", value: 1 },
    ];
  } else {
    const sortedEntries = Object.entries(categoryTotals).map(([name, total]) => ({
      name,
      value: Math.round(total),
    }))
    .sort((a, b) => b.value - a.value);

    if (sortedEntries.length > 5) {
      const top4 = sortedEntries.slice(0, 4);
      const remaining = sortedEntries.slice(4);
      const remainingTotal = remaining.reduce((sum, item) => sum + item.value, 0);
      const othersLabel = locale === "id" ? "Lainnya" : "Others";
      chartData = [...top4, { name: othersLabel, value: remainingTotal }];
    } else {
      chartData = sortedEntries;
    }
  }

  const valueFormatter = (number: number) => {
    if (!hasData) return "No Data";
    return new Intl.NumberFormat(userCurrency === "IDR" ? "id-ID" : "en-US", {
      style: "currency",
      currency: userCurrency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(number);
  };

  const isIncome = type === "INCOME";
  const colors = isIncome 
    ? ["emerald", "teal", "cyan", "sky", "blue", "indigo", "lime", "green"] 
    : ["rose", "orange", "amber", "yellow", "red", "pink", "fuchsia", "purple"];

  // Calculate MoM metrics
  let trendText = "";
  let trendColorClass = "";
  
  if (previousTransactions && hasData) {
    const prevFilteredTx = previousTransactions.filter((tx) => tx.type === type);
    const currentTotal = filteredTx.reduce((sum, tx) => sum + parseFloat(tx.amount || "0"), 0);
    const prevTotal = prevFilteredTx.reduce((sum, tx) => sum + parseFloat(tx.amount || "0"), 0);

    if (prevTotal > 0 || currentTotal > 0) {
      let pctChange = 0;
      if (prevTotal > 0) {
        pctChange = Math.round(((currentTotal - prevTotal) / prevTotal) * 100);
      } else {
        pctChange = 100; // went from 0 to positive amount
      }

      const isIncrease = pctChange > 0;
      const isDecrease = pctChange < 0;
      const absPct = Math.abs(pctChange);

      const periodLabel = resetDay > 1
        ? (locale === "id" ? "siklus lalu" : "prev. cycle")
        : (locale === "id" ? "bln lalu" : "last mo.");

      if (isIncrease) {
        if (isIncome) {
          trendColorClass = "text-emerald-400 bg-emerald-500/10 border-emerald-500/20";
        } else {
          trendColorClass = "text-rose-400 bg-rose-500/10 border-rose-500/20";
        }
        trendText = locale === "id" ? `Naik ${absPct}% vs ${periodLabel}` : `+${absPct}% vs ${periodLabel}`;
      } else if (isDecrease) {
        if (isIncome) {
          trendColorClass = "text-rose-400 bg-rose-500/10 border-rose-500/20";
        } else {
          trendColorClass = "text-emerald-400 bg-emerald-500/10 border-emerald-500/20";
        }
        trendText = locale === "id" ? `Turun ${absPct}% vs ${periodLabel}` : `-${absPct}% vs ${periodLabel}`;
      } else {
        trendColorClass = "text-zinc-400 bg-zinc-800 border-zinc-700/50";
        trendText = locale === "id" ? `Stabil vs ${periodLabel}` : `Flat vs ${periodLabel}`;
      }
    }
  }

  return (
    <BentoCard className={`flex flex-col justify-between min-h-[350px] md:min-h-[300px] ${className || ""}`}>
      <div className="space-y-4 flex-1">
        <div className="flex items-center justify-between pb-2 border-b border-white/5">
          <div className="flex flex-col gap-1 items-start">
            <span className="text-xs uppercase font-bold tracking-widest text-zinc-500">
              {isIncome ? (t("dashboard.charts.income_dist") || "Income Distribution") : (t("dashboard.charts.expense_dist") || "Expense Distribution")}
            </span>
            <span className="text-[11px] text-zinc-400 font-medium">
              {isAllTime ? (t("dashboard.filter.all_time") || "All Time") : cycle.label}
            </span>
            {trendText && (
              <span className={cn(
                "inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold border transition-all duration-300",
                trendColorClass
              )}>
                {trendText}
              </span>
            )}
          </div>
          <PieChart className={`h-4 w-4 ${isIncome ? "text-emerald-500" : "text-rose-500"}`} />
        </div>

        <div className="relative pt-6 min-h-[220px] flex items-center justify-center">
          {Object.keys(categoryTotals).length === 0 ? (
            <div className="w-full h-full flex flex-col items-center justify-center p-4">
              <EmptyState 
                icon={PieChart}
                title={t("dashboard.charts.no_expenses_title") || "No Data Yet"}
                description={t("dashboard.charts.no_expenses_desc") || `You haven't logged any ${isIncome ? 'income' : 'expenses'} yet. Track your first transaction to see the chart.`}
                action={
                  <Link 
                    href="/dashboard/transactions" 
                    className={buttonVariants({ variant: "outline", size: "sm", className: "rounded-xl border-white/10 text-zinc-300 hover:bg-white/5" })}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    {t("dashboard.quick_actions.add_transaction") || "Add Transaction"}
                  </Link>
                }
              />
            </div>
          ) : (
            <PrivacyBlur className="w-full">
              <DonutChart
                data={chartData}
                category="value"
                index="name"
                valueFormatter={valueFormatter}
                colors={colors}
                className="h-48 sm:h-56 mt-4"
                variant="donut"
                showAnimation={true}
                
              />
              <Legend
                categories={chartData.map((d) => d.name)}
                colors={colors}
                className="mt-6 flex justify-center w-full"
              />
              <table className="sr-only" aria-label={isIncome ? "Income by Category Data" : "Expense by Category Data"}>
                <thead>
                  <tr>
                    <th scope="col">Category</th>
                    <th scope="col">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {chartData.map((item, idx) => (
                    <tr key={idx}>
                      <td>{item.name}</td>
                      <td>{valueFormatter(item.value)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </PrivacyBlur>
          )}
        </div>
      </div>
    </BentoCard>
  );
}
