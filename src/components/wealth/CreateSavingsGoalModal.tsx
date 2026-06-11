"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { createSavingsGoalAction } from "@/actions/savings";

interface CreateSavingsGoalModalProps {
  userCurrency: string;
}

export function CreateSavingsGoalModal({ userCurrency }: CreateSavingsGoalModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [targetAmount, setTargetAmount] = useState("");

  const formatCurrency = (number: string | number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: userCurrency,
      maximumFractionDigits: 0,
    }).format(Number(number));
  };

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>, setter: (v: string) => void) => {
    const rawValue = e.target.value.replace(/[^0-9]/g, "");
    setter(rawValue);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !targetAmount) {
      setErrorMsg("Please fill all required fields.");
      return;
    }

    startTransition(async () => {
      const res = await createSavingsGoalAction({
        name,
        targetAmount: Number(targetAmount),
        currentAmount: 0,
        color: "indigo",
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
    <Dialog open={isOpen} onOpenChange={(open) => { setIsOpen(open); setErrorMsg(null); }}>
      <DialogTrigger render={
        <Button size="sm" className="bg-indigo-500 hover:bg-indigo-600 text-white rounded-lg flex items-center gap-1 text-xs">
          <Plus className="h-3 w-3" />
          Add Goal
        </Button>
      } />
      <DialogContent className="bg-zinc-950 border border-white/10 text-white sm:max-w-[425px] rounded-2xl">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold bg-gradient-to-r from-white to-zinc-400 bg-clip-text text-transparent">
            New Savings Goal
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-zinc-300">Goal Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Liburan ke Jepang"
              className="w-full bg-zinc-900 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-zinc-300">Target Amount</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500 text-sm font-medium">
                {userCurrency === "IDR" ? "Rp" : userCurrency}
              </span>
              <input
                type="text"
                required
                value={targetAmount ? new Intl.NumberFormat("id-ID").format(Number(targetAmount)) : ""}
                onChange={(e) => handleAmountChange(e, setTargetAmount)}
                placeholder="20.000.000"
                className="w-full bg-zinc-900 border border-white/10 rounded-xl pl-12 pr-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
              />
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
              className="text-zinc-400 hover:text-white hover:bg-white/5 rounded-xl"
            >
              Cancel
            </Button>
            <Button 
              type="submit" 
              disabled={isPending}
              className="bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl px-6"
            >
              {isPending ? "Saving..." : "Create Goal"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
