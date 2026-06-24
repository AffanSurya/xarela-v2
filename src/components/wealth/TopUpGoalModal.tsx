"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { allocateSavingsGoalAction } from "@/actions/savings";
import { CurrencyInput } from "@/components/ui/currency-input";
import { useI18n } from "@/components/providers/I18nProvider";

interface TopUpGoalModalProps {
  goalId: string;
  goalName: string;
  userCurrency: string;
}

export function TopUpGoalModal({ goalId, goalName, userCurrency }: TopUpGoalModalProps) {
  const { t } = useI18n();
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [amountToAdd, setAmountToAdd] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!amountToAdd || Number(amountToAdd) <= 0) {
      setErrorMsg("Please enter a valid amount.");
      return;
    }

    startTransition(async () => {
      const res = await allocateSavingsGoalAction(goalId, Number(amountToAdd));

      if (res.success) {
        setIsOpen(false);
        setAmountToAdd("");
        setErrorMsg(null);
      } else {
        setErrorMsg(res.error?.message || "Failed to allocate funds.");
      }
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { setIsOpen(open); setErrorMsg(null); setAmountToAdd(""); }}>
      <DialogTrigger render={
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-emerald-500/50 hover:text-emerald-500 hover:bg-emerald-500/10 opacity-0 group-hover:opacity-100 transition-opacity"
          onClick={(e) => e.stopPropagation()}
        >
          <Plus className="h-4 w-4" />
        </Button>
      } />
      <DialogContent className="bg-zinc-950 border border-white/10 text-white sm:max-w-[425px] rounded-2xl" onClick={(e) => e.stopPropagation()}>
        <DialogHeader>
          <DialogTitle className="text-xl font-bold bg-gradient-to-r from-emerald-400 to-emerald-600 bg-clip-text text-transparent">
            {t("dashboard.wealth.allocate_funds") || "Allocate Funds"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-zinc-300">Goal: <span className="text-white font-semibold">{goalName}</span></label>
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-zinc-300">{t("dashboard.wealth.amount_to_add") || "Nominal Alokasi"}</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500 text-sm font-medium">
                {userCurrency === "IDR" ? "Rp" : userCurrency}
              </span>
              <CurrencyInput
                required
                min="0"
                value={amountToAdd}
                onValueChange={(values) => setAmountToAdd(values.value)}
                placeholder="500000"
                className="w-full bg-zinc-900 border border-white/10 rounded-xl pl-12 pr-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
              />
            </div>
            <p className="text-[10px] text-zinc-500">
              *Dana yang dialokasikan di sini bersifat virtual dan tidak memotong saldo dompet utama secara otomatis.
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
              className="text-zinc-400 hover:text-white hover:bg-white/5 rounded-xl"
            >
              {t("common.cancel") || "Batal"}
            </Button>
            <Button 
              type="submit" 
              disabled={isPending || !amountToAdd}
              className="bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl px-6"
            >
              {isPending ? (t("common.saving") || "Menyimpan...") : (t("common.save") || "Simpan")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
