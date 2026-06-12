"use client";

import { DonutChart } from "@tremor/react";
import { formatCurrency } from "@/lib/format";
import { PrivacyBlur } from "@/components/shared/PrivacyBlur";

interface CryptoChartProps {
  data: { name: string; value: number }[];
  userCurrency: string;
}

export function CryptoChart({ data, userCurrency }: CryptoChartProps) {
  const valueFormatter = (val: number) => formatCurrency(val.toString(), userCurrency);

  return (
    <PrivacyBlur className="relative w-full">
      <DonutChart
        data={data}
        category="value"
        index="name"
        colors={["emerald", "blue", "violet", "rose", "cyan", "amber"]}
        className="h-40"
        showAnimation
        valueFormatter={valueFormatter}
      />
      <table className="sr-only" aria-label="Crypto Assets Distribution">
        <thead>
          <tr>
            <th scope="col">Crypto Asset</th>
            <th scope="col">Value</th>
          </tr>
        </thead>
        <tbody>
          {data.map((item, idx) => (
            <tr key={idx}>
              <td>{item.name}</td>
              <td>{valueFormatter(item.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </PrivacyBlur>
  );
}
