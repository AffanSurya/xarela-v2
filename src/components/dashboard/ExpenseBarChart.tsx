"use client";

import React from "react";
import { BarChart } from "@tremor/react";
import { BentoCard } from "@/components/shared/BentoCard";
import { Percent } from "lucide-react";

interface Transaction {
  id: string;
  type: "INCOME" | "EXPENSE" | "TRANSFER";
  amount: string;
  categoryName: string | null;
}

interface ExpenseBarChartProps {
  transactions: Transaction[];
}

export function ExpenseBarChart({ transactions }: ExpenseBarChartProps) {
  // Filter and group expenses by category name
  const expenses = transactions.filter((t) => t.type === "EXPENSE");

  let chartData: { Kategori: string; Nominal: number }[] = [];

  if (expenses.length === 0) {
    // Default mock data to keep the visual aesthetics beautiful for new accounts
    chartData = [
      { Kategori: "Langganan", Nominal: 150000 },
      { Kategori: "Makanan", Nominal: 450000 },
      { Kategori: "Investasi", Nominal: 350000 },
      { Kategori: "Lainnya", Nominal: 120000 },
    ];
  } else {
    // Dynamically aggregate from the transactions ledger
    const categoryTotals: Record<string, number> = {};
    expenses.forEach((tx) => {
      const cat = tx.categoryName || "Lainnya";
      const amt = parseFloat(tx.amount || "0");
      categoryTotals[cat] = (categoryTotals[cat] || 0) + amt;
    });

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
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(number);
  };

  return (
    <BentoCard className="md:col-span-3 lg:col-span-2 flex flex-col justify-between min-h-[300px]">
      <div className="space-y-4 flex-1">
        <div className="flex items-center justify-between pb-2 border-b border-white/5">
          <span className="text-xs uppercase font-bold tracking-widest text-zinc-500">
            Monthly Expenses
          </span>
          <Percent className="h-4 w-4 text-rose-500" />
        </div>

        <div className="relative pt-2 min-h-[220px] flex items-center justify-center">
          <BarChart
            className="h-60 mt-4 w-full"
            data={chartData}
            index="Kategori"
            categories={["Nominal"]}
            colors={["rose"]}
            valueFormatter={valueFormatter}
            yAxisWidth={100}
            showGridLines={true}
            showAnimation={true}
          />
        </div>
      </div>

      <div className="bg-rose-950/20 border border-rose-900/20 rounded-xl p-3 mt-4">
        <p className="text-[11px] text-rose-400 font-medium leading-normal">
          Warning: Subscriptions charge auto-pay rollovers will increment recurring ledger expenses dynamically.
        </p>
      </div>
    </BentoCard>
  );
}
