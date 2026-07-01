"use client";

import { DonutChart } from "@tremor/react";
import { formatCurrency } from "@/lib/format";

interface ChartDataItem {
  name: string;
  value: number;
}

interface MutualFundAllocationChartProps {
  chartData: ChartDataItem[];
  chartColors: string[];
  userCurrency: string;
}

export function MutualFundAllocationChart({ chartData, chartColors, userCurrency }: MutualFundAllocationChartProps) {
  const valueFormatter = (number: number) => formatCurrency(number.toString(), userCurrency);

  return (
    <DonutChart
      data={chartData}
      category="value"
      index="name"
      valueFormatter={valueFormatter}
      colors={chartColors}
      className="w-full h-full"
      variant="pie"
    />
  );
}
