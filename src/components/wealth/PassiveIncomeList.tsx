"use client";

import { BentoCard } from "@/components/shared/BentoCard";
import { formatCurrency } from "@/lib/format";
import { PrivacyMask } from "@/components/shared/PrivacyMask";
import { Coins, RefreshCw, HandCoins, Building2 } from "lucide-react";
import { AddPassiveIncomeModal } from "./AddPassiveIncomeModal";
import { useI18n } from "@/components/providers/I18nProvider";

interface IncomeData {
  id: string;
  assetName: string;
  type: string;
  amount: string;
  currency: string;
  status: string;
  date: Date;
}

const statusMap: Record<string, { label: string, color: string }> = {
  "PAID_TO_WALLET": { label: "Cash", color: "text-emerald-400 bg-emerald-400/10 border-emerald-400/20" },
  "REINVESTED": { label: "Reinvested", color: "text-blue-400 bg-blue-400/10 border-blue-400/20" },
  "HELD_IN_BROKER": { label: "Broker", color: "text-amber-400 bg-amber-400/10 border-amber-400/20" },
};

const typeIconMap: Record<string, React.ElementType> = {
  "DIVIDEND": Building2,
  "STAKING": RefreshCw,
  "INTEREST": HandCoins,
  "OTHER": Coins,
};

export function PassiveIncomeList({ data, userCurrency }: { data: IncomeData[], userCurrency: string }) {
  const { t } = useI18n();
  return (
    <BentoCard className="flex flex-col h-full min-h-[400px]">
      <div className="flex items-start justify-between mb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Coins className="h-4 w-4 text-amber-400" />
            <h3 className="font-bold text-zinc-100">{t("dashboard.wealth.passive_income") || "Passive Income"}</h3>
          </div>
          <p className="text-xs text-zinc-400">{t("dashboard.wealth.passive_desc") || "Dividends, Staking, & Interest."}</p>
        </div>
        <AddPassiveIncomeModal />
      </div>

      {data.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center p-6 border border-dashed border-white/10 rounded-xl bg-white/5">
          <p className="text-sm font-semibold text-zinc-300">{t("dashboard.wealth.no_income") || "No Income Logged"}</p>
          <p className="text-xs text-zinc-500 mt-1">{t("dashboard.wealth.no_income_desc") || "Start tracking your passive cashflow."}</p>
        </div>
      ) : (
        <div className="flex-1 space-y-3 mt-2 overflow-y-auto pr-1">
          {data.map((item) => {
            const Icon = typeIconMap[item.type] || Coins;
            const status = statusMap[item.status] || { label: item.status, color: "text-zinc-400 bg-zinc-800" };

            return (
              <div key={item.id} className="flex items-center justify-between p-3 rounded-xl border border-white/5 bg-black/20 hover:bg-white/5 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 rounded-full bg-amber-500/10 flex items-center justify-center">
                    <Icon className="h-4 w-4 text-amber-500" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-zinc-100 leading-tight">{item.assetName}</p>
                    <p className="text-xs text-zinc-500">{new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(item.date))}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-emerald-400">
                    <PrivacyMask value={`+${formatCurrency(Number(item.amount), item.currency)}`} />
                  </p>
                  <span className={`inline-block mt-1 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase border ${status.color}`}>
                    {status.label}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </BentoCard>
  );
}
