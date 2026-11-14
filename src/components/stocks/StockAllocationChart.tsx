"use client";

import { DonutChart } from "@tremor/react";
import { formatCurrency } from "@/lib/format";
import { PrivacyBlur } from "@/components/shared/PrivacyBlur";

interface ChartDataItem {
  name: string;
  value: number;
}

interface StockAllocationChartProps {
  chartData: ChartDataItem[];
  userCurrency: string;
}

export function StockAllocationChart({ chartData, userCurrency }: StockAllocationChartProps) {
  const valueFormatter = (number: number) => formatCurrency(number.toString(), userCurrency);

  return (
    <PrivacyBlur className="w-full h-full flex items-center justify-center">
      <DonutChart
        data={chartData}
        category="value"
        index="name"
        valueFormatter={valueFormatter}
        colors={["blue", "cyan", "indigo", "violet", "purple", "fuchsia"]}
        className="w-full h-full"
        variant="pie"
      />
    </PrivacyBlur>
  );
}
