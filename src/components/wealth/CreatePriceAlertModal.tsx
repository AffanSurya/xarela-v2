"use client";

import { useState, useTransition } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
} from "@/components/ui/dialog";
import { Bell, Loader2, Target, TrendingUp, TrendingDown } from "lucide-react";
import { createPriceAlertAction } from "@/actions/alerts";
import { CurrencyInput } from "@/components/ui/currency-input";

interface CreatePriceAlertModalProps {
  assetType: "CRYPTO" | "STOCK";
}

export function CreatePriceAlertModal({ assetType }: CreatePriceAlertModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const [symbol, setSymbol] = useState("");
  const [targetPrice, setTargetPrice] = useState("");
  const [condition, setCondition] = useState<"ABOVE" | "BELOW">("ABOVE");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    startTransition(async () => {
      const res = await createPriceAlertAction({
        assetType,
        symbol: symbol.toUpperCase(),
        targetPrice: Number(targetPrice),
        condition,
      });

      if (res.success) {
        setIsOpen(false);
        setSymbol("");
        setTargetPrice("");
        setCondition("ABOVE");
      } else {
        setError(res.error.message || "Failed to create alert");
      }
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger className={buttonVariants({ variant: "outline", size: "sm" }) + " bg-zinc-900 border-white/10 text-zinc-300 hover:text-white hover:bg-zinc-800"}>
        <Bell className="h-4 w-4 mr-2" />
        Add Alert
      </DialogTrigger>
      <DialogContent className="bg-zinc-950 border border-white/10 text-white sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Target className="h-5 w-5 text-indigo-400" />
            New {assetType === "CRYPTO" ? "Crypto" : "Stock"} Alert
          </DialogTitle>
          <DialogDescription className="text-zinc-400">
            Get notified via email when the price hits your target.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div className="space-y-2">
            <label className="text-xs font-semibold text-zinc-400">Asset Symbol</label>
            <Input
              required
              placeholder={assetType === "CRYPTO" ? "BTC, ETH, SHIB..." : "AAPL, TSLA, GOTO..."}
              value={symbol}
              onChange={(e) => setSymbol(e.target.value.toUpperCase())}
              className="bg-zinc-900 border-white/10 text-white placeholder:text-zinc-600 focus-visible:ring-indigo-500 font-mono uppercase"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-zinc-400">Target Condition</label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value as "ABOVE" | "BELOW")}
                className="w-full h-10 px-3 py-2 bg-zinc-900 border border-white/10 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
              >
                <option value="ABOVE">Rise Above (Take Profit / Breakout)</option>
                <option value="BELOW">Drop Below (Cut Loss / Buy Zone)</option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold text-zinc-400">Target Price (USD)</label>
              <CurrencyInput
                required
                min="0"
                decimals
                placeholder="0.00"
                value={targetPrice}
                onValueChange={(values) => setTargetPrice(values.value)}
                className="bg-zinc-900 border-white/10 text-white font-mono placeholder:text-zinc-600 focus-visible:ring-indigo-500"
              />
            </div>
          </div>

          {error && <p className="text-rose-500 text-xs font-medium bg-rose-500/10 p-2 rounded-lg border border-rose-500/20">{error}</p>}

          <Button type="submit" disabled={isPending} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white">
            {isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Bell className="h-4 w-4 mr-2" />}
            {isPending ? "Creating..." : "Set Price Alert"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
