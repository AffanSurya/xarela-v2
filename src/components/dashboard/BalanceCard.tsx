"use client";

import React, { useState, useTransition, useOptimistic } from "react";
import { BentoCard } from "@/components/shared/BentoCard";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { 
  adjustWalletBalanceAction, 
  createWalletAction 
} from "@/actions/wallet";
import { formatCurrency } from "@/lib/format";
import { Zap, Plus, AlertCircle, Loader2, Users, RefreshCw } from "lucide-react";
import { ShareWalletModal } from "./ShareWalletModal";
import { ReconcileWalletModal } from "./ReconcileWalletModal";

import { usePrivacy } from "@/providers/PrivacyProvider";
import { PrivacyMask } from "@/components/shared/PrivacyMask";
import { CurrencyInput } from "@/components/ui/currency-input";
import { useI18n } from "@/components/providers/I18nProvider";

interface Wallet {
  id: string;
  userId: string;
  name: string;
  balance: string;
  isDefault: boolean;
  isLiquid: boolean;
  createdAt: Date;
}

interface Debt {
  id: string;
  type: "PAYABLE" | "RECEIVABLE";
  remainingAmount: string;
}

interface BalanceCardProps {
  wallets: Wallet[];
  debts?: Debt[];
  userCurrency?: string;
  convertedTotalBalance?: number;
  cryptoTotal?: number;
  stockTotal?: number;
  mutualFundTotal?: number;
  protectedWealthTotal?: number;
  dedicatedWalletIds?: string[];
}

export function BalanceCard({ 
  wallets, 
  debts = [], 
  userCurrency = "IDR", 
  convertedTotalBalance = 0,
  cryptoTotal = 0,
  stockTotal = 0,
  mutualFundTotal = 0,
  protectedWealthTotal = 0,
  dedicatedWalletIds = []
}: BalanceCardProps) {
  const { t } = useI18n();
  const { isPrivate } = usePrivacy();
  const [isAdjustOpen, setIsAdjustOpen] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [actualBalanceInput, setActualBalanceInput] = useState("");
  const [walletNameInput, setWalletNameInput] = useState("");
  const [initialBalanceInput, setInitialBalanceInput] = useState("");
  
  const [isPending, startTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const defaultWallet = wallets.find((w) => w.isDefault) || wallets[0];

  const [optDefaultBalance, setOptDefaultBalance] = useOptimistic(
    defaultWallet ? parseFloat(defaultWallet.balance || "0") : 0,
    (_, newBalance: number) => newBalance
  );

  const [optTotalWalletBalance, setOptTotalWalletBalance] = useOptimistic(
    convertedTotalBalance,
    (state, diff: number) => state + diff
  );

  const activeDebts = debts.filter(d => Number(d.remainingAmount) > 0);
  const totalReceivable = activeDebts.filter(d => d.type === "RECEIVABLE").reduce((sum, d) => sum + Number(d.remainingAmount), 0);
  const totalPayable = activeDebts.filter(d => d.type === "PAYABLE").reduce((sum, d) => sum + Number(d.remainingAmount), 0);

  const totalNetWorth = optTotalWalletBalance + totalReceivable - totalPayable + cryptoTotal + stockTotal + mutualFundTotal;

  const handleAdjustBalance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!defaultWallet) return;

    const parsedBalance = parseFloat(actualBalanceInput);
    if (isNaN(parsedBalance) || parsedBalance < 0) {
      setErrorMsg("Actual balance must be a non-negative number.");
      return;
    }

    setErrorMsg(null);
    startTransition(async () => {
      const oldBalance = parseFloat(defaultWallet.balance || "0");
      setOptDefaultBalance(parsedBalance);
      setOptTotalWalletBalance(parsedBalance - oldBalance);
      
      const res = await adjustWalletBalanceAction({
        walletId: defaultWallet.id,
        actualBalance: parsedBalance,
      });

      if (res.success) {
        setIsAdjustOpen(false);
        setActualBalanceInput("");
      } else {
        setErrorMsg(res.error?.message || "Failed to adjust balance.");
      }
    });
  };

  const handleCreateWallet = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!walletNameInput.trim()) {
      setErrorMsg("Wallet name is required.");
      return;
    }

    const parsedBalance = parseFloat(initialBalanceInput || "0");
    if (isNaN(parsedBalance) || parsedBalance < 0) {
      setErrorMsg("Initial balance must be a non-negative number.");
      return;
    }

    startTransition(async () => {
      setOptTotalWalletBalance(parsedBalance); // Adding a new wallet adds to the total net worth

      const res = await createWalletAction({
        name: walletNameInput,
        currency: userCurrency,
        balance: parsedBalance,
        isDefault: wallets.length === 0, // Make default if it's the first wallet
        isLiquid: true,
      });

      if (res.success) {
        setIsCreateOpen(false);
        setWalletNameInput("");
        setInitialBalanceInput("");
      } else {
        setErrorMsg(res.error?.message || "Failed to create wallet.");
      }
    });
  };

  // 1. Empty State - No wallets exist
  if (!defaultWallet) {
    return (
      <BentoCard className="md:col-span-2 relative overflow-hidden flex flex-col justify-between min-h-[220px]">
        <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/5 rounded-full blur-[100px] pointer-events-none" />
        
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase font-bold tracking-widest text-zinc-500">
              {t("dashboard.balance.primary_wealth") || "Primary Wealth"}
            </span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-950/40 text-amber-400 border border-amber-500/20">
              {t("dashboard.wallets.empty_title") || "No Connected Wallets"}
            </span>
          </div>

          <div className="space-y-1">
            <h3 className="text-lg font-bold text-zinc-200">{t("dashboard.wallets.connect") || "Connect a Financial Wallet"}</h3>
            <p className="text-xs text-zinc-400 max-w-md leading-relaxed">
              {t("dashboard.wallets.connect_desc") || "To begin logging transactions, automated cash flow tracking, and intelligent bento-grid analysis, please connect your first wallet."}
            </p>
          </div>
        </div>

        <div className="pt-6 border-t border-white/5 mt-4 flex items-center justify-end">
          <Dialog open={isCreateOpen} onOpenChange={(open) => { setIsCreateOpen(open); setErrorMsg(null); }}>
            <DialogTrigger render={<Button id="empty-create-wallet-btn" size="sm" className="bg-emerald-500 hover:bg-emerald-600 text-black font-bold rounded-xl flex items-center gap-1.5 transition-colors" />}>
              <Plus className="h-4.5 w-4.5" />
              {t("dashboard.wallets.create") || "Create Wallet"}
            </DialogTrigger>
            
            <DialogContent className="bg-zinc-900 border border-white/10 text-zinc-100 rounded-2xl max-w-md">
              <DialogHeader>
                <DialogTitle className="text-lg font-bold text-zinc-100">{t("common.add")} {t("navigation.wallets")}</DialogTitle>
              </DialogHeader>

              <form onSubmit={handleCreateWallet} className="space-y-4 pt-2">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-400">Wallet Name</label>
                  <input
                    id="wallet-name-input"
                    type="text"
                    required
                    placeholder="e.g. Cash, Mandiri, Crypto Portofolio"
                    value={walletNameInput}
                    onChange={(e) => setWalletNameInput(e.target.value)}
                    disabled={isPending}
                    className="w-full bg-zinc-950 border border-white/10 rounded-xl px-4 py-2.5 text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500/50 text-sm"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-400">Initial Balance (IDR)</label>
                  <CurrencyInput
                    id="initial-balance-input"
                    min="0"
                    placeholder="0"
                    value={initialBalanceInput}
                    onValueChange={(values) => setInitialBalanceInput(values.value)}
                    disabled={isPending}
                    className="w-full bg-zinc-950 border border-white/10 rounded-xl px-4 py-2.5 text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500/50 text-sm font-mono"
                  />
                </div>

                {errorMsg && (
                  <div className="bg-rose-950/20 border border-rose-900/30 rounded-xl p-3 flex items-center gap-2 text-rose-400 text-xs">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <div className="flex gap-3 justify-end pt-2">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setIsCreateOpen(false)}
                    disabled={isPending}
                    className="hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 rounded-xl text-sm"
                  >
                    {t("common.cancel")}
                  </Button>
                  <Button
                    id="wallet-submit-btn"
                    type="submit"
                    disabled={isPending}
                    className="bg-emerald-500 hover:bg-emerald-600 text-black font-semibold rounded-xl text-sm flex items-center gap-1.5"
                  >
                    {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                    {t("common.add") || "Create"}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </BentoCard>
    );
  }

  // 2. Active State - Wallet exists
  return (
    <BentoCard className="md:col-span-2 relative overflow-hidden flex flex-col justify-between min-h-[220px]">
      {/* Wave texture overlay background asset */}
      <div 
        className="absolute inset-0 bg-cover bg-center opacity-[0.12] pointer-events-none rounded-2xl mix-blend-overlay"
        style={{ backgroundImage: "url('/assets/background-pattern.png')" }}
      />
      <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/10 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute -bottom-10 -left-10 w-48 h-48 bg-blue-500/10 rounded-full blur-[80px] pointer-events-none" />
      
      <div className="relative z-10 space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-xs uppercase font-bold tracking-widest text-zinc-500 flex items-center gap-2">
              {defaultWallet.name} (Default)
              {dedicatedWalletIds.includes(defaultWallet.id) && <span title="Dedicated Emergency Wallet">🔒</span>}
            </span>
            
            <ShareWalletModal walletId={defaultWallet.id} walletName={defaultWallet.name} />
            
            <ReconcileWalletModal wallets={wallets}>
              <button className="p-0.5 rounded-md hover:bg-white/5 border border-transparent hover:border-white/10 text-zinc-500 hover:text-zinc-300 transition-all" title="Reconcile Wallets">
                <RefreshCw className="h-3.5 w-3.5" />
              </button>
            </ReconcileWalletModal>

            {/* Quick Wallet Creator button */}
            <Dialog open={isCreateOpen} onOpenChange={(open) => { setIsCreateOpen(open); setErrorMsg(null); }}>
              <DialogTrigger render={<button className="p-0.5 rounded-md hover:bg-white/5 border border-transparent hover:border-white/10 text-zinc-500 hover:text-zinc-300 transition-all" title="Add another wallet" />}>
                <Plus className="h-3.5 w-3.5" />
              </DialogTrigger>
              <DialogContent className="bg-zinc-900 border border-white/10 text-zinc-100 rounded-2xl max-w-md">
                <DialogHeader>
                  <DialogTitle className="text-lg font-bold text-zinc-100">{t("common.add")} {t("navigation.wallets")}</DialogTitle>
                </DialogHeader>

                <form onSubmit={handleCreateWallet} className="space-y-4 pt-2">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-zinc-400">Wallet Name</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Cash, Mandiri, Crypto Portofolio"
                      value={walletNameInput}
                      onChange={(e) => setWalletNameInput(e.target.value)}
                      disabled={isPending}
                      className="w-full bg-zinc-950 border border-white/10 rounded-xl px-4 py-2.5 text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500/50 text-sm"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-zinc-400">Initial Balance (IDR)</label>
                    <CurrencyInput
                      min="0"
                      placeholder="0"
                      value={initialBalanceInput}
                      onValueChange={(values) => setInitialBalanceInput(values.value)}
                      disabled={isPending}
                      className="w-full bg-zinc-950 border border-white/10 rounded-xl px-4 py-2.5 text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500/50 text-sm font-mono"
                    />
                  </div>

                  {errorMsg && (
                    <div className="bg-rose-950/20 border border-rose-900/30 rounded-xl p-3 flex items-center gap-2 text-rose-400 text-xs">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      <span>{errorMsg}</span>
                    </div>
                  )}

                  <div className="flex gap-3 justify-end pt-2">
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => setIsCreateOpen(false)}
                      disabled={isPending}
                      className="hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 rounded-xl text-sm"
                    >
                      {t("common.cancel")}
                    </Button>
                    <Button
                      type="submit"
                      disabled={isPending}
                      className="bg-emerald-500 hover:bg-emerald-600 text-black font-semibold rounded-xl text-sm flex items-center gap-1.5"
                    >
                      {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                      {t("common.add") || "Create"}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-950/40 text-emerald-400 border border-emerald-500/20">
            {t("dashboard.balance.net_worth")} <PrivacyMask value={formatCurrency(totalNetWorth, userCurrency)} />
          </span>
        </div>
        
        <div className="pt-2">
          <span id="primary-wallet-balance" className="text-4xl md:text-5xl font-black tracking-tight text-white font-sans">
            <PrivacyMask value={formatCurrency(optDefaultBalance, userCurrency)} />
          </span>
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 mt-3">
            <div className="flex items-center gap-1.5 bg-zinc-900/50 px-2 py-1.5 rounded-md border border-white/5">
              <span className="text-xs text-zinc-400 font-medium">Safe-to-Spend:</span>
              <span className="text-xs font-bold text-emerald-400 font-mono tracking-wide">
                <PrivacyMask value={formatCurrency(Math.max(0, optTotalWalletBalance - protectedWealthTotal), userCurrency)} />
              </span>
            </div>
            
            {protectedWealthTotal > 0 && (
              <div className="flex items-center gap-1.5 bg-blue-950/30 px-2 py-1.5 rounded-md border border-blue-500/20">
                <span className="text-[10px] text-blue-400 font-medium flex items-center gap-1 uppercase tracking-wider">
                  🔒 Protected Wealth
                </span>
                <span className="text-xs font-bold text-blue-400 font-mono tracking-wide ml-1">
                  <PrivacyMask value={formatCurrency(protectedWealthTotal, userCurrency)} />
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="relative z-10 flex items-center justify-between pt-6 border-t border-white/5 mt-4">
        <span className="text-xs text-zinc-500 font-medium">
          {t("dashboard.balance.automated_tracker")}
        </span>

        {/* Adjust Balance Dialog Trigger */}
        <Dialog open={isAdjustOpen} onOpenChange={(open) => { setIsAdjustOpen(open); setErrorMsg(null); }}>
          <DialogTrigger render={<Button size="sm" className="bg-blue-500 hover:bg-blue-600 text-white font-semibold rounded-xl text-xs flex items-center gap-1.5 transition-all duration-300" />}>
            <Zap className="h-3 w-3" />
            {t("dashboard.balance.adjust_balance")}
          </DialogTrigger>
          
          <DialogContent className="bg-zinc-900 border border-white/10 text-zinc-100 rounded-2xl max-w-md">
            <DialogHeader>
              <DialogTitle className="text-lg font-bold text-zinc-100">{t("dashboard.balance.adjust_balance") || "Adjust Wallet Balance"}</DialogTitle>
            </DialogHeader>

            <form onSubmit={handleAdjustBalance} className="space-y-4 pt-2">
              <p className="text-xs text-zinc-400 leading-relaxed">
                {t("dashboard.balance.adjust_desc") || 'Provide the actual cash amount currently in your physical wallet or bank account. The engine will automatically log a "Penyesuaian" transaction for the discrepancy.'}
              </p>

              <div className="bg-zinc-950 border border-white/5 rounded-xl p-3 flex justify-between text-xs text-zinc-400">
                <span>{t("dashboard.balance.recorded_balance") || "Recorded Balance:"}</span>
                <span className="font-bold text-zinc-200 font-mono"><PrivacyMask value={formatCurrency(optDefaultBalance, userCurrency)} /></span>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-400">{t("dashboard.balance.actual_balance") || "Actual Physical Balance (IDR)"}</label>
                <CurrencyInput
                  required
                  min="0"
                  placeholder="e.g. 50000"
                  value={actualBalanceInput}
                  onValueChange={(values) => setActualBalanceInput(values.value)}
                  disabled={isPending}
                  className="w-full bg-zinc-950 border border-white/10 rounded-xl px-4 py-2.5 text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-blue-500/50 text-sm font-mono"
                />
              </div>

              {errorMsg && (
                <div className="bg-rose-950/20 border border-rose-900/30 rounded-xl p-3 flex items-center gap-2 text-rose-400 text-xs">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div className="flex gap-3 justify-end pt-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setIsAdjustOpen(false)}
                  disabled={isPending}
                  className="hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 rounded-xl text-sm"
                >
                  {t("common.cancel")}
                </Button>
                <Button
                  type="submit"
                  disabled={isPending}
                  className="bg-blue-500 hover:bg-blue-600 text-white font-semibold rounded-xl text-sm flex items-center gap-1.5"
                >
                  {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                  {t("common.save") || "Adjust"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </BentoCard>
  );
}
