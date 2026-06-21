"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { addManualCryptoAsset } from "@/app/(dashboard)/dashboard/crypto/actions";
import { Plus, Loader2 } from "lucide-react";
import { useI18n } from "@/components/providers/I18nProvider";

const POPULAR_COINS = ["BTC", "ETH", "USDT", "USDC", "BNB", "SOL", "XRP", "ADA", "DOGE", "TON", "MATIC", "POL", "DOT"];

interface AddCryptoAssetModalProps {
  connectionId: string;
}

export function AddCryptoAssetModal({ connectionId }: AddCryptoAssetModalProps) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    const symbol = formData.get("symbol") as string;
    const balance = formData.get("balance") as string;
    
    const res = await addManualCryptoAsset(connectionId, symbol, balance);
    setLoading(false);
    
    if (res.success) {
      setOpen(false);
    } else {
      alert("Failed to add asset: " + res.error);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={
        <Button size="sm" variant="ghost" className="text-zinc-400 hover:text-white hover:bg-white/10 rounded-xl">
          <Plus className="h-4 w-4" />
        </Button>
      } />
      <DialogContent className="sm:max-w-[400px] bg-zinc-950 border-white/10 text-white">
        <DialogHeader>
          <DialogTitle>{t("dashboard.wealth.add_manual_asset") || "Add Manual Asset"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4 pt-4">
          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-300">{t("dashboard.wealth.coin_symbol") || "Coin Symbol"}</label>
            <Input 
              name="symbol" 
              list="popular-coins"
              placeholder="e.g. BTC, ETH" 
              required 
              className="bg-zinc-900 border-white/10 text-white uppercase placeholder:normal-case placeholder:text-zinc-500" 
              onChange={(e) => { e.target.value = e.target.value.toUpperCase(); }}
            />
            <datalist id="popular-coins">
              {POPULAR_COINS.map(coin => (
                <option key={coin} value={coin} />
              ))}
            </datalist>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-300">{t("dashboard.wealth.balance") || "Balance"}</label>
            <Input 
              name="balance" 
              type="number"
              step="any"
              min="0"
              placeholder="0.00" 
              required 
              className="bg-zinc-900 border-white/10 text-white placeholder:text-zinc-500 font-mono" 
            />
          </div>

          <Button type="submit" disabled={loading} className="w-full bg-blue-600 hover:bg-blue-700 text-white">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : (t("common.save") || "Save Asset")}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
