import { auth } from "@/auth";
import { db } from "@/db";
import { cryptoConnections, cryptoAssets, priceAlerts } from "@/db/schema";
import { decryptDeterministic } from "@/lib/encryption";
import { eq, inArray, and, desc } from "drizzle-orm";
import { redirect } from "next/navigation";
import { ConnectModal } from "@/components/crypto/ConnectModal";
import { ConnectionRow } from "@/components/crypto/ConnectionRow";
import { BentoCard } from "@/components/shared/BentoCard";
import { CryptoChart } from "@/components/crypto/CryptoChart";
import { formatCurrency } from "@/lib/format";
import { Wallet, Network } from "lucide-react";
import { SyncButton } from "@/components/crypto/SyncButton";
import { PriceAlertList } from "@/components/wealth/PriceAlertList";
import { getDictionary } from "@/lib/i18n";
import { getExchangeRate } from "@/lib/fx";
import { PrivacyMask } from "@/components/shared/PrivacyMask";

export const dynamic = "force-dynamic";

export default async function CryptoPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/api/auth/signin");

  const userCurrency = session.user.currency || "IDR";
  const locale = (session.user.language as "en" | "id") || "en";
  const dict = await getDictionary(locale);

  const connectionsQueryPromise = db
    .select()
    .from(cryptoConnections)
    .where(eq(cryptoConnections.userId, session.user.id));

  const alertsQueryPromise = db
    .select()
    .from(priceAlerts)
    .where(and(eq(priceAlerts.userId, session.user.id), eq(priceAlerts.assetType, "CRYPTO")))
    .orderBy(desc(priceAlerts.createdAt));

  const exchangeRatePromise = userCurrency !== "USD" ? getExchangeRate(userCurrency, "USD") : Promise.resolve(1);

  const [connectionsQuery, userAlerts, toUsdRate] = await Promise.all([
    connectionsQueryPromise,
    alertsQueryPromise,
    exchangeRatePromise
  ]);

  const connections = connectionsQuery.map(c => ({
    ...c,
    address: c.address ? decryptDeterministic(c.address) : null
  }));

  const connectionIds = connections.map((c) => c.id);
  
  let assets: (typeof cryptoAssets.$inferSelect)[] = [];
  if (connectionIds.length > 0) {
    assets = await db
      .select()
      .from(cryptoAssets)
      .where(inArray(cryptoAssets.connectionId, connectionIds));
  }

  // Calculate totals and chart data
  let totalFiat = 0;
  const distributionMap = new Map<string, number>();

  for (const asset of assets) {
    const val = Number(asset.fiatValue);
    totalFiat += val;
    distributionMap.set(asset.symbol, (distributionMap.get(asset.symbol) || 0) + val);
  }

  const totalUsd = totalFiat * toUsdRate;

  const chartData = Array.from(distributionMap.entries())
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);

  return (
    <div className="space-y-8 p-6 md:p-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-zinc-100">
            {dict.dashboard?.wealth?.crypto_portfolio || "Crypto Portfolio"}
          </h1>
          <p className="text-zinc-500 text-sm mt-1">
            {dict.dashboard?.wealth?.crypto_desc || "Track your decentralized and centralized crypto assets in one place."}
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto mt-2 md:mt-0">
          <SyncButton />
          <ConnectModal />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <BentoCard className="p-6 col-span-1 lg:col-span-2 flex flex-col justify-center border-white/5 bg-zinc-950/50">
          <h2 className="text-sm font-medium text-zinc-400 mb-2">{dict.dashboard?.wealth?.total_crypto || "Total Crypto Balance"}</h2>
          <div className="text-4xl md:text-5xl font-black text-white tracking-tight">
            <PrivacyMask value={formatCurrency(totalFiat.toString(), userCurrency)} />
          </div>
          {userCurrency !== "USD" && (
            <div className="text-zinc-500 text-sm mt-2 font-mono">
              ≈ <PrivacyMask value={formatCurrency(totalUsd.toString(), "USD")} />
            </div>
          )}
        </BentoCard>

        <BentoCard className="p-6 border-white/5 bg-zinc-950/50">
          <h3 className="text-sm font-medium text-zinc-400 mb-4">{dict.dashboard?.wealth?.asset_distribution || "Asset Distribution"}</h3>
          {chartData.length > 0 ? (
            <CryptoChart data={chartData} userCurrency={userCurrency} />
          ) : (
            <div className="h-40 flex items-center justify-center text-zinc-600 text-sm">
              {dict.dashboard?.wealth?.no_assets_found || "No assets found"}
            </div>
          )}
        </BentoCard>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <BentoCard className="flex flex-col p-0 overflow-hidden border-white/5 lg:col-span-2">
          <div className="p-6 border-b border-white/5 bg-zinc-950/50 flex items-center gap-3">
            <Network className="h-5 w-5 text-zinc-400" />
            <h2 className="text-lg font-bold text-zinc-100">{dict.dashboard?.wealth?.connected_accounts || "Connected Accounts"}</h2>
          </div>

          <div className="divide-y divide-white/5">
            {connections.map((conn) => {
              const connAssets = assets.filter((a) => a.connectionId === conn.id);
              return (
                <ConnectionRow 
                  key={conn.id} 
                  connection={conn} 
                  assets={connAssets} 
                  userCurrency={userCurrency}
                  toUsdRate={toUsdRate}
                />
              );
            })}

            {connections.length === 0 && (
              <div className="p-12 text-center flex flex-col items-center justify-center">
                <div className="p-4 rounded-full bg-zinc-900 border border-white/5 mb-4">
                  <Wallet className="h-8 w-8 text-zinc-600" />
                </div>
                <h3 className="text-lg font-bold text-zinc-300">{dict.dashboard?.wealth?.no_connections || "No Connections"}</h3>
                <p className="text-sm text-zinc-500 mt-1 max-w-md">
                  {dict.dashboard?.wealth?.no_connections_desc || "Connect your first crypto wallet or exchange API to start tracking your portfolio."}
                </p>
              </div>
            )}
          </div>
        </BentoCard>

        <div className="lg:col-span-1">
          <PriceAlertList alerts={userAlerts as React.ComponentProps<typeof PriceAlertList>["alerts"]} assetType="CRYPTO" />
        </div>
      </div>
    </div>
  );
}
