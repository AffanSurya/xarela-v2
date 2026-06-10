import { auth } from "@/auth";
import { db } from "@/db";
import { cryptoConnections, cryptoAssets } from "@/db/schema";
import { eq, inArray } from "drizzle-orm";
import { redirect } from "next/navigation";
import { ConnectModal } from "@/components/crypto/ConnectModal";
import { BentoCard } from "@/components/shared/BentoCard";
import { CryptoChart } from "@/components/crypto/CryptoChart";
import { formatCurrency } from "@/lib/format";
import { Wallet, RefreshCcw, Network } from "lucide-react";
import { Button } from "@/components/ui/button";
import { removeCryptoConnection } from "./actions";
import { SyncButton } from "@/components/crypto/SyncButton";

export const dynamic = "force-dynamic";

export default async function CryptoPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/api/auth/signin");

  const userCurrency = session.user.currency || "IDR";

  const connections = await db
    .select()
    .from(cryptoConnections)
    .where(eq(cryptoConnections.userId, session.user.id));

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

  const chartData = Array.from(distributionMap.entries())
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);

  return (
    <div className="space-y-8 p-6 md:p-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-zinc-100">
            Crypto Portfolio
          </h1>
          <p className="text-zinc-500 text-sm mt-1">
            Track your decentralized and centralized crypto assets in one place.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <SyncButton />
          <ConnectModal />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <BentoCard className="p-6 col-span-1 lg:col-span-2 flex flex-col justify-center border-white/5 bg-zinc-950/50">
          <h2 className="text-sm font-medium text-zinc-400 mb-2">Total Crypto Balance</h2>
          <div className="text-4xl md:text-5xl font-black text-white tracking-tight">
            {formatCurrency(totalFiat.toString(), userCurrency)}
          </div>
        </BentoCard>

        <BentoCard className="p-6 border-white/5 bg-zinc-950/50">
          <h3 className="text-sm font-medium text-zinc-400 mb-4">Asset Distribution</h3>
          {chartData.length > 0 ? (
            <CryptoChart data={chartData} userCurrency={userCurrency} />
          ) : (
            <div className="h-40 flex items-center justify-center text-zinc-600 text-sm">
              No assets found
            </div>
          )}
        </BentoCard>
      </div>

      <BentoCard className="flex flex-col p-0 overflow-hidden border-white/5">
        <div className="p-6 border-b border-white/5 bg-zinc-950/50 flex items-center gap-3">
          <Network className="h-5 w-5 text-zinc-400" />
          <h2 className="text-lg font-bold text-zinc-100">Connected Accounts</h2>
        </div>

        <div className="divide-y divide-white/5">
          {connections.map((conn) => {
            const connAssets = assets.filter((a) => a.connectionId === conn.id);
            const connTotal = connAssets.reduce((sum, a) => sum + Number(a.fiatValue), 0);

            return (
              <div key={conn.id} className="p-4 md:p-6 flex flex-col md:flex-row md:items-center justify-between hover:bg-white/[0.02] transition-colors gap-4">
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center">
                    <Wallet className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-zinc-100">{conn.providerName}</h3>
                    <div className="flex items-center gap-2 text-xs text-zinc-500 mt-1">
                      <span className="font-mono">{conn.provider}</span>
                      {conn.address && (
                        <>
                          <span className="w-1 h-1 rounded-full bg-zinc-700" />
                          <span className="font-mono">{conn.address.slice(0, 6)}...{conn.address.slice(-4)}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <div className="font-mono font-bold tracking-tight text-zinc-100">
                      {formatCurrency(connTotal.toString(), userCurrency)}
                    </div>
                    <div className="text-xs text-zinc-500">
                      {connAssets.map(a => `${Number(a.balance).toFixed(4)} ${a.symbol}`).join(", ")}
                    </div>
                  </div>
                  {/* Since this is a server component, we would need a client component for the delete button. For now, it's just visual. */}
                </div>
              </div>
            );
          })}

          {connections.length === 0 && (
            <div className="p-12 text-center flex flex-col items-center justify-center">
              <div className="p-4 rounded-full bg-zinc-900 border border-white/5 mb-4">
                <Wallet className="h-8 w-8 text-zinc-600" />
              </div>
              <h3 className="text-lg font-bold text-zinc-300">No Connections</h3>
              <p className="text-sm text-zinc-500 mt-1 max-w-md">
                Connect your first crypto wallet or exchange API to start tracking your portfolio.
              </p>
            </div>
          )}
        </div>
      </BentoCard>
    </div>
  );
}
