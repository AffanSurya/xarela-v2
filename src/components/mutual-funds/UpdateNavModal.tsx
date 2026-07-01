"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { updateNavAction } from "@/app/(dashboard)/dashboard/mutual-funds/actions";
import { Loader2 } from "lucide-react";
import { CurrencyInput } from "@/components/ui/currency-input";

interface UpdateNavModalProps {
  id: string;
  fundName: string;
  currentNav: number;
  navDate: Date | null;
  fundCode?: string | null;
}

export function UpdateNavModal({ id, fundName, currentNav, navDate, fundCode }: UpdateNavModalProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    const newNav = Number(formData.get("newNav"));
    const newFundCode = formData.get("fundCode") as string;
    
    const res = await updateNavAction(id, newNav, newFundCode);
    setLoading(false);
    
    if (res.success) {
      setOpen(false);
    } else {
      alert("Failed to update NAV: " + res.error.message);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={
        <Button variant="ghost" size="sm" className="h-8 text-xs bg-white/5 hover:bg-white/10 text-zinc-300">
          Update NAB
        </Button>
      } />
      <DialogContent className="sm:max-w-[400px] bg-zinc-950 border-white/10 text-white">
        <DialogHeader>
          <DialogTitle>Update NAB — {fundName}</DialogTitle>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4 pt-4">
          <div className="p-3 bg-zinc-900 border border-white/5 rounded-xl space-y-1">
            <div className="flex justify-between text-sm">
              <span className="text-zinc-400">NAB Saat Ini:</span>
              <span className="font-medium">Rp {currentNav.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 4 })}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-zinc-400">Terakhir Update:</span>
              <span className="font-medium">
                {navDate ? navDate.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }) : "-"}
              </span>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-300">NAB Baru (Rp)</label>
            <CurrencyInput name="newNav" decimals defaultValue={currentNav} placeholder="e.g. 1255.1234" required className="bg-zinc-900 border-white/10 text-white placeholder:text-zinc-500" />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-300">URL Auto-Sync (Opsional)</label>
            <input 
              type="text" 
              name="fundCode" 
              defaultValue={fundCode || ""} 
              placeholder="Paste URL halaman reksadana (Misal: https://bibit.id/...)" 
              className="flex h-10 w-full rounded-md border border-white/10 bg-zinc-900 px-3 py-2 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-teal-600" 
            />
            <p className="text-[10px] text-zinc-500">Jika diisi dengan URL Bibit, NAB akan otomatis diperbarui setiap hari.</p>
          </div>
          
          <div className="pt-2 flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)} className="text-zinc-400 hover:text-white">
              Cancel
            </Button>
            <Button type="submit" disabled={loading} className="bg-teal-600 hover:bg-teal-700 text-white">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Update NAB"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
