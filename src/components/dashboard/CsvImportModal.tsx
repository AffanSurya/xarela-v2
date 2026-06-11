"use client";

import { useState, useTransition, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { bulkImportTransactionsAction } from "@/actions/transaction";
import { Upload, FileUp, AlertCircle, Loader2, CheckCircle2 } from "lucide-react";
import * as XLSX from "xlsx";

interface Wallet {
  id: string;
  name: string;
}

export function CsvImportModal({ wallets }: { wallets: Wallet[] }) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  
  const [selectedWalletId, setSelectedWalletId] = useState<string>(wallets[0]?.id || "");
  const [parsedData, setParsedData] = useState<any[]>([]);
  const [successCount, setSuccessCount] = useState<number | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMsg(null);
    setSuccessCount(null);

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: "binary" });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        
        // Convert to JSON
        const data = XLSX.utils.sheet_to_json(ws);
        
        // Map and validate columns
        const mapped = data.map((row: any) => {
          // Attempt to guess columns based on common Indonesian bank CSV headers
          const dateRaw = row["Tanggal"] || row["Date"] || row["date"] || row["TANGGAL"];
          const descRaw = row["Keterangan"] || row["Description"] || row["desc"] || row["KETERANGAN"];
          
          let amount = 0;
          let type = "EXPENSE";
          
          if (row["Nominal"]) {
             amount = Math.abs(Number(row["Nominal"]));
             type = Number(row["Nominal"]) > 0 ? "INCOME" : "EXPENSE";
          } else if (row["Amount"]) {
             amount = Math.abs(Number(row["Amount"]));
             type = Number(row["Amount"]) > 0 ? "INCOME" : "EXPENSE";
          } else if (row["Kredit"] || row["Credit"]) {
             const credit = Number(row["Kredit"] || row["Credit"] || 0);
             const debit = Number(row["Debit"] || 0);
             if (credit > 0) { amount = credit; type = "INCOME"; }
             else { amount = debit; type = "EXPENSE"; }
          } else if (row["Mutasi"]) {
             const mutasiStr = String(row["Mutasi"]).replace(/,/g, '');
             if (mutasiStr.endsWith("CR")) {
               amount = Number(mutasiStr.replace("CR", ""));
               type = "INCOME";
             } else if (mutasiStr.endsWith("DB")) {
               amount = Number(mutasiStr.replace("DB", ""));
               type = "EXPENSE";
             } else {
               amount = Math.abs(Number(mutasiStr));
               type = Number(mutasiStr) > 0 ? "INCOME" : "EXPENSE";
             }
          }

          let parsedDate = new Date();
          if (dateRaw) {
             // Basic parsing, might need adjustment based on exact bank format (e.g., DD/MM/YYYY)
             const parts = String(dateRaw).split(/[\/\-]/);
             if (parts.length === 3) {
                // If it's DD/MM/YYYY
                if (parts[0].length === 2 && parts[2].length === 4) {
                  parsedDate = new Date(`${parts[2]}-${parts[1]}-${parts[0]}`);
                } else {
                  parsedDate = new Date(dateRaw);
                }
             } else {
                parsedDate = new Date(dateRaw);
             }
             if (isNaN(parsedDate.getTime())) parsedDate = new Date();
          }

          return {
            amount,
            type,
            description: String(descRaw || "Imported Transaction"),
            date: parsedDate,
          };
        }).filter(item => item.amount > 0);

        if (mapped.length === 0) {
          setErrorMsg("Could not parse any valid transactions. Ensure columns contain 'Tanggal', 'Keterangan', and 'Nominal' / 'Mutasi'.");
        } else {
          setParsedData(mapped);
        }
      } catch (err) {
        setErrorMsg("Failed to read file. Please ensure it is a valid CSV or Excel file.");
      }
    };
    reader.readAsBinaryString(file);
  };

  const handleImport = () => {
    if (!selectedWalletId || parsedData.length === 0) return;

    startTransition(async () => {
      const payload = parsedData.map(item => ({
        walletId: selectedWalletId,
        amount: item.amount,
        type: item.type as "INCOME" | "EXPENSE",
        description: item.description,
        date: item.date,
      }));

      const res = await bulkImportTransactionsAction(payload);
      if (res.success) {
        if (res.data) {
          setSuccessCount(res.data.importedCount);
          setParsedData([]);
          if (fileInputRef.current) fileInputRef.current.value = "";
        }
      } else {
        setErrorMsg(res.error?.message || "Failed to import transactions.");
      }
    });
  };

  const resetState = () => {
    setParsedData([]);
    setSuccessCount(null);
    setErrorMsg(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { setIsOpen(open); if (!open) resetState(); }}>
      <DialogTrigger render={
        <Button size="sm" variant="outline" className="border-white/10 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white text-xs flex items-center gap-1.5 rounded-xl transition-all">
          <Upload className="h-3.5 w-3.5" />
          Import CSV
        </Button>
      } />
      
      <DialogContent className="bg-zinc-950 border border-white/10 text-white sm:max-w-[500px] rounded-2xl p-6">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold bg-gradient-to-r from-emerald-400 to-cyan-500 bg-clip-text text-transparent flex items-center gap-2">
            <Upload className="h-5 w-5 text-emerald-400" />
            Bulk Import Transactions
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-5 mt-2">
          {successCount !== null ? (
            <div className="flex flex-col items-center justify-center py-8 space-y-3">
              <div className="h-16 w-16 bg-emerald-500/20 rounded-full flex items-center justify-center">
                <CheckCircle2 className="h-8 w-8 text-emerald-500" />
              </div>
              <h3 className="text-xl font-bold text-white">Import Successful!</h3>
              <p className="text-zinc-400 text-sm">Successfully imported {successCount} transactions.</p>
              <Button onClick={() => setIsOpen(false)} className="mt-4 bg-zinc-800 hover:bg-zinc-700 text-white rounded-xl">
                Close
              </Button>
            </div>
          ) : (
            <>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-400">Target Wallet</label>
                <select 
                  value={selectedWalletId}
                  onChange={(e) => setSelectedWalletId(e.target.value)}
                  className="w-full bg-zinc-900 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50 appearance-none"
                >
                  {wallets.map(w => (
                    <option key={w.id} value={w.id}>{w.name}</option>
                  ))}
                </select>
              </div>

              {parsedData.length === 0 ? (
                <div 
                  className="border-2 border-dashed border-white/10 rounded-2xl p-8 flex flex-col items-center justify-center text-center hover:bg-white/5 transition-colors cursor-pointer group"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <input 
                    type="file" 
                    accept=".csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel" 
                    className="hidden" 
                    ref={fileInputRef}
                    onChange={handleFileUpload}
                  />
                  <div className="h-12 w-12 bg-emerald-500/10 rounded-full flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                    <FileUp className="h-6 w-6 text-emerald-500" />
                  </div>
                  <h3 className="text-sm font-bold text-zinc-200 mb-1">Click to Upload Bank Statement</h3>
                  <p className="text-xs text-zinc-500 max-w-xs">Supports .csv or .xlsx formats. Columns must contain Tanggal, Keterangan, and Nominal.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-emerald-400">Preview Data ({parsedData.length} items)</h3>
                    <Button variant="ghost" size="sm" onClick={resetState} className="text-xs text-zinc-400 hover:text-white h-auto py-1">Clear</Button>
                  </div>
                  
                  <div className="max-h-48 overflow-y-auto border border-white/10 rounded-xl bg-zinc-900">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-zinc-950 sticky top-0">
                        <tr>
                          <th className="px-3 py-2 font-medium text-zinc-500">Date</th>
                          <th className="px-3 py-2 font-medium text-zinc-500">Description</th>
                          <th className="px-3 py-2 font-medium text-zinc-500">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {parsedData.slice(0, 50).map((row, i) => (
                          <tr key={i} className="hover:bg-white/5 transition-colors">
                            <td className="px-3 py-2 text-zinc-300">{row.date.toLocaleDateString("id-ID")}</td>
                            <td className="px-3 py-2 text-zinc-300 truncate max-w-[150px]">{row.description}</td>
                            <td className={`px-3 py-2 font-mono font-medium ${row.type === 'INCOME' ? 'text-emerald-400' : 'text-rose-400'}`}>
                              {row.type === 'INCOME' ? '+' : '-'}{row.amount.toLocaleString("id-ID")}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {parsedData.length > 50 && (
                    <p className="text-center text-xs text-zinc-500">Showing first 50 rows...</p>
                  )}
                  
                  <Button 
                    onClick={handleImport}
                    disabled={isPending}
                    className="w-full bg-emerald-500 hover:bg-emerald-600 text-black font-bold rounded-xl py-6 flex items-center gap-2"
                  >
                    {isPending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Upload className="h-5 w-5" />}
                    Confirm Import
                  </Button>
                </div>
              )}

              {errorMsg && (
                <div className="bg-rose-950/20 border border-rose-900/30 rounded-xl p-3 flex items-center gap-2 text-rose-400 text-xs mt-4">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
