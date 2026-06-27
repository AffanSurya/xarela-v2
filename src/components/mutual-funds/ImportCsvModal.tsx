"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { importMutualFundsAction } from "@/app/(dashboard)/dashboard/mutual-funds/import-actions";
import { Loader2, UploadCloud, FileType, CheckCircle2, AlertTriangle } from "lucide-react";
import Papa from "papaparse";

export function ImportCsvModal() {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<number | null>(null);

  // Map Bibit fund type string to our Enum
  const mapFundType = (typeStr: string): "PASAR_UANG" | "PENDAPATAN_TETAP" | "CAMPURAN" | "SAHAM" | "INDEX" => {
    const t = typeStr.toLowerCase();
    if (t.includes("pasar uang") || t.includes("money market")) return "PASAR_UANG";
    if (t.includes("pendapatan tetap") || t.includes("fixed income")) return "PENDAPATAN_TETAP";
    if (t.includes("campuran") || t.includes("balanced")) return "CAMPURAN";
    if (t.includes("index")) return "INDEX";
    if (t.includes("saham") || t.includes("equity")) return "SAHAM";
    return "PASAR_UANG"; // fallback
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);
    setSuccess(null);

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        try {
          setLoading(true);
          const data = results.data as Record<string, string>[];
          const parsedFunds = data.map((row) => {
            // Flexible matching for Bibit-like CSV exports
            // Try to find the closest match for column names
            const keys = Object.keys(row || {});
            
            const findCol = (keywords: string[]) => {
              const matchedKey = keys.find(k => keywords.some(kw => k.toLowerCase().includes(kw)));
              return matchedKey ? row[matchedKey] : "";
            };

            const fundName = findCol(["nama produk", "product", "reksadana", "fund name"]);
            const typeStr = findCol(["jenis", "tipe", "type"]);
            
            // Clean up currency formats (remove "Rp", ",", ".")

            
            const parseAmount = (val: string) => {
               if (!val) return 0;
               return parseFloat(val.replace(/[^\d.-]/g, '')) || 0;
            }

            const unitsRaw = findCol(["unit", "dimiliki"]);
            const units = parseFloat(unitsRaw.replace(/,/g, '.')) || 0; // assuming comma decimal for units if indonesian format
            
            const investedRaw = findCol(["nilai investasi", "modal", "invested", "total beli"]);
            const invested = parseAmount(investedRaw);

            const navRaw = findCol(["nab", "harga saat ini", "nav"]);
            const currentNav = parseAmount(navRaw) || (invested > 0 && units > 0 ? invested / units : 0);

            if (!fundName || units <= 0) return null;

            return {
              fundName,
              fundType: mapFundType(typeStr),
              platform: "Bibit", // default
              totalUnits: units,
              totalInvested: invested,
              currentNav: currentNav
            };
          }).filter(Boolean);

          if (parsedFunds.length === 0) {
            throw new Error("Tidak ada data reksadana valid yang ditemukan di CSV.");
          }

          const res = await importMutualFundsAction(parsedFunds as Parameters<typeof importMutualFundsAction>[0]);
          
          if (res.success) {
            setSuccess(res.count || 0);
          } else {
            throw new Error(res.error || "Gagal mengimpor");
          }
        } catch (err: unknown) {
          const errMsg = err instanceof Error ? err.message : String(err);
          setError(errMsg);
        } finally {
          setLoading(false);
          // reset input
          e.target.value = '';
        }
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={
        <Button variant="outline" className="bg-zinc-950 border-white/10 hover:bg-zinc-900 text-zinc-300">
          <UploadCloud className="w-4 h-4 mr-2" />
          Import CSV (Bibit)
        </Button>
      } />
      <DialogContent className="sm:max-w-[420px] bg-zinc-950 border-white/10 text-white">
        <DialogHeader>
          <DialogTitle>Import Portofolio dari CSV</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          <p className="text-sm text-zinc-400">
            Unggah file CSV ekspor portofolio dari Bibit atau platform reksadana lainnya.
            Sistem akan membaca kolom seperti <b>Nama Produk, Jenis, Unit, dan Nilai Investasi</b>.
          </p>

          <div className="border-2 border-dashed border-white/10 rounded-xl p-8 flex flex-col items-center justify-center text-center hover:bg-white/[0.02] transition-colors relative">
            <FileType className="w-8 h-8 text-zinc-500 mb-3" />
            <h3 className="text-sm font-medium text-zinc-300">Pilih file CSV</h3>
            <p className="text-xs text-zinc-500 mt-1">Maks. ukuran 5MB</p>
            
            <input 
              type="file" 
              accept=".csv"
              onChange={handleFileUpload}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              disabled={loading}
            />
          </div>

          {loading && (
            <div className="flex items-center gap-2 text-sm text-teal-400 justify-center">
              <Loader2 className="w-4 h-4 animate-spin" /> Memproses file CSV...
            </div>
          )}

          {error && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-lg flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
              <p className="text-sm text-rose-400">{error}</p>
            </div>
          )}

          {success !== null && (
            <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-lg flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-emerald-400">Import Berhasil!</p>
                <p className="text-xs text-emerald-500/80">{success} portofolio reksadana berhasil ditambahkan.</p>
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-end">
          <Button variant="ghost" onClick={() => setOpen(false)} className="text-zinc-400">
             {success !== null ? "Tutup" : "Batal"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
