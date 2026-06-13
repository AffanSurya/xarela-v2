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
import { addPassiveIncomeAction } from "@/actions/wealth";
import { CurrencyInput } from "@/components/ui/currency-input";
import { useI18n } from "@/components/providers/I18nProvider";

export function AddPassiveIncomeModal() {
  const { t } = useI18n();
  const [isOpen, setIsOpen] = useState(false);
  const [assetName, setAssetName] = useState("");
  const [type, setType] = useState<"DIVIDEND" | "STAKING" | "INTEREST" | "OTHER">("DIVIDEND");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("IDR");
  const [status, setStatus] = useState<"PAID_TO_WALLET" | "REINVESTED" | "HELD_IN_BROKER">("REINVESTED");
  const [date, setDate] = useState(() => new Date().toISOString().substring(0, 10));
  
  const [isPending, startTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setErrorMsg("Amount must be positive.");
      return;
    }

    setErrorMsg(null);
    startTransition(async () => {
      const res = await addPassiveIncomeAction({
        assetName,
        type,
        amount: parsedAmount,
        currency,
        status,
        date: new Date(date),
      });

      if (res.success) {
        setIsOpen(false);
        setAssetName("");
        setAmount("");
        setErrorMsg(null);
      } else {
        setErrorMsg(res.error?.message || "Failed to add passive income.");
      }
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { setIsOpen(open); setErrorMsg(null); }}>
      <DialogTrigger render={
        <Button size="sm" className="bg-amber-500 hover:bg-amber-600 text-black font-bold rounded-xl h-8 text-xs">
          <Plus className="h-3 w-3 mr-1" /> {t("common.add") || "Add"}
        </Button>
      } />
      
      <DialogContent className="bg-zinc-900 border border-white/10 text-zinc-100 rounded-2xl max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold text-zinc-100">{t("dashboard.wealth.log_passive") || "Log Passive Income"}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-400">{t("dashboard.wealth.asset_name") || "Asset Name (e.g. BBCA, ETH Staking)"}</label>
            <input
              type="text"
              required
              value={assetName}
              onChange={(e) => setAssetName(e.target.value)}
              disabled={isPending}
              className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-zinc-100 focus:outline-none focus:border-amber-500/50 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-400">{t("dashboard.wealth.type") || "Type"}</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as "DIVIDEND" | "STAKING" | "INTEREST" | "OTHER")}
                disabled={isPending}
                className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-zinc-100 focus:outline-none focus:border-amber-500/50 text-sm"
              >
                <option value="DIVIDEND">{t("dashboard.wealth.dividend") || "Dividend"}</option>
                <option value="STAKING">{t("dashboard.wealth.staking") || "Staking Yield"}</option>
                <option value="INTEREST">{t("dashboard.wealth.interest") || "Interest"}</option>
                <option value="OTHER">{t("dashboard.wealth.other") || "Other"}</option>
              </select>
            </div>
            
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-400">{t("dashboard.wealth.status") || "Status"}</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as "PAID_TO_WALLET" | "REINVESTED" | "HELD_IN_BROKER")}
                disabled={isPending}
                className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-zinc-100 focus:outline-none focus:border-amber-500/50 text-sm"
              >
                <option value="REINVESTED">{t("dashboard.wealth.reinvested") || "Reinvested / DRIP"}</option>
                <option value="PAID_TO_WALLET">{t("dashboard.wealth.paid_to_wallet") || "Paid to Wallet"}</option>
                <option value="HELD_IN_BROKER">{t("dashboard.wealth.held_broker") || "Held in Broker"}</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-1.5 col-span-2">
              <label className="text-xs font-semibold text-zinc-400">{t("dashboard.wealth.amount") || "Amount"}</label>
              <CurrencyInput
                required
                min="0"
                decimals
                value={amount}
                onValueChange={(values) => setAmount(values.value)}
                disabled={isPending}
                className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-zinc-100 focus:outline-none focus:border-amber-500/50 text-sm font-mono"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-400">{t("dashboard.wealth.currency") || "Currency"}</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                disabled={isPending}
                className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-zinc-100 focus:outline-none focus:border-amber-500/50 text-sm"
              >
                <option value="IDR">IDR</option>
                <option value="USD">USD</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-400">{t("dashboard.wealth.date_received") || "Date Received"}</label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              disabled={isPending}
              className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-zinc-100 focus:outline-none focus:border-amber-500/50 text-sm"
            />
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
              {t("common.cancel")}
            </Button>
            <Button 
              type="submit" 
              disabled={isPending}
              className="bg-amber-500 hover:bg-amber-600 text-black font-bold rounded-xl px-6 transition-all"
            >
              {isPending ? t("common.save") : (t("common.save") || "Save Income")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
