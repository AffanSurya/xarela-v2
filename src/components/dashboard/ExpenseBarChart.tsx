"use client";

import React from "react";
import { BarChart } from "@tremor/react";
import { BentoCard } from "@/components/shared/BentoCard";
import { Percent, Plus, Receipt } from "lucide-react";
import { EmptyState } from "@/components/shared/EmptyState";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { PrivacyBlur } from "@/components/shared/PrivacyBlur";
import { useI18n } from "@/components/providers/I18nProvider";
import { getBillingCycleForMonthYear, getCurrentBillingCycle } from "@/lib/date-cycle";

interface Transaction {
  id: string;
  type: "INCOME" | "EXPENSE" | "TRANSFER";
  amount: string;
  categoryName: string | null;
  transferFlow?: string | null;
}

interface ExpenseBarChartProps {
  transactions: Transaction[];
  userCurrency?: string;
  month?: number;
  year?: number;
  resetDay?: number;
}

export function ExpenseBarChart({
  transactions,
  userCurrency = "IDR",
  month,
  year,
  resetDay = 1,
}: ExpenseBarChartProps) {
  const { t, locale } = useI18n();
  // Filter and group expenses by category name
  const expenses = transactions.filter((tx) => tx.type === "EXPENSE");

  const isAllTime = month === 0 && year === 0;
  const cycle = (month && year)
    ? getBillingCycleForMonthYear(month, year, resetDay, locale as "id" | "en")
    : getCurrentBillingCycle(resetDay, locale as "id" | "en");
  
  const categoryTotals = expenses.reduce((acc, tx) => {
    const cat = tx.categoryName || "Uncategorized";
    acc[cat] = (acc[cat] || 0) + parseFloat(tx.amount || "0");
    return acc;
  }, {} as Record<string, number>);

  let chartData: { Kategori: string; Nominal: number }[] = [];
  
  if (Object.keys(categoryTotals).length === 0) {
    chartData = [
      { Kategori: " ", Nominal: 0 },
      { Kategori: "No Data", Nominal: 0 },
      { Kategori: "  ", Nominal: 0 },
    ];
  } else {
    chartData = Object.entries(categoryTotals).map(([name, total]) => ({
      Kategori: name,
      Nominal: Math.round(total),
    }))
    .sort((a, b) => b.Nominal - a.Nominal)
    .slice(0, 5); // top 5 expenses

    // Pad the data so bars don't become excessively wide when there's only 1 or 2 categories
    if (chartData.length === 1) {
      chartData.unshift({ Kategori: " ", Nominal: 0 });
      chartData.push({ Kategori: "  ", Nominal: 0 });
    } else if (chartData.length === 2) {
      chartData.push({ Kategori: " ", Nominal: 0 });
    }
  }

  const valueFormatter = (number: number) => {
    return new Intl.NumberFormat(userCurrency === "IDR" ? "id-ID" : "en-US", {
      style: "currency",
      currency: userCurrency,
      notation: "compact",
      minimumFractionDigits: 0,
      maximumFractionDigits: 1,
    }).format(number);
  };

  return (
    <BentoCard className="sm:col-span-2 lg:col-span-3 flex flex-col justify-between min-h-[300px]">
      <div className="space-y-4 flex-1">
        <div className="flex items-center justify-between pb-2 border-b border-white/5">
          <div className="flex flex-col gap-0.5">
            <span className="text-xs uppercase font-bold tracking-widest text-zinc-500">
              {t("dashboard.charts.top_expenses") || "Top Expenses"}
            </span>
            <span className="text-[11px] text-zinc-400 font-medium">
              {isAllTime ? (t("dashboard.filter.all_time") || "All Time") : cycle.label}
            </span>
          </div>
          <Percent className="h-4 w-4 text-rose-500" />
        </div>

        <div className="relative pt-2 min-h-[260px] flex items-center justify-center">
          {expenses.length === 0 ? (
            <div className="w-full h-full flex flex-col items-center justify-center p-4">
              <EmptyState 
                icon={Receipt}
                title={t("dashboard.charts.no_expenses_title") || "No Expenses Logged"}
                description={t("dashboard.charts.no_expenses_desc") || "Your expense trend will appear here once you log your first expense transaction."}
                action={
                  <Link 
                    href="/dashboard/transactions" 
                    className={buttonVariants({ variant: "outline", size: "sm", className: "rounded-xl border-white/10 text-zinc-300 hover:bg-white/5" })}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    {t("dashboard.quick_actions.add_transaction") || "Add Expense"}
                  </Link>
                }
              />
            </div>
          ) : (
            <PrivacyBlur className="w-full">
              <BarChart
                className="h-72 mt-4 w-full"
                data={chartData}
                index="Kategori"
                categories={["Nominal"]}
                colors={["rose"]}
                valueFormatter={valueFormatter}
                yAxisWidth={80}
                showGridLines={true}
                showAnimation={true}
              />
              <table className="sr-only" aria-label="Top Expenses Data">
                <thead>
                  <tr>
                    <th scope="col">Category</th>
                    <th scope="col">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {chartData
                    .filter((item) => item.Kategori.trim() !== "" && item.Nominal > 0)
                    .map((item, idx) => (
                      <tr key={idx}>
                        <td>{item.Kategori}</td>
                        <td>{valueFormatter(item.Nominal)}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </PrivacyBlur>
          )}
        </div>
      </div>

      <div className="bg-rose-950/40 border border-rose-500/20 rounded-xl p-3 mt-4">
        <p className="text-[11px] text-rose-300 font-medium leading-normal">
          {t("dashboard.charts.warning_sub") || "Warning: Subscriptions charge auto-pay rollovers will increment recurring ledger expenses dynamically."}
        </p>
      </div>
    </BentoCard>
  );
}
