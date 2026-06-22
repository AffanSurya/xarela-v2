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
  const valueFormatter = (val: number) => {
    if (val >= 1000000) {
      return new Intl.NumberFormat(userCurrency === "IDR" ? "id-ID" : "en-US", {
        style: "currency",
        currency: userCurrency,
        notation: "compact",
        maximumFractionDigits: 2,
      }).format(val);
    }
    return formatCurrency(val.toString(), userCurrency);
  };

  const sortedData = [...data].sort((a, b) => b.value - a.value);
  const top5 = sortedData.slice(0, 5);
  const others = sortedData.slice(5);

  const finalData = [...top5];
  if (others.length > 0) {
    const othersValue = others.reduce((acc, curr) => acc + curr.value, 0);
    if (othersValue > 0) {
      finalData.push({
        name: t("dashboard.wealth.others") || "Others",
        value: othersValue,
      });
    }
  }

  return (
    <PrivacyBlur className="relative w-full">
      <DonutChart
        data={finalData}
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
          {finalData.map((item, idx) => (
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
