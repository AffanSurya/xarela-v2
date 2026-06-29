"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { addStockAssetAction } from "@/app/(dashboard)/dashboard/stocks/actions";
import { Plus, Loader2 } from "lucide-react";
import { CurrencyInput } from "@/components/ui/currency-input";
import { useI18n } from "@/components/providers/I18nProvider";

export function AddStockModal({ wallets = [] }: { wallets?: { id: string, name: string, balance: string, currency: string }[] }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [market, setMarket] = useState<"IDX" | "US">("IDX");
  const [isAutoDeduct, setIsAutoDeduct] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    formData.append("market", market);
    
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
          <Plus className="h-4 w-4 mr-2" /> {t("dashboard.wealth.add_stock") || "Add Stock"}
        </Button>
      } />
      <DialogContent className="sm:max-w-[425px] bg-zinc-950 border-white/10 text-white">
        <DialogHeader>
          <DialogTitle>{t("dashboard.wealth.add_manual_stock") || "Add Manual Stock"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4 pt-4">
          {/* Market Toggle */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-300">{t("dashboard.wealth.market") || "Market"}</label>
            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                onClick={() => setMarket("IDX")}
                className={`rounded-xl py-5 font-bold text-sm ${market === "IDX" ? "bg-blue-600 hover:bg-blue-700 text-white" : "bg-zinc-900 hover:bg-zinc-800 text-zinc-400"}`}
              >
                🇮🇩 {t("dashboard.wealth.idx") || "IDX (Indonesia)"}
              </Button>
              <Button
                type="button"
                onClick={() => setMarket("US")}
                className={`rounded-xl py-5 font-bold text-sm ${market === "US" ? "bg-blue-600 hover:bg-blue-700 text-white" : "bg-zinc-900 hover:bg-zinc-800 text-zinc-400"}`}
              >
                🇺🇸 {t("dashboard.wealth.us_market") || "US (NYSE/NASDAQ)"}
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-300">{t("dashboard.wealth.broker_name") || "Broker Name (Optional)"}</label>
            <Input name="brokerName" placeholder={market === "IDX" ? "e.g. Stockbit, Ajaib" : "e.g. GoTrade, eToro"} className="bg-zinc-900 border-white/10 text-white placeholder:text-zinc-500" />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-300">{t("dashboard.wealth.ticker") || "Ticker Symbol"}</label>
            <Input name="ticker" placeholder={market === "IDX" ? "e.g. BBCA, GOTO" : "e.g. AAPL, TSLA"} required className="bg-zinc-900 border-white/10 text-white placeholder:text-zinc-500 uppercase" />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-zinc-300">{market === "IDX" ? (t("dashboard.wealth.total_lots") || "Total Lots") : (t("dashboard.wealth.shares") || "Shares")}</label>
              <CurrencyInput name="lots" decimals placeholder={market === "IDX" ? "e.g. 10" : "e.g. 5"} required className="bg-zinc-900 border-white/10 text-white placeholder:text-zinc-500" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-zinc-300">{t("dashboard.wealth.avg_buy_price") || "Avg Buy Price"}</label>
              <CurrencyInput name="averageBuyPrice" decimals placeholder={market === "IDX" ? "e.g. 9500" : "e.g. 185.50"} required className="bg-zinc-900 border-white/10 text-white placeholder:text-zinc-500" />
            </div>
          </div>
          <p className="text-xs text-zinc-500">
            {market === "IDX" ? (t("dashboard.wealth.lot_desc") || "1 Lot = 100 Shares. Market price will be auto-synced via Yahoo Finance.") : (t("dashboard.wealth.shares_desc") || "Enter fractional shares if applicable. Price synced via Yahoo Finance.")}
          </p>

          <div className="space-y-3 p-3 bg-zinc-900/50 rounded-xl border border-white/5">
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="autoDeduct"
                checked={isAutoDeduct}
                onChange={(e) => setIsAutoDeduct(e.target.checked)}
                className="rounded border-white/10 bg-zinc-950 text-blue-600 focus:ring-blue-600 focus:ring-offset-zinc-900"
              />
              <label htmlFor="autoDeduct" className="text-sm text-zinc-300">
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

          <Button type="submit" disabled={loading} className="w-full bg-blue-600 hover:bg-blue-700 text-white">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : (t("common.save") || "Save Stock")}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
