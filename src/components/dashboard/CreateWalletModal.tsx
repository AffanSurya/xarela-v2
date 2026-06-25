"use client";

import React, { useState, useTransition } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { createWalletAction } from "@/actions/wallet";
import { CurrencyInput } from "@/components/ui/currency-input";

interface CreateWalletModalProps {
  children?: React.ReactNode; // e.g. the trigger button
  isFirstWallet?: boolean;
}

export function CreateWalletModal({ children, isFirstWallet = false }: CreateWalletModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [walletName, setWalletName] = useState("");
  const [currency, setCurrency] = useState("IDR");
  const [initialBalance, setInitialBalance] = useState("");
  const [isLiquid, setIsLiquid] = useState(true);
  const [isPending, startTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!walletName.trim()) {
      setErrorMsg("Wallet name is required.");
      return;
    }

    const parsedBalance = parseFloat(initialBalance || "0");
    if (isNaN(parsedBalance) || parsedBalance < 0) {
      setErrorMsg("Initial balance must be a non-negative number.");
      return;
    }

    setErrorMsg(null);
    startTransition(async () => {
      const res = await createWalletAction({
        name: walletName,
        currency,
        balance: parsedBalance,
        isDefault: isFirstWallet, // Make default if it's the first wallet
        isLiquid,
      });

      if (res.success) {
        setIsOpen(false);
        setWalletName("");
        setInitialBalance("");
        setIsLiquid(true);
      } else {
        setErrorMsg(res.error?.message || "Failed to create wallet.");
      }
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { setIsOpen(open); setErrorMsg(null); }}>
      <DialogTrigger render={
        (children as React.ReactElement) || (
          <Button className="bg-emerald-500 hover:bg-emerald-600 text-black font-bold rounded-xl flex items-center gap-2">
            <Plus className="h-4 w-4" />
            Connect Wallet
          </Button>
        )
      } />
      
      <DialogContent className="bg-zinc-900 border border-white/10 text-zinc-100 rounded-2xl max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold text-zinc-100">Connect New Wallet</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-400">Wallet Name</label>
            <input
              type="text"
              placeholder="e.g. BCA, GoPay, Cash"
              className="w-full bg-black border border-white/10 rounded-xl px-4 py-2.5 text-sm text-zinc-100 focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-all placeholder:text-zinc-700"
              value={walletName}
              onChange={(e) => setWalletName(e.target.value)}
              disabled={isPending}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-400">Currency</label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              disabled={isPending}
              className="w-full bg-zinc-950 border border-white/10 rounded-xl px-4 py-2.5 text-zinc-100 focus:outline-none focus:border-emerald-500/50 text-sm"
            >
              <option value="IDR">IDR - Indonesian Rupiah</option>
              <option value="USD">USD - US Dollar</option>
              <option value="EUR">EUR - Euro</option>
              <option value="SGD">SGD - Singapore Dollar</option>
              <option value="MYR">MYR - Malaysian Ringgit</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-400">Initial Balance</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500 text-sm font-medium">{currency}</span>
              <CurrencyInput
                placeholder="0"
                className="w-full bg-black border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm text-zinc-100 focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-all placeholder:text-zinc-700 font-mono"
                value={initialBalance}
                onValueChange={(values) => setInitialBalance(values.value)}
                disabled={isPending}
              />
            </div>
          </div>

          <div className="space-y-1.5 pt-2">
            <div className="flex items-center justify-between">
              <div>
                <label className="text-xs font-semibold text-zinc-100 flex items-center gap-1">
                  {isLiquid ? "💧 Liquid Asset" : "🔒 Locked Asset"}
                </label>
                <p className="text-[10px] text-zinc-500">
                  {isLiquid ? "Can be spent anytime (Cash, BCA, GoPay)" : "Cannot be spent (Pension, Time Deposit)"}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={isLiquid}
                onClick={() => setIsLiquid(!isLiquid)}
                disabled={isPending}
                className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-900 ${
                  isLiquid ? "bg-emerald-500" : "bg-zinc-700"
                }`}
              >
                <span className="sr-only">Use setting</span>
                <span
                  aria-hidden="true"
                  className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                    isLiquid ? "translate-x-4" : "translate-x-0"
                  }`}
                />
              </button>
            </div>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs font-medium">
              {errorMsg}
            </div>
          )}

          <div className="pt-4 flex justify-end gap-3">
            <Button 
              type="button" 
              variant="ghost" 
              onClick={() => setIsOpen(false)}
              disabled={isPending}
              className="hover:bg-white/5 text-zinc-400 hover:text-zinc-100 rounded-xl"
            >
              Cancel
            </Button>
            <Button 
              type="submit" 
              disabled={isPending}
              className="bg-emerald-500 hover:bg-emerald-600 text-black font-bold rounded-xl px-6 transition-all"
            >
              {isPending ? "Connecting..." : "Connect"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
