"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { addMutualFundTransactionAction } from "@/app/(dashboard)/dashboard/mutual-funds/actions";
import { Loader2, Plus, Minus } from "lucide-react";
import { CurrencyInput } from "@/components/ui/currency-input";
import { useI18n } from "@/components/providers/I18nProvider";

interface Wallet {
  id: string;
  name: string;
  balance: string;
  currency: string;
}

interface MutualFundTransactionModalProps {
  assetId: string;
  fundName: string;
  currency: string;
  wallets: Wallet[];
  triggerElement?: React.ReactElement;
}

export function MutualFundTransactionModal({ assetId, fundName, currency, wallets, triggerElement }: MutualFundTransactionModalProps) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [type, setType] = useState<"BUY" | "SELL">("BUY");

  const [isAutoDeduct, setIsAutoDeduct] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    
    const payload = {
      assetId,
      type,
      units: Number(formData.get("units")),
      pricePerUnit: Number(formData.get("pricePerUnit")),
      feeAmount: Number(formData.get("feeAmount") || 0),
      date: new Date(formData.get("date") as string),
      addToWalletId: type === "SELL" && isAutoDeduct ? (formData.get("walletId") as string) : undefined,
    };
    
    const res = await addMutualFundTransactionAction(payload);
    setLoading(false);
    
    if (res.success) {
      setOpen(false);
    } else {
      alert("Gagal menyimpan transaksi: " + res.error.message);
    }
  }

  const today = new Date().toISOString().split("T")[0];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={
        triggerElement || (
          <Button size="sm" variant="outline" className="bg-zinc-900 border-white/10 text-xs">
            Transaksi Baru
          </Button>
        )
      } />
      <DialogContent className="sm:max-w-[420px] bg-zinc-950 border-white/10 text-white max-h-[90vh] overflow-y-auto custom-scrollbar">
        <DialogHeader>
          <DialogTitle>Transaksi Reksadana</DialogTitle>
          <p className="text-sm text-zinc-400">{fundName}</p>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4 pt-2">
          
          <div className="flex bg-zinc-900 p-1 rounded-lg border border-white/10">
            <button
              type="button"
              onClick={() => setType("BUY")}
              className={`flex-1 flex items-center justify-center py-1.5 text-xs font-medium rounded-md transition-colors ${type === "BUY" ? "bg-emerald-500/20 text-emerald-400" : "text-zinc-500 hover:text-zinc-300"}`}
            >
              <Plus className="h-3 w-3 mr-1" /> Beli / Top Up
            </button>
            <button
              type="button"
              onClick={() => setType("SELL")}
              className={`flex-1 flex items-center justify-center py-1.5 text-xs font-medium rounded-md transition-colors ${type === "SELL" ? "bg-rose-500/20 text-rose-400" : "text-zinc-500 hover:text-zinc-300"}`}
            >
              <Minus className="h-3 w-3 mr-1" /> Jual / Redemption
            </button>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-300">Tanggal Transaksi</label>
            <Input 
              type="date" 
              name="date" 
              defaultValue={today} 
              required 
              className="bg-zinc-900 border-white/10 text-white [&::-webkit-calendar-picker-indicator]:invert" 
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-zinc-300">Jumlah Unit</label>
              <CurrencyInput name="units" decimals placeholder="0.0000" required className="bg-zinc-900 border-white/10 text-white placeholder:text-zinc-500" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-zinc-300">Harga per Unit (NAB)</label>
              <CurrencyInput name="pricePerUnit" decimals placeholder="0.00" required className="bg-zinc-900 border-white/10 text-white placeholder:text-zinc-500" />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-300">Biaya Admin / Pajak (Opsional)</label>
            <CurrencyInput name="feeAmount" placeholder="0" className="bg-zinc-900 border-white/10 text-white placeholder:text-zinc-500" />
          </div>

          {type === "SELL" && (
            <div className="space-y-3 p-3 bg-zinc-900/50 rounded-xl border border-white/5 mt-4">
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id={`autoAddWallet-${assetId}`}
                  checked={isAutoDeduct}
                  onChange={(e) => setIsAutoDeduct(e.target.checked)}
                  className="rounded border-white/10 bg-zinc-950 text-emerald-600 focus:ring-emerald-600 focus:ring-offset-zinc-900"
                />
                <label htmlFor={`autoAddWallet-${assetId}`} className="text-sm text-zinc-300">
                  Cairkan hasil penjualan ke dompet
                </label>
              </div>
              {isAutoDeduct && wallets.length > 0 && (
                <div className="space-y-2 pl-6">
                  <label className="text-xs font-medium text-zinc-400">Pilih Dompet Tujuan</label>
                  <select
                    name="walletId"
                    className="w-full bg-zinc-950 border border-white/10 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                    required={isAutoDeduct}
                  >
                    <option value="">Pilih Dompet...</option>
                    {wallets.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name} ({w.currency} {Number(w.balance).toLocaleString('id-ID')})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}
          
          <div className="pt-2 flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)} className="text-zinc-400 hover:text-white">
              Batal
            </Button>
            <Button type="submit" disabled={loading} className={`${type === "BUY" ? "bg-emerald-600 hover:bg-emerald-700" : "bg-rose-600 hover:bg-rose-700"} text-white`}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Simpan Transaksi"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
