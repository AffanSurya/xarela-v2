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
import { createSubscriptionAction } from "@/actions/subscription";
import { CurrencyInput } from "@/components/ui/currency-input";

interface Wallet {
  id: string;
  name: string;
}

interface CreateSubscriptionModalProps {
  children?: React.ReactNode;
  wallets: Wallet[];
}

export function CreateSubscriptionModal({ children, wallets }: CreateSubscriptionModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  
  const [nameInput, setNameInput] = useState("");
  const [walletIdInput, setWalletIdInput] = useState(wallets[0]?.id || "");
  const [amountInput, setAmountInput] = useState("");
  const [dateInput, setDateInput] = useState("");
  const [obligationType, setObligationType] = useState<"DISCRETIONARY" | "MANDATORY" | "TAX">("DISCRETIONARY");
  
  const [isPending, startTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleAddSubscription = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim()) {
      setErrorMsg("Subscription name is required.");
      return;
    }
    const finalWalletId = walletIdInput || wallets[0]?.id || "";
    if (!finalWalletId) {
      setErrorMsg("Please select a source wallet.");
      return;
    }
    const parsedAmount = parseFloat(amountInput);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setErrorMsg("Billing amount must be a positive number.");
      return;
    }
    if (!dateInput) {
      setErrorMsg("Please select the next billing date.");
      return;
    }

    setErrorMsg(null);
    startTransition(async () => {
      const res = await createSubscriptionAction({
        name: nameInput,
        walletId: finalWalletId,
        amount: parsedAmount,
        frequency: "MONTHLY",
        nextBillingDate: new Date(dateInput),
        obligationType,
      });

      if (res.success) {
        setIsOpen(false);
        setNameInput("");
        setWalletIdInput("");
        setAmountInput("");
        setDateInput("");
        setObligationType("DISCRETIONARY");
      } else {
        setErrorMsg(res.error?.message || "Failed to create subscription.");
      }
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { setIsOpen(open); setErrorMsg(null); }}>
      <DialogTrigger render={
        (children as React.ReactElement) || (
          <Button className="bg-emerald-500 hover:bg-emerald-600 text-black font-bold rounded-xl flex items-center gap-2">
            <Plus className="h-4 w-4" />
            Add Subscription
          </Button>
        )
      } />
      
      <DialogContent className="bg-zinc-900 border border-white/10 text-zinc-100 rounded-2xl max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold text-zinc-100">Add Subscription</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleAddSubscription} className="space-y-4 pt-2">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-400">Service Name</label>
            <input
              type="text"
              placeholder="e.g. Netflix, Spotify, OpenAI"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              disabled={isPending}
              className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-blue-500/50 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-400">Monthly Cost (IDR)</label>
              <CurrencyInput
                min="1"
                placeholder="e.g. 150000"
                value={amountInput}
                onValueChange={(values) => setAmountInput(values.value)}
                disabled={isPending}
                className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-blue-500/50 text-sm font-mono"
              />
            </div>
            
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-400">Next Billing Date</label>
              <input
                type="date"
                value={dateInput}
                onChange={(e) => setDateInput(e.target.value)}
                disabled={isPending}
                className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-zinc-100 focus:outline-none focus:border-blue-500/50 text-sm"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-400">Payment Source (Wallet)</label>
            <select
              value={walletIdInput || wallets[0]?.id || ""}
              onChange={(e) => setWalletIdInput(e.target.value)}
              disabled={isPending}
              className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-zinc-100 focus:outline-none focus:border-blue-500/50 text-sm appearance-none cursor-pointer"
            >
              <option value="" disabled>Select Payment Source</option>
              {wallets.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-400">Obligation Type</label>
            <select
              value={obligationType}
              onChange={(e) => setObligationType(e.target.value as "DISCRETIONARY" | "MANDATORY" | "TAX")}
              disabled={isPending}
              className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-zinc-100 focus:outline-none focus:border-blue-500/50 text-sm appearance-none cursor-pointer"
            >
              <option value="DISCRETIONARY">🟢 Opsional (Netflix, Spotify, Gym)</option>
              <option value="MANDATORY">🔴 Wajib (Cicilan KPR, Listrik, Air)</option>
              <option value="TAX">🟡 Pajak / Retribusi</option>
            </select>
            <p className="text-[10px] text-zinc-500 mt-1">
              Digunakan AI untuk menghitung &quot;True Disposable Income&quot;.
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
              {isPending ? "Adding..." : "Add"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
