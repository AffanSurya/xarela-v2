"use client";

import { useTransition } from "react";
import { Bell, Trash2, TrendingUp, TrendingDown, CheckCircle2, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import { deletePriceAlertAction } from "@/actions/alerts";
import { BentoCard } from "@/components/shared/BentoCard";
import { CreatePriceAlertModal } from "./CreatePriceAlertModal";

interface AlertItem {
  id: string;
  assetType: "CRYPTO" | "STOCK";
  symbol: string;
  targetPrice: string;
  condition: "ABOVE" | "BELOW";
  isActive: boolean;
  triggeredAt: Date | null;
}

interface PriceAlertListProps {
  alerts: AlertItem[];
  assetType: "CRYPTO" | "STOCK";
}

export function PriceAlertList({ alerts, assetType }: PriceAlertListProps) {
  const [isPending, startTransition] = useTransition();

  const handleDelete = (id: string) => {
    startTransition(async () => {
      await deletePriceAlertAction(id, assetType);
    });
  };

  const activeAlerts = alerts.filter(a => a.isActive);
  const triggeredAlerts = alerts.filter(a => !a.isActive).slice(0, 5); // show recent 5

  return (
    <BentoCard className="flex flex-col h-full bg-zinc-900/50">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Bell className="h-5 w-5 text-indigo-400" />
            Price Alerts
          </h2>
          <p className="text-xs text-zinc-500 mt-1">Get email notifications on target hits.</p>
        </div>
        <CreatePriceAlertModal assetType={assetType} />
      </div>

      {alerts.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center p-6 border border-dashed border-white/5 rounded-xl bg-black/20">
          <div className="p-3 bg-zinc-900 rounded-full mb-3 border border-white/5">
            <Target className="h-6 w-6 text-zinc-500" />
          </div>
          <p className="text-sm font-bold text-zinc-300">No active alerts</p>
          <p className="text-xs text-zinc-500 mt-1">Set a price target to take profit or analyze.</p>
        </div>
      ) : (
        <div className="space-y-4 overflow-y-auto max-h-[400px]">
          {activeAlerts.map(alert => (
            <div key={alert.id} className="flex items-center justify-between p-3 rounded-xl bg-zinc-950 border border-white/5">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-lg ${alert.condition === "ABOVE" ? "bg-emerald-500/10 text-emerald-400" : "bg-rose-500/10 text-rose-400"}`}>
                  {alert.condition === "ABOVE" ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
                </div>
                <div>
                  <div className="font-bold text-zinc-200 font-mono">{alert.symbol}</div>
                  <div className="text-xs text-zinc-500 flex items-center gap-1">
                    Waiting to {alert.condition === "ABOVE" ? "rise above" : "drop below"} 
                    <span className="font-mono text-zinc-300 font-medium">${Number(alert.targetPrice).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 8 })}</span>
                  </div>
                </div>
              </div>
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={() => handleDelete(alert.id)}
                disabled={isPending}
                className="h-8 w-8 text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}

          {triggeredAlerts.length > 0 && (
            <div className="pt-4 mt-4 border-t border-white/5">
              <h3 className="text-xs font-semibold text-zinc-500 mb-3 uppercase tracking-wider">Recently Triggered</h3>
              <div className="space-y-2">
                {triggeredAlerts.map(alert => (
                  <div key={alert.id} className="flex items-center justify-between p-2 rounded-lg bg-black/20 border border-white/5 opacity-60 hover:opacity-100 transition-opacity">
                    <div className="flex items-center gap-3">
                      <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                      <div>
                        <div className="text-sm font-bold text-zinc-400 font-mono">{alert.symbol}</div>
                        <div className="text-[10px] text-zinc-500">
                          Target ${Number(alert.targetPrice).toLocaleString()} hit
                        </div>
                      </div>
                    </div>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      onClick={() => handleDelete(alert.id)}
                      disabled={isPending}
                      className="h-6 w-6 text-zinc-600 hover:text-rose-400 hover:bg-rose-500/10"
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </BentoCard>
  );
}
