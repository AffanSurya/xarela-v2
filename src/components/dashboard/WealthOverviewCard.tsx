"use client";

import React from "react";
import { BentoCard } from "@/components/shared/BentoCard";
import { formatCurrency } from "@/lib/format";
import { Wallet, Bitcoin, BarChart3, ArrowRight, TrendingUp, TrendingDown, Landmark } from "lucide-react";
import Link from "next/link";
import { PrivacyMask } from "@/components/shared/PrivacyMask";
import { useI18n } from "@/components/providers/I18nProvider";

interface StockSummary {
  totalMarketValue: number;
  totalInvestment: number;
  count: number;
}

interface MutualFundSummary {
  totalMarketValue: number;
  totalInvested: number;
  count: number;
}

interface CryptoSummary {
  totalFiatValue: number;
  count: number;
}

interface WealthOverviewCardProps {
  fiatTotal: number;
  crypto: CryptoSummary;
  stocks: StockSummary;
  mutualFunds: MutualFundSummary;
  userCurrency?: string;
}

export function WealthOverviewCard({
  fiatTotal = 0,
  crypto,
  stocks,
  mutualFunds,
  userCurrency = "IDR",
}: WealthOverviewCardProps) {
  const { t } = useI18n();

  const cryptoSafe = crypto || { totalFiatValue: 0, count: 0 };
  const stocksSafe = stocks || { totalMarketValue: 0, totalInvestment: 0, count: 0 };
  const mutualFundsSafe = mutualFunds || { totalMarketValue: 0, totalInvested: 0, count: 0 };

  const grandTotal = (fiatTotal || 0) + (cryptoSafe.totalFiatValue || 0) + (stocksSafe.totalMarketValue || 0) + (mutualFundsSafe.totalMarketValue || 0);
  
  const stockPnL = (stocksSafe.totalMarketValue || 0) - (stocksSafe.totalInvestment || 0);
  const stockPnLPct = (stocksSafe.totalInvestment || 0) > 0 ? (stockPnL / stocksSafe.totalInvestment) * 100 : 0;
  const isStockProfit = stockPnL >= 0;

  const mfPnL = (mutualFundsSafe.totalMarketValue || 0) - (mutualFundsSafe.totalInvested || 0);
  const mfPnLPct = (mutualFundsSafe.totalInvested || 0) > 0 ? (mfPnL / mutualFundsSafe.totalInvested) * 100 : 0;
  const isMfProfit = mfPnL >= 0;

  const pillars = [
    {
      label: t("dashboard.wealth_overview.fiat") || "Fiat Wallets",
      icon: <Wallet className="h-4 w-4" />,
      value: fiatTotal,
      color: "text-blue-400",
      bgColor: "bg-blue-500/10 border-blue-500/20",
      iconBg: "bg-blue-500/15",
      href: "/dashboard/wallets",
    },
    {
      label: t("dashboard.wealth_overview.crypto") || "Crypto Assets",
      icon: <Bitcoin className="h-4 w-4" />,
      value: cryptoSafe.totalFiatValue,
      color: "text-amber-400",
      bgColor: "bg-amber-500/10 border-amber-500/20",
      iconBg: "bg-amber-500/15",
      href: "/dashboard/crypto",
      badge: cryptoSafe.count > 0 ? `${cryptoSafe.count} coins` : null,
    },
    {
      label: t("dashboard.wealth_overview.stocks") || "Stock Portfolio",
      icon: <BarChart3 className="h-4 w-4" />,
      value: stocksSafe.totalMarketValue,
      color: "text-violet-400",
      bgColor: "bg-violet-500/10 border-violet-500/20",
      iconBg: "bg-violet-500/15",
      href: "/dashboard/stocks",
      badge: stocksSafe.count > 0 ? `${stocksSafe.count} tickers` : null,
      pnl: (stocksSafe.totalInvestment || 0) > 0 ? { value: stockPnL, pct: stockPnLPct, isProfit: isStockProfit } : null,
    },
    {
      label: "Reksadana",
      icon: <Landmark className="h-4 w-4" />,
      value: mutualFundsSafe.totalMarketValue,
      color: "text-teal-400",
      bgColor: "bg-teal-500/10 border-teal-500/20",
      iconBg: "bg-teal-500/15",
      href: "/dashboard/mutual-funds",
      badge: mutualFundsSafe.count > 0 ? `${mutualFundsSafe.count} produk` : null,
      pnl: (mutualFundsSafe.totalInvested || 0) > 0 ? { value: mfPnL, pct: mfPnLPct, isProfit: isMfProfit } : null,
    },
  ];

  return (
    <BentoCard className="sm:col-span-2 lg:col-span-3">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-white/5">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-emerald-500/10">
            <TrendingUp className="h-4 w-4 text-emerald-400" />
          </div>
          <div>
            <span className="text-xs uppercase font-bold tracking-widest text-zinc-500">
              {t("dashboard.wealth_overview.title") || "Wealth Overview"}
            </span>
            <p className="text-[10px] text-zinc-600 font-medium">
              {t("dashboard.wealth_overview.subtitle") || "Consolidated net worth across all asset classes"}
            </p>
          </div>
        </div>
        <div className="text-right">
          <span className="text-[10px] uppercase tracking-wider text-zinc-500 font-bold">{t("dashboard.wealth_overview.grand_total") || "Grand Total"}</span>
          <div className="text-xl sm:text-2xl font-black text-white font-mono tracking-tight">
            <PrivacyMask value={formatCurrency(grandTotal, userCurrency)} />
          </div>
        </div>
      </div>

      {/* Pillars */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-4">
        {pillars.map((pillar) => (
          <Link
            key={pillar.label}
            href={pillar.href}
            className={`group relative p-4 rounded-xl border ${pillar.bgColor} transition-all duration-300 hover:scale-[1.02] hover:shadow-lg`}
          >
            {/* Icon + Label */}
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className={`p-1.5 rounded-lg ${pillar.iconBg} ${pillar.color}`}>
                  {pillar.icon}
                </div>
                <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wide">
                  {pillar.label}
                </span>
              </div>
              <ArrowRight className="h-3.5 w-3.5 text-zinc-600 group-hover:text-zinc-300 transition-colors" />
            </div>

            {/* Value */}
            <div className={`text-lg sm:text-xl font-black font-mono tracking-tight ${pillar.color}`}>
              <PrivacyMask value={formatCurrency(pillar.value, userCurrency)} />
            </div>

            {/* Badge & PnL */}
            <div className="flex items-center gap-2 mt-1.5">
              {pillar.badge && (
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/5 text-zinc-500 font-medium">
                  {pillar.badge}
                </span>
              )}
              {pillar.pnl && (
                <span className={`text-[10px] font-bold flex items-center gap-0.5 ${pillar.pnl.isProfit ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {pillar.pnl.isProfit ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                  {pillar.pnl.isProfit ? '+' : ''}{pillar.pnl.pct.toFixed(1)}%
                </span>
              )}
            </div>
          </Link>
        ))}
      </div>
    </BentoCard>
  );
}
