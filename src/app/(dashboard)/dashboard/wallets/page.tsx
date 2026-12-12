import React from "react";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { wallets as walletsTable } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { BentoCard } from "@/components/shared/BentoCard";
import { Wallet, Star, ArrowUpRight, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CreateWalletModal } from "@/components/dashboard/CreateWalletModal";
import { ReconcileWalletModal } from "@/components/dashboard/ReconcileWalletModal";
import { WalletCardActions } from "@/components/dashboard/WalletCardActions";
import { formatCurrency } from "@/lib/format";
import { PrivacyMask } from "@/components/shared/PrivacyMask";
import { convertCurrency } from "@/lib/forex";

export const dynamic = "force-dynamic";

export default async function WalletsPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/api/auth/signin?callbackUrl=/dashboard/wallets");
  }

  const userCurrency = session.user.currency || "IDR";

  const userWallets = await db
    .select()
    .from(walletsTable)
    .where(eq(walletsTable.userId, session.user.id))
    .orderBy(desc(walletsTable.isDefault), desc(walletsTable.createdAt));

  const fxPromises = userWallets.map(async (w) => {
    const val = Number(w.balance);
    if (w.currency !== userCurrency) {
      return convertCurrency(val, w.currency, userCurrency);
    }
    return val;
  });
  
  const convertedBalances = await Promise.all(fxPromises);
  const walletsWithFx = userWallets.map((w, i) => ({ ...w, convertedBalance: convertedBalances[i] }));

  const liquidBalance = walletsWithFx
    .filter((w) => w.isLiquid)
    .reduce((sum, w) => sum + w.convertedBalance, 0);

  const lockedBalance = walletsWithFx
    .filter((w) => !w.isLiquid)
    .reduce((sum, w) => sum + w.convertedBalance, 0);

  return (
    <div className="space-y-8 p-6 md:p-8 animate-in fade-in duration-500">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-zinc-100">
            Financial Wallets
          </h1>
          <p className="text-zinc-500 text-sm mt-1">
            Manage your accounts, view balances, and set your primary wealth source.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {userWallets.length > 0 && (
            <ReconcileWalletModal wallets={userWallets}>
              <Button variant="outline" size="sm" className="border-white/10 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 rounded-xl">
                Sesuaikan Saldo
              </Button>
            </ReconcileWalletModal>
          )}
          <CreateWalletModal isFirstWallet={userWallets.length === 0} />
        </div>
      </div>

      {/* Summary Bento */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <BentoCard className="md:col-span-2 relative overflow-hidden flex flex-col justify-between bg-zinc-900 border-white/10 p-8">
          <div className="absolute top-[-50%] right-[-10%] w-[80%] h-[150%] bg-emerald-500/10 rounded-full blur-[120px] pointer-events-none" />
          
          <div className="space-y-2 z-10">
            <div className="flex items-center gap-2 text-emerald-400">
              <TrendingUp className="h-5 w-5" />
              <span className="text-xs uppercase font-bold tracking-widest">
                Safe to Spend (Liquidity)
              </span>
            </div>
            <h2 className="text-4xl md:text-5xl font-black tracking-tight text-white mt-4 font-mono truncate">
              <PrivacyMask value={formatCurrency(liquidBalance, userCurrency)} />
            </h2>
            
            {lockedBalance > 0 && (
              <div className="mt-4 pt-4 border-t border-white/10 flex items-center justify-between">
                 <span className="text-xs text-blue-400 uppercase font-bold tracking-widest flex items-center gap-1">🔒 Locked Assets</span>
                 <span className="text-sm font-bold text-blue-400 font-mono"><PrivacyMask value={formatCurrency(lockedBalance, userCurrency)} /></span>
              </div>
            )}

            <p className="text-sm text-zinc-400 font-medium mt-2">
              Combined value across {userWallets.length} connected wallet{userWallets.length !== 1 ? 's' : ''}
            </p>
          </div>
        </BentoCard>

        {/* Wallets Grid List */}
        {userWallets.map((wallet) => (
          <BentoCard 
            key={wallet.id} 
            className={`group relative overflow-hidden transition-all duration-500 hover:scale-[1.02] ${
              wallet.isDefault 
                ? "border-emerald-500/30 bg-emerald-950/10" 
                : "border-white/5 bg-zinc-900/40"
            }`}
          >
            {wallet.isDefault && (
              <div className="absolute top-0 right-0 p-4">
                <span className="flex items-center gap-1 text-[10px] uppercase font-bold tracking-wider text-emerald-400 bg-emerald-500/10 px-2 py-1 rounded-md border border-emerald-500/20">
                  <Star className="h-3 w-3 fill-emerald-400" />
                  
                </span>
              </div>
            )}
            
            <div className="flex flex-col h-full justify-between gap-6">
              <div className="flex items-center gap-3">
                <div className={`p-3 rounded-xl ${wallet.isDefault ? "bg-emerald-500/20 text-emerald-400" : "bg-zinc-800 text-zinc-400 group-hover:text-zinc-200"}`}>
                  <Wallet className="h-5 w-5" />
                </div>
                <div className="flex flex-col max-w-[60%]">
                  <h3 className="font-bold text-zinc-100 text-lg truncate" title={wallet.name}>
                    {wallet.name}
                  </h3>
                  <span className="text-xs text-zinc-500">
                    ID: {wallet.id.substring(0, 8)}...
                  </span>
                </div>
              </div>

              <div>
                <span className="text-xs font-semibold text-zinc-500 block mb-1">
                  Available Balance
                </span>
                <span className={`text-2xl font-black tracking-tight font-mono ${wallet.isDefault ? "text-emerald-400" : "text-zinc-200"}`}>
                  <PrivacyMask value={formatCurrency(wallet.balance, userCurrency)} />
                </span>
              </div>
            </div>
            
            <div className="absolute bottom-4 right-4 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity duration-300">
              <WalletCardActions 
                walletId={wallet.id}
                walletName={wallet.name}
                isDefault={wallet.isDefault}
                isLiquid={wallet.isLiquid}
                currentBalance={wallet.balance}
                userCurrency={userCurrency}
              />
            </div>
          </BentoCard>
        ))}

        {userWallets.length === 0 && (
          <BentoCard className="md:col-span-3 min-h-[300px] flex items-center justify-center flex-col gap-4 border-dashed border-white/10 bg-transparent">
            <div className="p-4 rounded-full bg-zinc-900 border border-white/5">
              <Wallet className="h-8 w-8 text-zinc-500" />
            </div>
            <div className="text-center">
              <h3 className="text-lg font-bold text-zinc-200">No Wallets Connected</h3>
              <p className="text-sm text-zinc-500 mt-1 max-w-md mx-auto">
                Connect your first wallet to start tracking your cash flows and managing your liquid assets effectively.
              </p>
            </div>
            <CreateWalletModal isFirstWallet={true}>
              <Button className="mt-4 bg-emerald-500 hover:bg-emerald-600 text-black font-bold rounded-xl">
                Connect First Wallet
              </Button>
            </CreateWalletModal>
          </BentoCard>
        )}
      </div>
    </div>
  );
}
