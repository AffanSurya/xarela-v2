"use client";

import React from "react";
import { LineChart } from "@tremor/react";
import { BentoCard } from "@/components/shared/BentoCard";
import { TrendingUp } from "lucide-react";

interface Transaction {
  amount: string | number;
  type: string;
  transferFlow?: string | null;
  date: Date | string;
}

interface NetWorthChartProps {
  currentBalance: number;
  transactions?: Transaction[];
  userCurrency?: string;
}

export function NetWorthChart({ currentBalance, transactions = [], userCurrency = "IDR" }: NetWorthChartProps) {
  // Generate the last 6 months dynamically based on the current real-world date
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const now = new Date();
  
  const last6Months = Array.from({ length: 6 }).map((_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
    return {
      monthIndex: d.getMonth(),
      year: d.getFullYear(),
      name: monthNames[d.getMonth()],
    };
  });

  // Reconstruct historical balances backward using actual database transactions
  const balances = new Array(6).fill(0);
  balances[5] = currentBalance; // The current month (index 5) always matches the exact current balance

  for (let i = 5; i > 0; i--) {
    const targetMonth = last6Months[i];
    
    // Find net cash flow for this specific month
    const monthTx = transactions.filter(tx => {
      const txDate = typeof tx.date === "string" ? new Date(tx.date) : tx.date;
      return txDate.getMonth() === targetMonth.monthIndex && txDate.getFullYear() === targetMonth.year;
    });

    let netFlow = 0;
    monthTx.forEach(tx => {
      const amount = typeof tx.amount === "string" ? parseFloat(tx.amount) : tx.amount;
      if (tx.type === "INCOME") netFlow += amount;
      if (tx.type === "EXPENSE") netFlow -= amount;
    });

    // Balance at the end of the PREVIOUS month is (Current Balance - Net Flow of Current Month)
    balances[i - 1] = balances[i] - netFlow;
  }

  // Construct chart data format for Tremor
  const chartData = last6Months.map((m, idx) => ({
    Bulan: m.name,
    "Net Worth": Math.round(balances[idx]),
  }));

  const valueFormatter = (number: number) => {
    return new Intl.NumberFormat(userCurrency === "IDR" ? "id-ID" : "en-US", {
      style: "currency",
      currency: userCurrency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(number);
  };

  return (
    <BentoCard className="md:col-span-3 lg:col-span-2 min-h-[300px] flex flex-col justify-between">
      <div className="flex items-center justify-between pb-4 border-b border-white/5">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-emerald-400" />
          <span className="text-xs uppercase font-bold tracking-widest text-zinc-500">
            Net Worth Evolution
          </span>
        </div>
        <span className="text-xs font-semibold text-emerald-500/80 tracking-wide uppercase">
          Dynamic Data Sync
        </span>
      </div>

      <div className="flex-1 mt-4 relative min-h-[260px]">
        <LineChart
          className="h-72 mt-4 w-full"
          data={chartData}
          index="Bulan"
          categories={["Net Worth"]}
          colors={["emerald"]}
          valueFormatter={valueFormatter}
          yAxisWidth={150}
          showGridLines={true}
          showAnimation={true}
        />
      </div>

      <div className="flex items-center justify-between text-xs text-zinc-500 pt-2 border-t border-white/5 mt-4">
        <span>Portfolio Assets Trend</span>
        <span className="text-zinc-400 font-semibold flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
          Real-time Calculation
        </span>
      </div>
    </BentoCard>
  );
}
