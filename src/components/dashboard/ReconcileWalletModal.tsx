"use client";

import React, { useState, useTransition } from "react";
import { Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { adjustWalletBalanceAction } from "@/actions/wallet";

interface Wallet {
  id: string;
  name: string;
  balance: string;
  isDefault: boolean;
}

interface ReconcileWalletModalProps {
  children?: React.ReactNode;
  wallets: Wallet[];
}

export function ReconcileWalletModal({ children, wallets }: ReconcileWalletModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const defaultWallet = wallets.find((w) => w.isDefault) || wallets[0];
  const [selectedWalletId, setSelectedWalletId] = useState(defaultWallet?.id || "");
  const [actualBalance, setActualBalance] = useState("");
  const [isPending, startTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedWalletId) {
      setErrorMsg("Please select a wallet to reconcile.");
      return;
    }

    const parsedBalance = parseFloat(actualBalance);
    if (isNaN(parsedBalance) || parsedBalance < 0) {
      setErrorMsg("Actual balance must be a non-negative number.");
      return;
    }

    setErrorMsg(null);
    startTransition(async () => {
      const res = await adjustWalletBalanceAction({
        walletId: selectedWalletId,
        actualBalance: parsedBalance,
      });

      if (res.success) {
        setIsOpen(false);
        setActualBalance("");
      } else {
        setErrorMsg(res.error?.message || "Failed to adjust balance.");
      }
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { setIsOpen(open); setErrorMsg(null); }}>
      <DialogTrigger render={
        (children as React.ReactElement) || (
          <Button size="sm" className="w-full bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-white/10 rounded-xl transition-all duration-200 text-xs">
            Reconcile Saldo
          </Button>
        )
      } />
      
      <DialogContent className="bg-zinc-900 border border-white/10 text-zinc-100 rounded-2xl max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold text-zinc-100">One-Click Reconciliation</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          {wallets.length > 1 && (
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-400">Select Wallet</label>
              <select
                className="w-full bg-black border border-white/10 rounded-xl px-4 py-2.5 text-sm text-zinc-100 focus:outline-none focus:border-blue-500/50"
                value={selectedWalletId}
                onChange={(e) => setSelectedWalletId(e.target.value)}
                disabled={isPending}
              >
                {wallets.map(w => (
                  <option key={w.id} value={w.id}>
                    {w.name} {w.isDefault ? "(Primary)" : ""}
                  </option>
                ))}
              </select>
            </div>
          )}
          
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-400">Actual Physical Balance</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500 text-sm font-medium">Rp</span>
              <input
                type="number"
                placeholder="0"
                className="w-full bg-black border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm text-zinc-100 focus:outline-none focus:border-blue-500/50 transition-all placeholder:text-zinc-700 font-mono"
                value={actualBalance}
                onChange={(e) => setActualBalance(e.target.value)}
                disabled={isPending || wallets.length === 0}
                min="0"
                step="any"
              />
            </div>
            <p className="text-xs text-zinc-500 mt-1">
              Enter the actual amount you currently hold. The system will automatically create an adjustment log.
            </p>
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
              disabled={isPending || wallets.length === 0}
              className="bg-blue-500 hover:bg-blue-600 text-white font-bold rounded-xl px-6 transition-all"
            >
              {isPending ? "Syncing..." : "Sync Balance"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
