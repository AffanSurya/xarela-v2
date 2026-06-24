"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { createSavingsGoalAction } from "@/actions/savings";
import { getWalletsAction } from "@/actions/wallet";
import { CurrencyInput } from "@/components/ui/currency-input";
import { useI18n } from "@/components/providers/I18nProvider";
import { Switch } from "@/components/ui/switch";
import { useEffect } from "react";

interface CreateGoalModalProps {
  userCurrency: string;
}

export function CreateGoalModal({ userCurrency }: CreateGoalModalProps) {
  const { t } = useI18n();
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [targetAmount, setTargetAmount] = useState("");

  const [wallets, setWallets] = useState<{ id: string, name: string }[]>([]);
  const [syncWithWallet, setSyncWithWallet] = useState(false);
  const [selectedWalletId, setSelectedWalletId] = useState("");

  useEffect(() => {
    if (isOpen) {
      getWalletsAction().then(res => {
        if (res.success && res.data) {
          setWallets(res.data);
          if (res.data.length > 0) setSelectedWalletId(res.data[0].id);
        }
      });
    }
  }, [isOpen]);



  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !targetAmount) {
      setErrorMsg("Please fill all required fields.");
      return;
    }

    startTransition(async () => {
      const res = await createSavingsGoalAction({
        name,
        targetAmount: syncWithWallet ? 0 : Number(targetAmount), // 0 Target is fine if synced, or we keep target amount
        currentAmount: 0,
        color: "indigo",
        linkedWalletId: syncWithWallet ? selectedWalletId : undefined,
      });

      if (res.success) {
        setIsOpen(false);
        setName("");
        setTargetAmount("");
        setErrorMsg(null);
      } else {
        setErrorMsg(res.error?.message || "Failed to create goal.");
      }
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { 
      setIsOpen(open); 
      setErrorMsg(null);
      if (!open) {
        setSyncWithWallet(false);
        setSelectedWalletId("");
      }
    }}>
      <DialogTrigger render={
        <Button size="sm" className="bg-indigo-500 hover:bg-indigo-600 text-white rounded-lg flex items-center gap-1 text-xs">
          <Plus className="h-3 w-3" />
          {t("dashboard.wealth.add_goal") || "Add Goal"}
        </Button>
      } />
      <DialogContent className="bg-zinc-950 border border-white/10 text-white sm:max-w-[425px] rounded-2xl">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold bg-gradient-to-r from-white to-zinc-400 bg-clip-text text-transparent">
            {t("dashboard.wealth.new_goal") || "New Savings Goal"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-zinc-300">{t("dashboard.wealth.goal_name") || "Goal Name"}</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Holiday to Japan"
              className="w-full bg-zinc-900 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-zinc-300">{t("dashboard.wealth.target_amount") || "Target Amount"}</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500 text-sm font-medium">
                {userCurrency === "IDR" ? "Rp" : userCurrency}
              </span>
              <CurrencyInput
                required={!syncWithWallet}
                min="0"
                value={targetAmount}
                onValueChange={(values) => setTargetAmount(values.value)}
                placeholder="20000000"
                disabled={syncWithWallet}
                className="w-full bg-zinc-900 border border-white/10 rounded-xl pl-12 pr-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50 disabled:opacity-50 disabled:cursor-not-allowed"
              />
            </div>
            {syncWithWallet && (
              <p className="text-xs text-indigo-400 mt-1">Target is optional when auto-syncing.</p>
            )}
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl border border-white/5 bg-zinc-900/50">
            <div className="space-y-0.5">
              <label htmlFor="sync-wallet" className="text-sm font-medium text-white block">Auto-sync with a specific wallet</label>
              <p className="text-xs text-zinc-500">Goal amount will match the wallet balance.</p>
            </div>
            <Switch
              id="sync-wallet"
              checked={syncWithWallet}
              onCheckedChange={(checked: boolean) => {
                setSyncWithWallet(checked);
                if (checked) {
                  setTargetAmount(""); // Clear target amount if syncing, though it can remain
                }
              }}
            />
          </div>

          {syncWithWallet && (
            <div className="space-y-1.5 animate-in slide-in-from-top-2 fade-in duration-200">
              <label className="text-sm font-medium text-zinc-300">Select Wallet</label>
              <select
                required
                value={selectedWalletId}
                onChange={(e) => setSelectedWalletId(e.target.value)}
                className="w-full bg-zinc-900 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
              >
                {wallets.length === 0 ? (
                  <option value="" disabled>No wallets found</option>
                ) : (
                  wallets.map(w => (
                    <option key={w.id} value={w.id}>{w.name}</option>
                  ))
                )}
              </select>
            </div>
          )}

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
              className="text-zinc-400 hover:text-white hover:bg-white/5 rounded-xl"
            >
              {t("common.cancel")}
            </Button>
            <Button 
              type="submit" 
              disabled={isPending}
              className="bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl px-6"
            >
              {isPending ? t("common.save") : (t("dashboard.wealth.add_goal") || "Create Goal")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
