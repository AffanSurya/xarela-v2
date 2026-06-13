"use client";

import React from "react";
import { DonutChart, Legend } from "@tremor/react";
import { BentoCard } from "@/components/shared/BentoCard";
import { PieChart, Plus } from "lucide-react";
import { EmptyState } from "@/components/shared/EmptyState";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { PrivacyBlur } from "@/components/shared/PrivacyBlur";
import { useI18n } from "@/components/providers/I18nProvider";

interface Transaction {
  id: string;
  type: "INCOME" | "EXPENSE" | "TRANSFER";
  transferFlow?: string | null;
  amount: string;
  categoryName: string | null;
}

interface CategoryDonutChartProps {
  transactions: Transaction[];
  type: "INCOME" | "EXPENSE";
  userCurrency?: string;
  className?: string;
}

export function CategoryDonutChart({ transactions, type, userCurrency = "IDR", className }: CategoryDonutChartProps) {
  const { t } = useI18n();
  // Filter transactions by type
  const filteredTx = transactions.filter((tx) => tx.type === type);
  
  const categoryTotals = filteredTx.reduce((acc, tx) => {
    const cat = tx.categoryName || "Uncategorized";
    acc[cat] = (acc[cat] || 0) + parseFloat(tx.amount || "0");
    return acc;
  }, {} as Record<string, number>);

  let chartData: { name: string; value: number }[] = [];
  
  if (Object.keys(categoryTotals).length === 0) {
    chartData = [
      { name: "No Data", value: 1 },
    ];
  } else {
    chartData = Object.entries(categoryTotals).map(([name, total]) => ({
      name,
      value: Math.round(total),
    }))
    .sort((a, b) => b.value - a.value);
  }

  const valueFormatter = (number: number) => {
    if (Object.keys(categoryTotals).length === 0) return "No Data";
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

  return (
    <BentoCard className={`flex flex-col justify-between min-h-[350px] md:min-h-[300px] ${className || ""}`}>
      <div className="space-y-4 flex-1">
        <div className="flex items-center justify-between pb-2 border-b border-white/5">
          <span className="text-xs uppercase font-bold tracking-widest text-zinc-500">
            {isIncome ? (t("dashboard.charts.income_dist") || "Income Distribution") : (t("dashboard.charts.expense_dist") || "Expense Distribution")}
          </span>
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
