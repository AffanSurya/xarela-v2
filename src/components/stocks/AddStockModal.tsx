"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { addStockAssetAction } from "@/app/(dashboard)/dashboard/stocks/actions";
import { Plus, Loader2 } from "lucide-react";

export function AddStockModal() {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    
    const res = await addStockAssetAction(formData);
    setLoading(false);
    
    if (res.success) {
      setOpen(false);
    } else {
      alert("Failed to add stock: " + res.error);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={
        <Button className="bg-white text-black hover:bg-zinc-200">
          <Plus className="h-4 w-4 mr-2" /> Add Stock
        </Button>
      } />
      <DialogContent className="sm:max-w-[425px] bg-zinc-950 border-white/10 text-white">
        <DialogHeader>
          <DialogTitle>Add Manual Stock</DialogTitle>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4 pt-4">
          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-300">Broker Name (Optional)</label>
            <Input name="brokerName" placeholder="e.g. Stockbit, Ajaib" className="bg-zinc-900 border-white/10 text-white placeholder:text-zinc-500" />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-300">Ticker Symbol</label>
            <Input name="ticker" placeholder="e.g. BBCA, GOTO" required className="bg-zinc-900 border-white/10 text-white placeholder:text-zinc-500 uppercase" />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-zinc-300">Total Lots</label>
              <Input name="lots" type="number" step="1" min="1" placeholder="e.g. 10" required className="bg-zinc-900 border-white/10 text-white placeholder:text-zinc-500" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-zinc-300">Avg Buy Price</label>
              <Input name="averageBuyPrice" type="number" step="any" min="1" placeholder="e.g. 9500" required className="bg-zinc-900 border-white/10 text-white placeholder:text-zinc-500" />
            </div>
          </div>
          <p className="text-xs text-zinc-500">1 Lot = 100 Shares. Market price will be auto-synced.</p>

          <Button type="submit" disabled={loading} className="w-full bg-blue-600 hover:bg-blue-700 text-white">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save Stock"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
