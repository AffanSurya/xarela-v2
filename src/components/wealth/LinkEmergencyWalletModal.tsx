"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { linkEmergencyWalletAction } from "@/actions/emergency-fund";
import { Loader2, Link2 } from "lucide-react";

interface Wallet {
  id: string;
  name: string;
  balance: string | number;
}

interface LinkEmergencyWalletModalProps {
  goalId: string;
  wallets: Wallet[];
  currentLinkedWalletId?: string | null;
}

export function LinkEmergencyWalletModal({ goalId, wallets, currentLinkedWalletId }: LinkEmergencyWalletModalProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [selectedWalletId, setSelectedWalletId] = useState<string>(currentLinkedWalletId || "");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    
    // If user selects empty string, it means unlinking
    const res = await linkEmergencyWalletAction(goalId, selectedWalletId === "" ? null : selectedWalletId);
    setLoading(false);
    
    if (res.success) {
      setOpen(false);
    } else {
      alert("Gagal menautkan dompet: " + res.error?.message);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={
        <Button size="sm" variant="outline" className="bg-zinc-900 border-white/10 text-xs w-full mt-2">
          <Link2 className="h-3 w-3 mr-2" />
          {currentLinkedWalletId ? "Ubah Dompet Tautan" : "Tautkan Dompet Spesifik"}
        </Button>
      } />
      <DialogContent className="sm:max-w-[420px] bg-zinc-950 border-white/10 text-white">
        <DialogHeader>
          <DialogTitle>Tautkan Dompet</DialogTitle>
          <p className="text-sm text-zinc-400">
            Pilih dompet yang secara khusus dialokasikan untuk Dana Darurat. Saldo Dana Darurat akan selalu sinkron dengan saldo dompet ini.
          </p>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4 pt-4">
          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-300">Pilih Rekening / Dompet</label>
            <select
              value={selectedWalletId}
              onChange={(e) => setSelectedWalletId(e.target.value)}
              className="w-full bg-zinc-900 border border-white/10 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-rose-600"
            >
              <option value="">-- Virtual Mingling (Tanpa Tautan) --</option>
              {wallets.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name} (Rp {Number(w.balance).toLocaleString('id-ID')})
                </option>
              ))}
            </select>
          </div>
          
          <div className="pt-2 flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)} className="text-zinc-400 hover:text-white">
              Batal
            </Button>
            <Button type="submit" disabled={loading} className="bg-rose-600 hover:bg-rose-700 text-white">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Simpan Tautan"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
