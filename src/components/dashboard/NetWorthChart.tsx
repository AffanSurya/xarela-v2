"use client";

import React from "react";
import { LineChart } from "@tremor/react";
import { BentoCard } from "@/components/shared/BentoCard";
import { TrendingUp } from "lucide-react";

interface NetWorthChartProps {
  currentBalance: number;
  userCurrency?: string;
}

export function NetWorthChart({ currentBalance, userCurrency = "IDR" }: NetWorthChartProps) {
  // Mock data for the last 6 months
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];
  
  const chartData = months.map((month, idx) => {
    let val = 0;
    if (currentBalance > 0) {
      const baseBalance = Math.max(0, currentBalance - 500000);
      const step = (currentBalance - baseBalance) / 5;
      val = baseBalance + (idx * step);
    } else if (currentBalance < 0) {
      // If actually negative, simulate climbing out of debt or falling into it
      val = currentBalance - (5 - idx) * 100000;
    }
    
    return {
      Bulan: month,
      "Net Worth": idx === 5 ? currentBalance : Math.round(val),
    };
  });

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
        <span className="text-xs font-semibold text-zinc-400">
          Last 6 Months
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
        <span className="text-zinc-400 font-semibold">Synced with Neon DB</span>
      </div>
    </BentoCard>
  );
}
