"use client";

import { useState, useTransition, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { bulkImportTransactionsAction } from "@/actions/transaction";
import { Upload, FileUp, AlertCircle, Loader2, CheckCircle2, ArrowRight, Settings2 } from "lucide-react";
import Papa from "papaparse";

interface Wallet {
  id: string;
  name: string;
}

interface Category {
  id: string;
  name: string;
  type: "INCOME" | "EXPENSE";
}

interface ParsedRow {
  amount: number;
  type: "INCOME" | "EXPENSE";
  description: string;
  date: Date;
  categoryId: string | null;
  categoryName: string | null;
}

export function CsvImportModal({ wallets, categories }: { wallets: Wallet[], categories: Category[] }) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  
  const [selectedWalletId, setSelectedWalletId] = useState<string>(wallets[0]?.id || "");
  
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [rawHeaders, setRawHeaders] = useState<string[]>([]);
  const [rawRows, setRawRows] = useState<Record<string, string>[]>([]);
  
  const [mapping, setMapping] = useState({
    dateCol: "",
    descCol: "",
    amountCol: "",
  });

  const [parsedData, setParsedData] = useState<ParsedRow[]>([]);
  const [successCount, setSuccessCount] = useState<number | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMsg(null);

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        if (results.errors.length > 0) {
          setErrorMsg("Failed to parse CSV. Please check the file format.");
          return;
        }
        
        const headers = results.meta.fields || [];
        setRawHeaders(headers);
        setRawRows(results.data as Record<string, string>[]);
        
        // Auto-guess columns
        const guessMap = {
          dateCol: headers.find(h => h.toLowerCase().includes("tanggal") || h.toLowerCase().includes("date")) || "",
          descCol: headers.find(h => h.toLowerCase().includes("keterangan") || h.toLowerCase().includes("desc")) || "",
          amountCol: headers.find(h => h.toLowerCase().includes("nominal") || h.toLowerCase().includes("amount") || h.toLowerCase().includes("mutasi")) || "",
        };
        
        setMapping(guessMap);
        setStep(2);
      },
      error: () => {
        setErrorMsg("Failed to read the file. Ensure it is a valid CSV.");
      }
    });
  };

  const parseDateStr = (dateRaw: string) => {
    let parsedDate = new Date();
    if (dateRaw) {
       const parts = String(dateRaw).split(/[\/\-]/);
       if (parts.length === 3) {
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
    return parsedDate;
  };

  const autoCategorize = (desc: string, type: "INCOME" | "EXPENSE") => {
    if (type !== "EXPENSE") return { id: null, name: null };
    
    const descLower = desc.toLowerCase();
    for (const cat of categories.filter(c => c.type === "EXPENSE")) {
      const catLower = cat.name.toLowerCase();
      if (descLower.includes(catLower)) return { id: cat.id, name: cat.name };
      
      // Additional local rules
      if (catLower.includes("makan") || catLower.includes("food")) {
        if (descLower.includes("mcd") || descLower.includes("gofood") || descLower.includes("shopee") || descLower.includes("kfc")) return { id: cat.id, name: cat.name };
      }
      if (catLower.includes("transport")) {
        if (descLower.includes("bensin") || descLower.includes("parkir") || descLower.includes("tol")) return { id: cat.id, name: cat.name };
      }
    }
    return { id: null, name: null };
  };

  const handleApplyMapping = () => {
    if (!mapping.dateCol || !mapping.descCol || !mapping.amountCol) {
      setErrorMsg("Please select a column for Date, Description, and Amount.");
      return;
    }
    
    setErrorMsg(null);
    
    try {
      const mapped = rawRows.map(row => {
        const dateRaw = row[mapping.dateCol];
        const descRaw = row[mapping.descCol];
        const amountRaw = row[mapping.amountCol];
        
        let amount = 0;
        let type: "INCOME" | "EXPENSE" = "EXPENSE";
        
        // Handle Amount/Mutasi logic
        const amtStr = String(amountRaw || "").replace(/,/g, '').trim();
        if (amtStr.endsWith("CR")) {
          amount = Number(amtStr.replace("CR", ""));
          type = "INCOME";
        } else if (amtStr.endsWith("DB")) {
          amount = Number(amtStr.replace("DB", ""));
          type = "EXPENSE";
        } else {
          amount = Math.abs(Number(amtStr));
          type = Number(amtStr) > 0 ? "INCOME" : "EXPENSE";
        }
        
        const date = parseDateStr(dateRaw);
        const description = String(descRaw || "Imported Transaction");
        const categoryMatch = autoCategorize(description, type);
        
        return {
          amount,
          type,
          description,
          date,
          categoryId: categoryMatch.id,
          categoryName: categoryMatch.name,
        };
      }).filter(item => item.amount > 0);
      
      if (mapped.length === 0) {
        setErrorMsg("No valid transactions found after mapping.");
        return;
      }
      
      setParsedData(mapped);
      setStep(3);
    } catch (_err) {
      setErrorMsg("Error parsing mapped data. Check column selections.");
    }
  };

  const handleCategoryChange = (index: number, newCatId: string) => {
    const updated = [...parsedData];
    const cat = categories.find(c => c.id === newCatId);
    updated[index].categoryId = cat ? cat.id : null;
    updated[index].categoryName = cat ? cat.name : null;
    setParsedData(updated);
  };

  const handleImport = () => {
    if (!selectedWalletId || parsedData.length === 0) return;

    startTransition(async () => {
      const payload = parsedData.map(item => ({
        walletId: selectedWalletId,
        categoryId: item.categoryId,
        amount: item.amount,
        type: item.type,
        description: item.description,
        date: item.date,
      }));

      const res = await bulkImportTransactionsAction(payload);
      if (res.success) {
        if (res.data) {
          setSuccessCount(res.data.importedCount);
          setStep(4);
        }
      } else {
        setErrorMsg(res.error?.message || "Failed to import transactions.");
      }
    });
  };

  const resetState = () => {
    setStep(1);
    setRawHeaders([]);
    setRawRows([]);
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
      
      <DialogContent className="bg-zinc-950 border border-white/10 text-white sm:max-w-[700px] rounded-2xl p-6 max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold bg-gradient-to-r from-emerald-400 to-cyan-500 bg-clip-text text-transparent flex items-center gap-2">
            <Upload className="h-5 w-5 text-emerald-400" />
            Bulk Import Transactions
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto mt-2 pr-1 space-y-5">
          {/* Step Indicators */}
          {step < 4 && (
            <div className="flex items-center justify-between px-4 py-3 bg-zinc-900 border border-white/5 rounded-xl mb-4">
              <div className={`text-xs font-bold ${step === 1 ? 'text-emerald-400' : 'text-zinc-500'}`}>1. Upload</div>
              <ArrowRight className="h-3 w-3 text-zinc-600" />
              <div className={`text-xs font-bold ${step === 2 ? 'text-emerald-400' : 'text-zinc-500'}`}>2. Map Columns</div>
              <ArrowRight className="h-3 w-3 text-zinc-600" />
              <div className={`text-xs font-bold ${step === 3 ? 'text-emerald-400' : 'text-zinc-500'}`}>3. Preview & Edit</div>
            </div>
          )}

          {step === 4 && (
            <div className="flex flex-col items-center justify-center py-12 space-y-3">
              <div className="h-20 w-20 bg-emerald-500/20 rounded-full flex items-center justify-center">
                <CheckCircle2 className="h-10 w-10 text-emerald-500" />
              </div>
              <h3 className="text-2xl font-bold text-white">Import Successful!</h3>
              <p className="text-zinc-400 text-sm">Successfully imported {successCount} transactions.</p>
              <Button onClick={() => setIsOpen(false)} className="mt-6 bg-zinc-800 hover:bg-zinc-700 text-white rounded-xl px-8">
                Close Dashboard
              </Button>
            </div>
          )}

          {step === 1 && (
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

              <div 
                className="border-2 border-dashed border-white/10 rounded-2xl p-12 flex flex-col items-center justify-center text-center hover:bg-white/5 transition-colors cursor-pointer group mt-4"
                onClick={() => fileInputRef.current?.click()}
              >
                <input 
                  type="file" 
                  accept=".csv" 
                  className="hidden" 
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                />
                <div className="h-16 w-16 bg-emerald-500/10 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <FileUp className="h-8 w-8 text-emerald-500" />
                </div>
                <h3 className="text-base font-bold text-zinc-200 mb-2">Click to Upload Bank CSV</h3>
                <p className="text-sm text-zinc-500 max-w-sm">We support CSVs from BCA, Mandiri, Jenius, Jago, and many more. Your data never leaves your secure server.</p>
              </div>
            </>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <div className="bg-zinc-900 border border-emerald-500/20 rounded-xl p-4 flex gap-3">
                <Settings2 className="h-5 w-5 text-emerald-500 shrink-0" />
                <p className="text-sm text-zinc-300">Match your bank&apos;s CSV headers to Xarela&apos;s data fields. We&apos;ve auto-selected the best matches we could find.</p>
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-[100px_1fr] items-center gap-4">
                  <label className="text-sm font-bold text-zinc-200">Date</label>
                  <select 
                    value={mapping.dateCol} 
                    onChange={e => setMapping({...mapping, dateCol: e.target.value})}
                    className="w-full bg-zinc-900 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white"
                  >
                    <option value="">-- Select Column --</option>
                    {rawHeaders.map(h => <option key={h} value={h}>{h}</option>)}
                  </select>
                </div>
                
                <div className="grid grid-cols-[100px_1fr] items-center gap-4">
                  <label className="text-sm font-bold text-zinc-200">Description</label>
                  <select 
                    value={mapping.descCol} 
                    onChange={e => setMapping({...mapping, descCol: e.target.value})}
                    className="w-full bg-zinc-900 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white"
                  >
                    <option value="">-- Select Column --</option>
                    {rawHeaders.map(h => <option key={h} value={h}>{h}</option>)}
                  </select>
                </div>

                <div className="grid grid-cols-[100px_1fr] items-center gap-4">
                  <label className="text-sm font-bold text-zinc-200">Amount</label>
                  <select 
                    value={mapping.amountCol} 
                    onChange={e => setMapping({...mapping, amountCol: e.target.value})}
                    className="w-full bg-zinc-900 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white"
                  >
                    <option value="">-- Select Column --</option>
                    {rawHeaders.map(h => <option key={h} value={h}>{h}</option>)}
                  </select>
                </div>
              </div>

              <div className="flex gap-3 justify-end pt-4 border-t border-white/5">
                <Button variant="ghost" onClick={resetState} className="text-zinc-400">Cancel</Button>
                <Button onClick={handleApplyMapping} className="bg-emerald-500 hover:bg-emerald-600 text-black font-bold">Apply Mapping</Button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-emerald-400">Review Data ({parsedData.length} items)</h3>
                <span className="text-xs text-zinc-500">Correct any wrong categories</span>
              </div>
              
              <div className="max-h-[350px] overflow-y-auto border border-white/10 rounded-xl bg-zinc-900 relative">
                <table className="w-full text-left text-xs">
                  <thead className="bg-zinc-950 sticky top-0 z-10">
                    <tr>
                      <th className="px-3 py-2.5 font-bold text-zinc-400">Date</th>
                      <th className="px-3 py-2.5 font-bold text-zinc-400">Description</th>
                      <th className="px-3 py-2.5 font-bold text-zinc-400">Amount</th>
                      <th className="px-3 py-2.5 font-bold text-zinc-400">Category</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {parsedData.map((row, i) => (
                      <tr key={i} className="hover:bg-white/5 transition-colors group">
                        <td className="px-3 py-2.5 text-zinc-300 whitespace-nowrap">{row.date.toLocaleDateString("id-ID")}</td>
                        <td className="px-3 py-2.5 text-zinc-200 truncate max-w-[200px]" title={row.description}>{row.description}</td>
                        <td className={`px-3 py-2.5 font-mono font-bold whitespace-nowrap ${row.type === 'INCOME' ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {row.type === 'INCOME' ? '+' : '-'}{row.amount.toLocaleString("id-ID")}
                        </td>
                        <td className="px-3 py-2.5">
                          {row.type === "INCOME" ? (
                            <span className="text-zinc-500 italic">Income</span>
                          ) : (
                            <select
                              value={row.categoryId || ""}
                              onChange={(e) => handleCategoryChange(i, e.target.value)}
                              className={`w-full bg-transparent border-0 text-xs focus:ring-0 cursor-pointer ${row.categoryId ? 'text-emerald-400 font-semibold' : 'text-zinc-500'}`}
                            >
                              <option value="" className="text-black">General / Uncategorized</option>
                              {categories.filter(c => c.type === "EXPENSE").map(c => (
                                <option key={c.id} value={c.id} className="text-black">{c.name}</option>
                              ))}
                            </select>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              
              <div className="flex gap-3 justify-end pt-4 border-t border-white/5">
                <Button variant="ghost" onClick={() => setStep(2)} className="text-zinc-400">Back</Button>
                <Button 
                  onClick={handleImport}
                  disabled={isPending}
                  className="bg-emerald-500 hover:bg-emerald-600 text-black font-bold flex items-center gap-2"
                >
                  {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                  Confirm & Import
                </Button>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="bg-rose-950/20 border border-rose-900/30 rounded-xl p-3 flex items-center gap-2 text-rose-400 text-xs mt-4">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
