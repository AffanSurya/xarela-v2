"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { addStockSplitAction } from "@/app/(dashboard)/dashboard/stocks/actions";
import { Loader2, SplitSquareHorizontal, Merge } from "lucide-react";
import { useI18n } from "@/components/providers/I18nProvider";

interface StockSplitModalProps {
  assetId: string;
  ticker: string;
  triggerElement?: React.ReactElement;
}

export function StockSplitModal({ assetId, ticker, triggerElement }: StockSplitModalProps) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [type, setType] = useState<"SPLIT" | "REVERSE_SPLIT">("SPLIT");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    
    const payload = {
      assetId,
      type,
      ratioMultiplier: Number(formData.get("ratioMultiplier")),
      date: new Date(formData.get("date") as string),
    };
    
    const res = await addStockSplitAction(payload);
    setLoading(false);
    
    if (res.success) {
      setOpen(false);
    } else {
      alert("Gagal memproses aksi korporasi: " + res.error);
    }
  }

  const today = new Date().toISOString().split("T")[0];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={
        triggerElement || (
          <Button size="sm" variant="outline" className="bg-zinc-900 border-white/10 text-xs">
            Corporate Action
          </Button>
        )
      } />
      <DialogContent className="sm:max-w-[420px] bg-zinc-950 border-white/10 text-white">
        <DialogHeader>
          <DialogTitle>Corporate Action</DialogTitle>
          <p className="text-sm text-zinc-400">{ticker}</p>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4 pt-2">
          
          <div className="flex bg-zinc-900 p-1 rounded-lg border border-white/10">
            <button
              type="button"
              onClick={() => setType("SPLIT")}
              className={`flex-1 flex items-center justify-center py-1.5 text-xs font-medium rounded-md transition-colors ${type === "SPLIT" ? "bg-blue-500/20 text-blue-400" : "text-zinc-500 hover:text-zinc-300"}`}
            >
              <SplitSquareHorizontal className="h-3 w-3 mr-1" /> Stock Split
            </button>
            <button
              type="button"
              onClick={() => setType("REVERSE_SPLIT")}
              className={`flex-1 flex items-center justify-center py-1.5 text-xs font-medium rounded-md transition-colors ${type === "REVERSE_SPLIT" ? "bg-amber-500/20 text-amber-400" : "text-zinc-500 hover:text-zinc-300"}`}
            >
              <Merge className="h-3 w-3 mr-1" /> Reverse Split
            </button>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-300">Tanggal Efektif</label>
            <Input 
              type="date" 
              name="date" 
              defaultValue={today} 
              required 
              className="bg-zinc-900 border-white/10 text-white [&::-webkit-calendar-picker-indicator]:invert" 
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-300">
              {type === "SPLIT" ? "Rasio Pecah (Misal: 5 untuk 1:5)" : "Rasio Gabung (Misal: 5 untuk 5:1)"}
            </label>
            <Input 
              type="number" 
              name="ratioMultiplier"
              step="any"
              min="1.0001"
              placeholder={type === "SPLIT" ? "Misal: 5" : "Misal: 10"} 
              required 
              className="bg-zinc-900 border-white/10 text-white placeholder:text-zinc-500" 
            />
            <p className="text-xs text-zinc-500 mt-1">
              {type === "SPLIT" 
                ? "Jumlah lembar saham akan dikalikan dengan angka ini, dan harga rata-rata akan dibagi." 
                : "Jumlah lembar saham akan dibagi dengan angka ini, dan harga rata-rata akan dikalikan."}
            </p>
          </div>
          
          <div className="pt-2 flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)} className="text-zinc-400 hover:text-white">
              Batal
            </Button>
            <Button type="submit" disabled={loading} className={`${type === "SPLIT" ? "bg-blue-600 hover:bg-blue-700" : "bg-amber-600 hover:bg-amber-700"} text-white`}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Terapkan"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
