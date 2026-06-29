"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { addMutualFundAction } from "@/app/(dashboard)/dashboard/mutual-funds/actions";
import { Plus, Loader2 } from "lucide-react";
import { CurrencyInput } from "@/components/ui/currency-input";
import { useI18n } from "@/components/providers/I18nProvider";

export function AddMutualFundModal({ wallets = [] }: { wallets?: { id: string, name: string, balance: string, currency: string }[] }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [fundType, setFundType] = useState<"PASAR_UANG" | "PENDAPATAN_TETAP" | "CAMPURAN" | "SAHAM" | "INDEX">("PASAR_UANG");
  const [platform, setPlatform] = useState("Bibit");
  const [isAutoDeduct, setIsAutoDeduct] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    
    const payload = {
      fundName: formData.get("fundName") as string,
      managerName: formData.get("managerName") as string,
      fundType,
      platform,
      fundCode: formData.get("fundCode") as string | undefined,
      totalUnits: Number(formData.get("totalUnits")),
      totalInvested: Number(formData.get("totalInvested")),
      currentNav: Number(formData.get("currentNav")),
      deductWalletId: isAutoDeduct ? (formData.get("deductWalletId") as string) : undefined,
    };
    
    const res = await addMutualFundAction(payload);
    setLoading(false);
    
    if (res.success) {
      setOpen(false);
    } else {
      alert("Failed to add mutual fund: " + res.error.message);
    }
  }

  const TYPES = [
    { value: "PASAR_UANG", label: "RDPU", color: "emerald" },
    { value: "PENDAPATAN_TETAP", label: "RDPT", color: "amber" },
    { value: "CAMPURAN", label: "Campuran", color: "orange" },
    { value: "SAHAM", label: "Saham", color: "rose" },
    { value: "INDEX", label: "Index", color: "blue" },
  ] as const;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={
        <Button className="bg-white text-black hover:bg-zinc-200">
          <Plus className="h-4 w-4 mr-2" /> {t("dashboard.wealth.add_mutual_fund") || "Tambah Reksadana"}
        </Button>
      } />
      <DialogContent className="sm:max-w-[450px] bg-zinc-950 border-white/10 text-white max-h-[90vh] overflow-y-auto custom-scrollbar">
        <DialogHeader>
          <DialogTitle>{t("dashboard.wealth.add_manual_mf") || "Tambah Reksadana Manual"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4 pt-4">
          
          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-300">Kode Produk / URL (Opsional)</label>
            <Input name="fundCode" placeholder="Kode untuk Auto-Sync NAV (Misal: SUCOR_MM)" className="bg-zinc-900 border-white/10 text-white placeholder:text-zinc-500" />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-300">Platform Pembelian</label>
            <div className="flex gap-2">
              {["Bibit", "Bareksa", "Ajaib", "Lainnya"].map(p => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPlatform(p)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${platform === p ? 'bg-teal-500/20 text-teal-400 border-teal-500/50' : 'bg-zinc-900 text-zinc-400 border-white/10 hover:bg-zinc-800'}`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-300">Jenis Reksadana</label>
            <div className="grid grid-cols-3 gap-2">
              {TYPES.map((type) => {
                let colorClass = 'bg-zinc-900 text-zinc-400 border-white/10 hover:bg-zinc-800';
                if (fundType === type.value) {
                  if (type.color === 'emerald') colorClass = 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50';
                  if (type.color === 'amber') colorClass = 'bg-amber-500/20 text-amber-400 border-amber-500/50';
                  if (type.color === 'orange') colorClass = 'bg-orange-500/20 text-orange-400 border-orange-500/50';
                  if (type.color === 'rose') colorClass = 'bg-rose-500/20 text-rose-400 border-rose-500/50';
                  if (type.color === 'blue') colorClass = 'bg-blue-500/20 text-blue-400 border-blue-500/50';
                }
                return (
                  <button
                    key={type.value}
                    type="button"
                    onClick={() => setFundType(type.value)}
                    className={`px-2 py-2 rounded-lg text-xs font-bold border transition-colors ${colorClass}`}
                  >
                    {type.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-300">Nama Produk Reksadana</label>
            <Input name="fundName" placeholder="e.g. Sucorinvest Sharia Money Market Fund" required className="bg-zinc-900 border-white/10 text-white placeholder:text-zinc-500" />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-300">Manajer Investasi (Opsional)</label>
            <Input name="managerName" placeholder="e.g. Sucorinvest Asset Management" className="bg-zinc-900 border-white/10 text-white placeholder:text-zinc-500" />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-zinc-300">Total Unit Penyertaan</label>
              <CurrencyInput name="totalUnits" decimals placeholder=" e.g. 1523.4567" required className="bg-zinc-900 border-white/10 text-white placeholder:text-zinc-500" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-zinc-300">Total Investasi (Rp)</label>
              <CurrencyInput name="totalInvested" placeholder=" e.g. 5000000" required className="bg-zinc-900 border-white/10 text-white placeholder:text-zinc-500" />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-300">NAB/Unit Terkini </label>
            <CurrencyInput name="currentNav" decimals placeholder=" e.g. 1250.5432" required className="bg-zinc-900 border-white/10 text-white placeholder:text-zinc-500" />
          </div>
          
          <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-xl">
            <p className="text-xs text-blue-400">
              ℹ️ Masukkan data persis seperti yang tertera di aplikasi Bibit atau platform investasi Anda.
            </p>
          </div>

          <div className="space-y-3 p-3 bg-zinc-900/50 rounded-xl border border-white/5">
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="autoDeductMf"
                checked={isAutoDeduct}
                onChange={(e) => setIsAutoDeduct(e.target.checked)}
                className="rounded border-white/10 bg-zinc-950 text-blue-600 focus:ring-blue-600 focus:ring-offset-zinc-900"
              />
              <label htmlFor="autoDeductMf" className="text-sm text-zinc-300">
                Catat otomatis sebagai pengeluaran dari dompet
              </label>
            </div>
            {isAutoDeduct && wallets.length > 0 && (
              <div className="space-y-2 pl-6">
                <label className="text-xs font-medium text-zinc-400">Pilih Dompet Sumber Dana</label>
                <select
                  name="deductWalletId"
                  className="w-full bg-zinc-950 border border-white/10 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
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
              Cancel
            </Button>
            <Button type="submit" disabled={loading} className="bg-teal-600 hover:bg-teal-700 text-white">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : (t("common.save") || "Simpan")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
