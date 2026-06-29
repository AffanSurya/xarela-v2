"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { addDividendAction } from "@/app/(dashboard)/dashboard/stocks/dividend-actions";
import { Gift, Loader2 } from "lucide-react";
import { CurrencyInput } from "@/components/ui/currency-input";
import { useI18n } from "@/components/providers/I18nProvider";

interface Wallet {
  id: string;
  name: string;
  balance: string;
  currency: string;
}

interface DividendModalProps {
  assetName: string;
  sharesOwned: number; // raw shares (not lots)
  market: "IDX" | "US";
  currency: string;
  wallets: Wallet[];
}

export function DividendModal({ assetName, sharesOwned, market, currency, wallets }: DividendModalProps) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isAutoDeduct, setIsAutoDeduct] = useState(false);

  const ownedLabel = market === "IDX" ? `${(sharesOwned / 100).toLocaleString("id-ID")} Lot` : `${sharesOwned.toLocaleString("id-ID")} Shares`;

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    
    const payload = {
      assetName,
      amount: Number(formData.get("amount")),
      currency,
      date: new Date(formData.get("date") as string),
      walletId: isAutoDeduct ? (formData.get("walletId") as string) : undefined,
    };
    
    const res = await addDividendAction(payload);
    setLoading(false);
    
    if (res.success) {
      setOpen(false);
      setIsAutoDeduct(false); // reset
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
      <DialogContent className="sm:max-w-[425px] bg-zinc-950 border-white/10 text-white">
        <DialogHeader>
          <DialogTitle>Catat Dividen {assetName}</DialogTitle>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4 pt-4">
          <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex items-center justify-between">
            <span className="text-xs text-emerald-400 font-medium">Kepemilikan Saat Ini</span>
            <span className="text-sm font-bold text-emerald-300">{ownedLabel}</span>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-300">Nominal Dividen (Net setelah pajak)</label>
            <CurrencyInput name="amount" decimals placeholder="Misal: 50000" required className="bg-zinc-900 border-white/10 text-white placeholder:text-zinc-500 font-mono text-lg" />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-300">Tanggal Pembagian</label>
            <input 
              type="date" 
              name="date" 
              required 
              defaultValue={new Date().toISOString().split('T')[0]}
              className="flex h-10 w-full rounded-md border border-white/10 bg-zinc-900 px-3 py-2 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
            />
          </div>

          <div className="space-y-3 p-3 bg-zinc-900/50 rounded-xl border border-white/5 mt-4">
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id={`autoDeductDiv-${assetName}`}
                checked={isAutoDeduct}
                onChange={(e) => setIsAutoDeduct(e.target.checked)}
                className="rounded border-white/10 bg-zinc-950 text-emerald-600 focus:ring-emerald-600 focus:ring-offset-zinc-900"
              />
              <label htmlFor={`autoDeductDiv-${assetName}`} className="text-sm text-zinc-300">
                Cairkan otomatis ke dompet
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
            {isAutoDeduct && wallets.length === 0 && (
              <p className="text-xs text-rose-400 pl-6">Anda belum memiliki dompet. Silakan buat dompet terlebih dahulu.</p>
            )}
          </div>

          <div className="pt-2 flex justify-end gap-2">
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
