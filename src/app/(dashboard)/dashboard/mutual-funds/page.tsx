import { auth } from "@/auth";
import { db } from "@/db";
import { mutualFundAssets, wallets } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { redirect } from "next/navigation";
import { AddMutualFundModal } from "@/components/mutual-funds/AddMutualFundModal";
import { ImportCsvModal } from "@/components/mutual-funds/ImportCsvModal";
import { UpdateNavModal } from "@/components/mutual-funds/UpdateNavModal";
import { RemoveMutualFundButton } from "@/components/mutual-funds/RemoveMutualFundButton";
import { MutualFundTransactionModal } from "@/components/mutual-funds/MutualFundTransactionModal";
import { MutualFundDividendModal } from "@/components/mutual-funds/MutualFundDividendModal";
import { BentoCard } from "@/components/shared/BentoCard";
import { formatCurrency } from "@/lib/format";
import { TrendingUp, TrendingDown, Briefcase, Landmark } from "lucide-react";
import { getDictionary } from "@/lib/i18n";
import { PrivacyMask } from "@/components/shared/PrivacyMask";
import { DonutChart } from "@tremor/react";

export const dynamic = "force-dynamic";

export default async function MutualFundsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/api/auth/signin");

  const userCurrency = session.user.currency || "IDR";
  const locale = (session.user.language as "en" | "id") || "en";
  const dict = await getDictionary(locale);

  const [assets, userWallets] = await Promise.all([
    db
      .select()
      .from(mutualFundAssets)
      .where(eq(mutualFundAssets.userId, session.user.id))
      .orderBy(desc(mutualFundAssets.createdAt)),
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
    const units = Number(asset.totalUnits);
    const nav = Number(asset.currentNav);
    
    totalInvestment += Number(asset.totalInvested);
    totalMarketValue += units * nav;
  }

  const totalPnL = totalMarketValue - totalInvestment;
  const totalPnLPercentage = totalInvestment > 0 ? (totalPnL / totalInvestment) * 100 : 0;
  const isProfit = totalPnL >= 0;

  const getFundColorInfo = (type: string) => {
    switch (type) {
      case "PASAR_UANG": return { bg: "bg-emerald-500/10", text: "text-emerald-400", label: "RDPU", color: "emerald" };
      case "PENDAPATAN_TETAP": return { bg: "bg-blue-500/10", text: "text-blue-400", label: "RDPT", color: "blue" };
      case "CAMPURAN": return { bg: "bg-rose-500/10", text: "text-rose-400", label: "Campuran", color: "rose" };
      case "SAHAM": return { bg: "bg-rose-500/10", text: "text-rose-400", label: "Saham", color: "rose" };
      case "INDEX": return { bg: "bg-cyan-500/10", text: "text-cyan-400", label: "Index", color: "cyan" };
      default: return { bg: "bg-zinc-800", text: "text-zinc-400", label: "Unknown", color: "gray" };
    }
  };

  const aggregated = new Map<string, { value: number; color: string }>();
  for (const asset of assets) {
    const typeInfo = getFundColorInfo(asset.fundType);
    const marketVal = Number(asset.totalUnits) * Number(asset.currentNav);
    const existing = aggregated.get(typeInfo.label);
    if (existing) {
      existing.value += marketVal;
    } else {
      aggregated.set(typeInfo.label, { value: marketVal, color: typeInfo.color });
    }
  }

  const chartData = Array.from(aggregated.entries()).map(([name, data]) => ({ name, value: data.value }));
  const chartColors = Array.from(aggregated.values()).map((d) => d.color);

  const valueFormatter = (number: number) => formatCurrency(number.toString(), userCurrency);

  return (
    <div className="space-y-8 p-6 md:p-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-zinc-100">
            Portofolio Reksadana
          </h1>
          <p className="text-zinc-500 text-sm mt-1">
            Pantau investasi reksadana Anda di Bibit dan platform lainnya.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <ImportCsvModal />
          <AddMutualFundModal wallets={userWallets} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <BentoCard className="p-6 col-span-1 lg:col-span-2 flex flex-col justify-center border-white/5 bg-zinc-950/50">
          <h2 className="text-sm font-medium text-zinc-400 mb-2">TOTAL NILAI PASAR</h2>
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
            Total Investasi: <PrivacyMask value={formatCurrency(totalInvestment.toString(), userCurrency)} />
          </p>
        </BentoCard>

        <BentoCard className="p-6 border-white/5 bg-zinc-950/50 flex flex-col justify-center items-center">
          <h3 className="text-sm font-medium text-zinc-400 mb-4">TOTAL PRODUK</h3>
          <div className="text-4xl font-black text-teal-500">
            {assets.length}
          </div>
          <p className="text-sm text-zinc-500 mt-2">Produk Aktif</p>
        </BentoCard>

        <BentoCard className="p-6 border-white/5 bg-zinc-950/50 flex flex-col justify-center lg:col-span-3">
          <h3 className="text-sm font-medium text-zinc-400 mb-6">ALOKASI ASET REKSADANA</h3>
          {chartData.length > 0 ? (
            <div className="flex items-center justify-center h-52">
              <DonutChart
                data={chartData}
                category="value"
                index="name"
                valueFormatter={valueFormatter}
                colors={chartColors}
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
        <BentoCard className="flex flex-col p-0 overflow-hidden border-white/5 lg:col-span-3">
          <div className="p-6 border-b border-white/5 bg-zinc-950/50 flex items-center gap-3">
            <Briefcase className="h-5 w-5 text-zinc-400" />
            <h2 className="text-lg font-bold text-zinc-100">HOLDINGS</h2>
          </div>

          <div className="divide-y divide-white/5">
            {assets.map((asset) => {
              const units = Number(asset.totalUnits);
              const nav = Number(asset.currentNav);
              const invest = Number(asset.totalInvested);
              const market = units * nav;
              const pnl = market - invest;
              const pnlPct = invest > 0 ? (pnl / invest) * 100 : 0;
              const assetProfit = pnl >= 0;
              const colorInfo = getFundColorInfo(asset.fundType);

              return (
                <div key={asset.id} className="p-4 md:p-6 flex flex-col md:flex-row md:items-center justify-between hover:bg-white/[0.02] transition-colors gap-4">
                  <div className="flex items-center gap-4">
                    <div className={`p-3 rounded-xl flex items-center justify-center font-black ${colorInfo.bg} ${colorInfo.text}`}>
                      <Landmark className="h-6 w-6" />
                    </div>
                    <div>
                      <h3 className="font-bold text-zinc-100 flex items-center gap-2">
                        {asset.fundName}
                      </h3>
                      <div className="flex items-center gap-2 text-xs text-zinc-500 mt-1">
                        <span className={`px-1.5 py-0.5 rounded-md ${colorInfo.bg} ${colorInfo.text} font-semibold text-[10px]`}>
                          {colorInfo.label}
                        </span>
                        <span className="w-1 h-1 rounded-full bg-zinc-700" />
                        <span>{asset.platform || "Bibit"}</span>
                        <span className="w-1 h-1 rounded-full bg-zinc-700" />
                        <span>{units.toLocaleString("id-ID", { maximumFractionDigits: 4 })} unit</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap md:flex-nowrap items-center gap-6 md:gap-8">
                    <div className="flex flex-col gap-1 text-left md:text-right min-w-[120px]">
                      <span className="text-[10px] uppercase font-bold text-zinc-500 tracking-wider">NAB Saat Ini</span>
                      <div className="font-mono text-sm text-zinc-300">
                        {formatCurrency(nav.toString(), asset.currency)}
                      </div>
                      <span className="text-[10px] text-zinc-500">
                        {asset.navDate ? new Date(asset.navDate).toLocaleDateString("id-ID", { day: "numeric", month: "short" }) : "-"}
                      </span>
                    </div>

                    <div className="flex flex-col items-end gap-1 text-right min-w-[140px]">
                      <div className="font-mono font-bold tracking-tight text-zinc-100 text-lg">
                        <PrivacyMask value={formatCurrency(market.toString(), asset.currency)} />
                      </div>
                      <div className={`flex items-center gap-1 text-xs font-bold ${assetProfit ? 'text-emerald-500' : 'text-rose-500'}`}>
                        {assetProfit ? '+' : '-'}<PrivacyMask value={`${formatCurrency(Math.abs(pnl).toString(), asset.currency)} (${Math.abs(pnlPct).toFixed(2)}%)`} />
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <MutualFundDividendModal 
                        assetId={asset.id} 
                        fundName={asset.fundName} 
                        currency={asset.currency} 
                        wallets={userWallets} 
                      />
                      <MutualFundTransactionModal assetId={asset.id} fundName={asset.fundName} currency={asset.currency} wallets={userWallets} />
                      <UpdateNavModal 
                        id={asset.id} 
                        fundName={asset.fundName} 
                        currentNav={nav} 
                        navDate={asset.navDate} 
                      />
                      <RemoveMutualFundButton id={asset.id} />
                    </div>
                  </div>
                </div>
              );
            })}

            {assets.length === 0 && (
              <div className="p-12 text-center flex flex-col items-center justify-center">
                <div className="p-4 rounded-full bg-zinc-900 border border-white/5 mb-4">
                  <Landmark className="h-8 w-8 text-zinc-600" />
                </div>
                <h3 className="text-lg font-bold text-zinc-300">Belum Ada Reksadana</h3>
                <p className="text-sm text-zinc-500 mt-1 max-w-md">
                  Tambahkan portofolio reksadana Anda dari Bibit atau platform investasi lainnya.
                </p>
                <div className="mt-4">
                  <AddMutualFundModal wallets={userWallets} />
                </div>
              </div>
            )}
          </div>
        </BentoCard>
      </div>
    </div>
  );
}
