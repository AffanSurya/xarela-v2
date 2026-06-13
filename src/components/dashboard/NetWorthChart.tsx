"use client";

import React, { useState, useMemo } from "react";
import { LineChart } from "@tremor/react";
import { BentoCard } from "@/components/shared/BentoCard";
import { TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { PrivacyBlur } from "@/components/shared/PrivacyBlur";
import { useI18n } from "@/components/providers/I18nProvider";

interface HistoricalData {
  id: string;
  date: Date | string;
  grandTotal: string | number;
}

interface NetWorthChartProps {
  currentBalance: number;
  historicalData?: HistoricalData[];
  userCurrency?: string;
}

type TimeRange = "1W" | "1M" | "6M" | "1Y" | "ALL";

export function NetWorthChart({ currentBalance, historicalData = [], userCurrency = "IDR" }: NetWorthChartProps) {
  const { t } = useI18n();
  const [timeRange, setTimeRange] = useState<TimeRange>("1M");

  const chartData = useMemo(() => {
    const now = new Date();
    let cutoffDate = new Date();

    switch (timeRange) {
      case "1W":
        cutoffDate.setDate(now.getDate() - 7);
        break;
      case "1M":
        cutoffDate.setMonth(now.getMonth() - 1);
        break;
      case "6M":
        cutoffDate.setMonth(now.getMonth() - 6);
        break;
      case "1Y":
        cutoffDate.setFullYear(now.getFullYear() - 1);
        break;
      case "ALL":
        cutoffDate = new Date(0); // Beginning of time
        break;
    }

    // Convert dates to Date objects and filter
    let filteredData = historicalData
      .map(d => ({
        ...d,
        parsedDate: new Date(d.date),
        grandTotal: Number(d.grandTotal)
      }))
      .filter(d => d.parsedDate >= cutoffDate)
      .sort((a, b) => a.parsedDate.getTime() - b.parsedDate.getTime());

    // If we have no historical data (e.g. brand new user), just plot today's balance
    if (filteredData.length === 0) {
      filteredData = [
        {
          id: "fake-1",
          date: new Date(),
          parsedDate: new Date(),
          grandTotal: currentBalance
        }
      ];
    } else {
      // Append today's actual current balance as the last data point if the last snapshot wasn't exactly right now
      const lastDataDate = filteredData[filteredData.length - 1].parsedDate;
      if (
        lastDataDate.getDate() !== now.getDate() || 
        lastDataDate.getMonth() !== now.getMonth() || 
        lastDataDate.getFullYear() !== now.getFullYear()
      ) {
        filteredData.push({
          id: "today",
          date: now,
          parsedDate: now,
          grandTotal: currentBalance
        });
      } else {
        // If there's already a point for today, just update it to the exact current balance
        // because the user might have made transactions since the snapshot was captured.
        filteredData[filteredData.length - 1].grandTotal = currentBalance;
      }
    }

    // Add a flat starting point if there's only 1 point, so Tremor can draw a line
    if (filteredData.length === 1) {
      const past = new Date(filteredData[0].parsedDate);
      if (timeRange === "1W") past.setDate(past.getDate() - 7);
      else if (timeRange === "1M") past.setMonth(past.getMonth() - 1);
      else past.setMonth(past.getMonth() - 6);
      
      filteredData.unshift({
        id: "fake-start",
        date: past,
        parsedDate: past,
        grandTotal: filteredData[0].grandTotal
      });
    }

    // Format for Tremor
    return filteredData.map(d => {
      let label = "";
      if (timeRange === "1W" || timeRange === "1M") {
        label = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(d.parsedDate);
      } else {
        label = new Intl.DateTimeFormat("en-US", { month: "short", year: "2-digit" }).format(d.parsedDate);
      }

      return {
        Tanggal: label,
        "Net Worth": Math.round(d.grandTotal),
      };
    });
  }, [historicalData, currentBalance, timeRange]);

  const valueFormatter = (number: number) => {
    return new Intl.NumberFormat(userCurrency === "IDR" ? "id-ID" : "en-US", {
      style: "currency",
      currency: userCurrency,
      notation: "compact",
      minimumFractionDigits: 0,
      maximumFractionDigits: 1,
    }).format(number);
  };

  const ranges: TimeRange[] = ["1W", "1M", "6M", "1Y", "ALL"];

  return (
    <BentoCard className="sm:col-span-2 lg:col-span-3 min-h-[300px] flex flex-col justify-between">
      <div className="flex items-center justify-between pb-4 border-b border-white/5">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-emerald-400" />
          <span className="text-xs uppercase font-bold tracking-widest text-zinc-500">
            {t("dashboard.charts.net_worth") || "Net Worth Evolution"}
          </span>
        </div>
        
        {/* Time Range Filter Buttons */}
        <div className="flex bg-zinc-900/50 rounded-lg p-1 border border-white/5">
          {ranges.map((range) => (
            <button
              key={range}
              onClick={() => setTimeRange(range)}
              className={cn(
                "text-[10px] px-2.5 py-1 rounded-md font-medium transition-all duration-200",
                timeRange === range 
                  ? "bg-zinc-800 text-zinc-100 shadow-sm" 
                  : "text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/50"
              )}
            >
              {range}
            </button>
          ))}
        </div>
      </div>

      <PrivacyBlur className="flex-1 mt-4 relative min-h-[260px]">
        <LineChart
          className="h-72 mt-4 w-full"
          data={chartData}
          index="Tanggal"
          categories={["Net Worth"]}
          colors={["emerald"]}
          valueFormatter={valueFormatter}
          yAxisWidth={80}
          showGridLines={true}
          showAnimation={true}
          curveType="monotone"
        />
        <table className="sr-only" aria-label={`Net Worth Evolution Data for ${timeRange} range`}>
          <thead>
            <tr>
              <th scope="col">Date</th>
              <th scope="col">Net Worth</th>
            </tr>
          </thead>
          <tbody>
            {chartData.map((item, idx) => (
              <tr key={idx}>
                <td>{item.Tanggal}</td>
                <td>{valueFormatter(item["Net Worth"])}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </PrivacyBlur>

      <div className="flex items-center justify-between text-xs text-zinc-500 pt-2 border-t border-white/5 mt-4">
        <span>{t("dashboard.charts.portfolio_trend") || "Portfolio Assets Trend"}</span>
        <span className="text-zinc-400 font-semibold flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
          {t("dashboard.charts.real_time") || "Real-time Calculation"}
        </span>
      </div>
    </BentoCard>
  );
}
