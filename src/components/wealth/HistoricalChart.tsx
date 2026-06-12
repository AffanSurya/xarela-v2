"use client";

import { BentoCard } from "@/components/shared/BentoCard";
import { AreaChart } from "@tremor/react";
import { TrendingUp, Info, Camera } from "lucide-react";
import { Button } from "@/components/ui/button";
import { captureSnapshotAction } from "@/actions/wealth";
import { useTransition } from "react";
import { EmptyState } from "@/components/shared/EmptyState";
import { PrivacyBlur } from "@/components/shared/PrivacyBlur";

interface HistoryData {
  id: string;
  date: Date;
  grandTotal: string;
}

export function HistoricalChart({ data, userCurrency }: { data: HistoryData[], userCurrency: string }) {
  const [isPending, startTransition] = useTransition();

  const chartData = data.map((d) => ({
    date: new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(new Date(d.date)),
    "Net Worth": Number(d.grandTotal),
  }));

  const valueFormatter = (number: number) => {
    return new Intl.NumberFormat("id-ID", {
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(number);
  };

  return (
    <BentoCard className="flex flex-col h-full min-h-[400px]">
      <div className="space-y-1 mb-4">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-emerald-400" />
          <h3 className="font-bold text-zinc-100">Net Worth Trajectory</h3>
        </div>
        <p className="text-xs text-zinc-400">Historical snapshot of your total wealth over time.</p>
      </div>

      {chartData.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center h-full min-h-[250px]">
          <EmptyState 
            icon={Info}
            title="No Historical Data Yet"
            description="Your net worth snapshot is captured automatically every midnight."
            action={
              <Button 
                variant="outline" 
                size="sm" 
                disabled={isPending}
                onClick={() => startTransition(async () => { await captureSnapshotAction(); })}
                className="rounded-xl border-white/10 text-zinc-300 hover:bg-white/5 cursor-pointer"
              >
                <Camera className="h-4 w-4 mr-2" />
                {isPending ? "Capturing..." : "Capture Snapshot Now"}
              </Button>
            }
          />
        </div>
      ) : (
        <div className="flex-1 mt-4">
          <div className="flex justify-end mb-2">
            <Button 
              variant="ghost" 
              size="sm" 
              disabled={isPending}
              onClick={() => startTransition(async () => { await captureSnapshotAction(); })}
              className="rounded-xl text-zinc-400 hover:text-zinc-100 hover:bg-white/5 text-xs h-8"
            >
              <Camera className="h-3 w-3 mr-1" />
              {isPending ? "Capturing..." : "Update Snapshot"}
            </Button>
          </div>
          <PrivacyBlur className="w-full mt-4">
            <AreaChart
            data={chartData}
            index="date"
            categories={["Net Worth"]}
            colors={["emerald"]}
            valueFormatter={valueFormatter}
            yAxisWidth={60}
            className="h-72 mt-4"
            showAnimation={true}
            curveType="monotone"
          />
          <table className="sr-only" aria-label="Historical Net Worth Data">
            <thead>
              <tr>
                <th scope="col">Date</th>
                <th scope="col">Net Worth</th>
              </tr>
            </thead>
            <tbody>
              {chartData.map((item, idx) => (
                <tr key={idx}>
                  <td>{item.date}</td>
                  <td>{valueFormatter(item["Net Worth"])}</td>
                </tr>
              ))}
            </tbody>
            </table>
          </PrivacyBlur>
        </div>
      )}
    </BentoCard>
  );
}
