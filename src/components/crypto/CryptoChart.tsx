"use client";

import { DonutChart } from "@tremor/react";
import { formatCurrency } from "@/lib/format";

interface CryptoChartProps {
  data: { name: string; value: number }[];
  userCurrency: string;
}

export function CryptoChart({ data, userCurrency }: CryptoChartProps) {
  return (
    <DonutChart
      data={data}
      category="value"
      index="name"
      colors={["emerald", "blue", "violet", "rose", "cyan", "amber"]}
      className="h-40"
      showAnimation
      valueFormatter={(val) => formatCurrency(val.toString(), userCurrency)}
    />
  );
}
