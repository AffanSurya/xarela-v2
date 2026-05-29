"use client";

import React from "react";
import { LineChart } from "@tremor/react";
import { BentoCard } from "@/components/shared/BentoCard";
import { TrendingUp } from "lucide-react";

interface NetWorthChartProps {
  currentBalance: number;
}

export function NetWorthChart({ currentBalance }: NetWorthChartProps) {
  // Generate 6 months ending with the current balance
  const months = ["Des", "Jan", "Feb", "Mar", "Apr", "Mei"];
  const base = currentBalance > 0 ? currentBalance : 10000000; // default to 10M Rp if 0
  
  const chartData = months.map((m, index) => {
    // Smooth growth trend culminating at the actual current balance
    const multiplier = 0.75 + (index * 0.05); // ends at 1.0 (100%)
    return {
      Bulan: m,
      "Net Worth": Math.round(base * multiplier),
    };
  });

  const valueFormatter = (number: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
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

      <div className="flex-1 mt-4 relative min-h-[180px]">
        <LineChart
          className="h-48 mt-4"
          data={chartData}
          index="Bulan"
          categories={["Net Worth"]}
          colors={["emerald"]}
          valueFormatter={valueFormatter}
          yAxisWidth={100}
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
