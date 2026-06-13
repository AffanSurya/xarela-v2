"use client";

import { DonutChart } from "@tremor/react";
import { formatCurrency } from "@/lib/format";
import { PrivacyBlur } from "@/components/shared/PrivacyBlur";
import { useI18n } from "@/components/providers/I18nProvider";

interface CryptoChartProps {
  data: { name: string; value: number }[];
  userCurrency: string;
}

export function CryptoChart({ data, userCurrency }: CryptoChartProps) {
  const { t } = useI18n();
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
      <table className="sr-only" aria-label={t("dashboard.wealth.crypto_distribution") || "Crypto Assets Distribution"}>
        <thead>
          <tr>
            <th scope="col">{t("dashboard.wealth.crypto_asset") || "Crypto Asset"}</th>
            <th scope="col">{t("dashboard.wealth.value") || "Value"}</th>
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
