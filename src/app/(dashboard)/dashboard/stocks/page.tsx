import { auth } from "@/auth";
import { db } from "@/db";
import { stockAssets, priceAlerts, wallets } from "@/db/schema";
import { eq, and, desc } from "drizzle-orm";
import { redirect } from "next/navigation";
import { AddStockModal } from "@/components/stocks/AddStockModal";
import { DividendModal } from "@/components/stocks/DividendModal";
import { SyncStockButton } from "@/components/stocks/SyncStockButton";
import { RemoveStockButton } from "@/components/stocks/RemoveStockButton";
import { StockTransactionModal } from "@/components/stocks/StockTransactionModal";
import { PriceAlertList } from "@/components/wealth/PriceAlertList";
import { BentoCard } from "@/components/shared/BentoCard";
import { DonutChart } from "@tremor/react";
import { formatCurrency } from "@/lib/format";
import { TrendingUp, TrendingDown, Briefcase } from "lucide-react";
import { getDictionary } from "@/lib/i18n";
import { PrivacyMask } from "@/components/shared/PrivacyMask";

export const dynamic = "force-dynamic";

export default async function StocksPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/api/auth/signin");

  const userCurrency = session.user.currency || "IDR";
  const locale = (session.user.language as "en" | "id") || "en";
  const dict = await getDictionary(locale);

  const [assets, userAlerts, userWallets] = await Promise.all([
    db.select().from(stockAssets).where(eq(stockAssets.userId, session.user.id)),
    db.select()
      .from(priceAlerts)
      .where(and(eq(priceAlerts.userId, session.user.id), eq(priceAlerts.assetType, "STOCK")))
      .orderBy(desc(priceAlerts.createdAt)),
    db.select({
      id: wallets.id,
      name: wallets.name,
      balance: wallets.balance,
      currency: wallets.currency,
    }).from(wallets).where(eq(wallets.userId, session.user.id))
  ]);

  let totalInvestment = 0;
  let totalMarketValue = 0;

  for (const asset of assets) {
    const shares = Number(asset.shares);
    const avgPrice = Number(asset.averageBuyPrice);
    const curPrice = Number(asset.currentPrice);
    
    totalInvestment += shares * avgPrice;
    totalMarketValue += shares * curPrice;
  }

  const totalPnL = totalMarketValue - totalInvestment;
  const totalPnLPercentage = totalInvestment > 0 ? (totalPnL / totalInvestment) * 100 : 0;
  const isProfit = totalPnL >= 0;

  const chartData = assets.map(asset => ({
    name: asset.ticker,
    value: Number(asset.shares) * Number(asset.currentPrice)
  })).sort((a, b) => b.value - a.value);
  
  const valueFormatter = (number: number) => formatCurrency(number.toString(), userCurrency);

  return (
    <div className="space-y-8 p-6 md:p-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-zinc-100">
            {dict.dashboard?.wealth?.stock_portfolio || "Stock Portfolio"}
          </h1>
          <p className="text-zinc-500 text-sm mt-1">
            {dict.dashboard?.wealth?.stock_desc || "Track your manual stock assets with auto-sync market prices."}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <SyncStockButton />
          <AddStockModal wallets={userWallets} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <BentoCard className="p-6 col-span-1 lg:col-span-2 flex flex-col justify-center border-white/5 bg-zinc-950/50">
          <h2 className="text-sm font-medium text-zinc-400 mb-2">{dict.dashboard?.wealth?.total_market_value || "Total Market Value"}</h2>
          <div className="flex items-end gap-4">
            <div className="text-4xl md:text-5xl font-black text-white tracking-tight">
              <PrivacyMask value={formatCurrency(totalMarketValue.toString(), userCurrency)} />
            </div>
            {totalInvestment > 0 && (
              <div className={`flex items-center gap-1 text-sm font-bold mb-1.5 ${isProfit ? 'text-emerald-500' : 'text-rose-500'}`}>
                {isProfit ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                <span>{isProfit ? '+' : ''}<PrivacyMask value={`${formatCurrency(Math.abs(totalPnL).toString(), userCurrency)} (${Math.abs(totalPnLPercentage).toFixed(2)}%)`} /></span>
              </div>
            )}
          </div>
          <p className="text-sm text-zinc-500 mt-2">
            {dict.dashboard?.wealth?.total_investment || "Total Investment:"} <PrivacyMask value={formatCurrency(totalInvestment.toString(), userCurrency)} />
          </p>
        </BentoCard>

        <BentoCard className="p-6 border-white/5 bg-zinc-950/50 flex flex-col justify-center items-center">
          <h3 className="text-sm font-medium text-zinc-400 mb-4">{dict.dashboard?.wealth?.total_assets || "Total Assets"}</h3>
          <div className="text-4xl font-black text-blue-500">
            {assets.length}
          </div>
          <p className="text-sm text-zinc-500 mt-2">{dict.dashboard?.wealth?.tracked_companies || "Tracked Companies"}</p>
        </BentoCard>

        <BentoCard className="p-6 border-white/5 bg-zinc-950/50 flex flex-col justify-center lg:col-span-3">
          <h3 className="text-sm font-medium text-zinc-400 mb-6">ALOKASI ASET SAHAM</h3>
          {chartData.length > 0 ? (
            <div className="flex items-center justify-center h-52">
              <DonutChart
                data={chartData}
                category="value"
                index="name"
                valueFormatter={valueFormatter}
                colors={["blue", "cyan", "indigo", "violet", "purple", "fuchsia"]}
                className="w-full h-full"
                variant="pie"
              />
            </div>
          ) : (
            <div className="h-52 flex items-center justify-center text-sm text-zinc-600">
              Belum ada data alokasi
            </div>
          )}
        </BentoCard>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <BentoCard className="flex flex-col p-0 overflow-hidden border-white/5 lg:col-span-2">
          <div className="p-6 border-b border-white/5 bg-zinc-950/50 flex items-center gap-3">
            <Briefcase className="h-5 w-5 text-zinc-400" />
            <h2 className="text-lg font-bold text-zinc-100">{dict.dashboard?.wealth?.holdings || "Holdings"}</h2>
          </div>

          <div className="divide-y divide-white/5">
            {assets.map((asset) => {
              const shares = Number(asset.shares);
              const lots = shares / 100;
              const avg = Number(asset.averageBuyPrice);
              const cur = Number(asset.currentPrice);
              const invest = shares * avg;
              const market = shares * cur;
              const pnl = market - invest;
              const pnlPct = invest > 0 ? (pnl / invest) * 100 : 0;
              const assetProfit = pnl >= 0;

              return (
                <div key={asset.id} className="p-4 md:p-6 flex flex-col md:flex-row md:items-center justify-between hover:bg-white/[0.02] transition-colors gap-4">
                  <div className="flex items-center gap-4">
                    <div className="p-3 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center font-black">
                      {asset.ticker.slice(0, 2)}
                    </div>
                    <div>
                      <h3 className="font-bold text-zinc-100 flex items-center gap-2">
                        {asset.ticker}
                        <span className="text-[10px] uppercase px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-400">
                          {asset.brokerName || "Stockbit"}
                        </span>
                      </h3>
                      <div className="flex items-center gap-2 text-xs text-zinc-500 mt-1">
                        <span>{lots} {dict.dashboard?.wealth?.lots || "Lots"} ({shares} {dict.dashboard?.wealth?.shares || "Shares"})</span>
                        <span className="w-1 h-1 rounded-full bg-zinc-700" />
                        <span>{dict.dashboard?.wealth?.avg_price || "Avg:"} <PrivacyMask value={formatCurrency(avg.toString(), asset.currency)} /></span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="flex flex-col items-end gap-1 text-right">
                      <div className="font-mono font-bold tracking-tight text-zinc-100">
                        <PrivacyMask value={formatCurrency(market.toString(), asset.currency)} />
                      </div>
                      <div className={`flex items-center gap-1 text-xs font-bold ${assetProfit ? 'text-emerald-500' : 'text-rose-500'}`}>
                        {assetProfit ? '+' : '-'}<PrivacyMask value={`${formatCurrency(Math.abs(pnl).toString(), asset.currency)} (${Math.abs(pnlPct).toFixed(2)}%)`} />
                      </div>
                    </div>
                    <div className="flex items-center gap-2 mt-2 md:mt-0">
                      <DividendModal
                        assetName={asset.ticker}
                        sharesOwned={shares}
                        market={asset.currency === "IDR" ? "IDX" : "US"}
                        currency={asset.currency}
                        wallets={userWallets}
                      />
                      <StockTransactionModal 
                        assetId={asset.id} 
                        ticker={asset.ticker} 
                        currency={asset.currency} 
                        wallets={userWallets} 
                      />
                      <RemoveStockButton id={asset.id} />
                    </div>
                  </div>
                </div>
              );
            })}

            {assets.length === 0 && (
              <div className="p-12 text-center flex flex-col items-center justify-center">
                <div className="p-4 rounded-full bg-zinc-900 border border-white/5 mb-4">
                  <Briefcase className="h-8 w-8 text-zinc-600" />
                </div>
                <h3 className="text-lg font-bold text-zinc-300">{dict.dashboard?.wealth?.no_stocks || "No Stock Holdings"}</h3>
                <p className="text-sm text-zinc-500 mt-1 max-w-md">
                  {dict.dashboard?.wealth?.no_stocks_desc || "Add your first stock to start tracking your portfolio's performance."}
                </p>
              </div>
            )}
          </div>
        </BentoCard>

        <div className="lg:col-span-1">
          <PriceAlertList alerts={userAlerts as React.ComponentProps<typeof PriceAlertList>["alerts"]} assetType="STOCK" />
        </div>
      </div>
    </div>
  );
}
