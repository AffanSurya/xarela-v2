"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { addMutualFundDividendAction } from "@/app/(dashboard)/dashboard/mutual-funds/dividend-actions";
import { Gift, Loader2 } from "lucide-react";
import { CurrencyInput } from "@/components/ui/currency-input";
import { useI18n } from "@/components/providers/I18nProvider";

interface Wallet {
  id: string;
  name: string;
  balance: string;
  currency: string;
}

interface MutualFundDividendModalProps {
  assetId: string;
  fundName: string;
  currency: string;
  wallets: Wallet[];
}

export function MutualFundDividendModal({ assetId, fundName, currency, wallets }: MutualFundDividendModalProps) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [dividendType, setDividendType] = useState<"tunai" | "reinvest" | "hold">("hold");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    
    const payload = {
      assetId,
      amount: Number(formData.get("amount")),
      currency,
      date: new Date(formData.get("date") as string),
      addToWalletId: dividendType === "tunai" ? (formData.get("walletId") as string) : undefined,
      reinvestUnits: dividendType === "reinvest" ? Number(formData.get("reinvestUnits")) : undefined,
    };
    
    const res = await addMutualFundDividendAction(payload);
    setLoading(false);
    
    if (res.success) {
      setOpen(false);
      setDividendType("hold"); // reset
    } else {
      alert("Gagal mencatat dividen: " + res.error?.message);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={
        <Button size="icon" variant="ghost" className="h-8 w-8 text-emerald-400 hover:text-emerald-300 hover:bg-emerald-400/10 rounded-lg">
          <Gift className="h-4 w-4" />
          <span className="sr-only">Catat Dividen</span>
        </Button>
      } />
      <DialogContent className="sm:max-w-[425px] bg-zinc-950 border-white/10 text-white max-h-[90vh] overflow-y-auto custom-scrollbar">
        <DialogHeader>
          <DialogTitle>Dividen / Pembagian Hasil</DialogTitle>
          <p className="text-sm text-zinc-400">{fundName}</p>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4 pt-2">
          
          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-300">Nominal Dividen (Total)</label>
            <CurrencyInput name="amount" decimals placeholder="Misal: 50000" required className="bg-zinc-900 border-white/10 text-white placeholder:text-zinc-500 font-mono text-lg" />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-300">Tanggal Pembagian</label>
            <input 
              type="date" 
              name="date" 
              required 
              defaultValue={new Date().toISOString().split('T')[0]}
              className="flex h-10 w-full rounded-md border border-white/10 bg-zinc-900 px-3 py-2 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:cursor-not-allowed disabled:opacity-50 [&::-webkit-calendar-picker-indicator]:invert"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-300">Tipe Pembagian</label>
            <div className="grid grid-cols-1 gap-2">
              <label className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${dividendType === "hold" ? "border-emerald-500 bg-emerald-500/10" : "border-white/10 bg-zinc-900/50 hover:bg-zinc-900"}`}>
                <input type="radio" name="divType" value="hold" checked={dividendType === "hold"} onChange={() => setDividendType("hold")} className="accent-emerald-500" />
                <div className="flex flex-col">
                  <span className="text-sm font-medium text-zinc-200">Biarkan di Broker</span>
                  <span className="text-xs text-zinc-500">Hanya mencatat riwayat passive income</span>
                </div>
              </label>

              <label className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${dividendType === "reinvest" ? "border-emerald-500 bg-emerald-500/10" : "border-white/10 bg-zinc-900/50 hover:bg-zinc-900"}`}>
                <input type="radio" name="divType" value="reinvest" checked={dividendType === "reinvest"} onChange={() => setDividendType("reinvest")} className="accent-emerald-500" />
                <div className="flex flex-col">
                  <span className="text-sm font-medium text-zinc-200">Re-investasi (Tambah Unit)</span>
                  <span className="text-xs text-zinc-500">Menambah unit reksadana otomatis</span>
                </div>
              </label>

              <label className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${dividendType === "tunai" ? "border-emerald-500 bg-emerald-500/10" : "border-white/10 bg-zinc-900/50 hover:bg-zinc-900"}`}>
                <input type="radio" name="divType" value="tunai" checked={dividendType === "tunai"} onChange={() => setDividendType("tunai")} className="accent-emerald-500" />
                <div className="flex flex-col">
                  <span className="text-sm font-medium text-zinc-200">Cairkan Tunai</span>
                  <span className="text-xs text-zinc-500">Menambah saldo dompet (Fiat)</span>
                </div>
              </label>
            </div>
          </div>

          {dividendType === "tunai" && wallets.length > 0 && (
            <div className="space-y-2 p-3 bg-zinc-900/50 rounded-xl border border-white/5 animate-in slide-in-from-top-2">
              <label className="text-xs font-medium text-zinc-400">Pilih Dompet Tujuan</label>
              <select
                name="walletId"
                className="w-full bg-zinc-950 border border-white/10 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                required={dividendType === "tunai"}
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

          {dividendType === "reinvest" && (
            <div className="space-y-2 p-3 bg-zinc-900/50 rounded-xl border border-white/5 animate-in slide-in-from-top-2">
              <label className="text-xs font-medium text-zinc-400">Jumlah Unit Tambahan</label>
              <CurrencyInput name="reinvestUnits" decimals placeholder="Misal: 10.55" required={dividendType === "reinvest"} className="bg-zinc-950 border-white/10 text-white placeholder:text-zinc-500" />
              <p className="text-[10px] text-zinc-500">Sistem akan otomatis menghitung Harga per Unit dari Total Nominal dividen dibagi Jumlah Unit.</p>
            </div>
          )}

          {dividendType === "tunai" && wallets.length === 0 && (
            <p className="text-xs text-rose-400">Anda belum memiliki dompet untuk menerima pencairan tunai.</p>
          )}

          <div className="pt-4 flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)} className="text-zinc-400 hover:text-white">
              Batal
            </Button>
            <Button type="submit" disabled={loading} className="bg-emerald-600 hover:bg-emerald-700 text-white">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Simpan Dividen"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
