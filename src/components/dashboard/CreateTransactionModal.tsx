"use client";

import React, { useState, useTransition } from "react";
import { Plus, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { createTransactionAction } from "@/actions/transaction";
import { CurrencyInput } from "@/components/ui/currency-input";

interface Wallet {
  id: string;
  name: string;
  balance: string;
}

interface Category {
  id: string;
  name: string;
  type: "INCOME" | "EXPENSE";
}

interface SavingsGoalOption {
  id: string;
  name: string;
  goalType?: string;
}

interface CreateTransactionModalProps {
  children?: React.ReactNode;
  wallets: Wallet[];
  categories: Category[];
  savingsGoals?: SavingsGoalOption[];
}

export function CreateTransactionModal({ children, wallets, categories, savingsGoals = [] }: CreateTransactionModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  
  const [typeInput, setTypeInput] = useState<"INCOME" | "EXPENSE" | "TRANSFER">("EXPENSE");
  const [amountInput, setAmountInput] = useState("");
  const [descriptionInput, setDescriptionInput] = useState("");
  const [walletIdInput, setWalletIdInput] = useState(wallets[0]?.id || "");
  const [toWalletIdInput, setToWalletIdInput] = useState("");
  const [categoryIdInput, setCategoryIdInput] = useState("");
  const [dateInput, setDateInput] = useState(() => new Date().toISOString().substring(0, 10));
  
  const [hasFee, setHasFee] = useState(false);
  const [feeAmountInput, setFeeAmountInput] = useState("");
  const [feeCategoryIdInput, setFeeCategoryIdInput] = useState("");
  const [isPlannedPurchase, setIsPlannedPurchase] = useState(false);
  const [savingsGoalIdInput, setSavingsGoalIdInput] = useState("");

  const handleFeeToggle = (checked: boolean) => {
    setHasFee(checked);
    if (checked && !feeCategoryIdInput) {
      const defaultFeeCat = categories.find(c => 
        c.type === "EXPENSE" && 
        /fee|biaya|admin|layanan|bank/i.test(c.name)
      );
      if (defaultFeeCat) {
        setFeeCategoryIdInput(defaultFeeCat.id);
      }
    }
  };
  
  const [isPending, startTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [anomalyMsg, setAnomalyMsg] = useState<string | null>(null);

  const formatCurrency = (number: string | number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(Number(number));
  };

  const handleAddTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = parseFloat(amountInput);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setErrorMsg("Amount must be a positive number.");
      return;
    }
    
    const finalWalletId = walletIdInput || wallets[0]?.id || "";
    if (!finalWalletId) {
      setErrorMsg("Please select a wallet.");
      return;
    }

    if (typeInput === "TRANSFER" && (!toWalletIdInput || toWalletIdInput === finalWalletId)) {
      setErrorMsg("Please select a valid destination wallet that is different from the source.");
      return;
    }

    setErrorMsg(null);
    setAnomalyMsg(null);
    startTransition(async () => {
      const res = await createTransactionAction({
        walletId: finalWalletId,
        toWalletId: typeInput === "TRANSFER" ? toWalletIdInput : undefined,
        categoryId: typeInput !== "TRANSFER" ? (categoryIdInput || null) : undefined,
        amount: parsedAmount,
        type: typeInput,
        description: descriptionInput || null,
        date: new Date(dateInput),
        feeAmount: hasFee && feeAmountInput ? parseFloat(feeAmountInput) : undefined,
        feeCategoryId: hasFee ? (feeCategoryIdInput || null) : undefined,
        isPlannedPurchase: typeInput === "EXPENSE" ? isPlannedPurchase : false,
        savingsGoalId: typeInput === "EXPENSE" && isPlannedPurchase ? (savingsGoalIdInput || null) : null,
      });

      if (res.success) {
        if (res.anomalyDetected) {
          setAnomalyMsg("Peringatan: Pengeluaran untuk kategori ini telah melonjak tajam dibanding bulan lalu (>200%).");
          // Do not close the modal immediately so the user can see the warning
          setAmountInput("");
          setDescriptionInput("");
          setCategoryIdInput("");
          setTimeout(() => setIsOpen(false), 5000); // close after 5 seconds
        } else {
          setIsOpen(false);
          setAmountInput("");
          setDescriptionInput("");
          setCategoryIdInput("");
          setHasFee(false);
          setFeeAmountInput("");
          setFeeCategoryIdInput("");
          setIsPlannedPurchase(false);
          setSavingsGoalIdInput("");
        }
        setErrorMsg(null);
      } else {
        setErrorMsg(res.error?.message || "Failed to create transaction.");
      }
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { setIsOpen(open); setErrorMsg(null); setAnomalyMsg(null); }}>
      <DialogTrigger render={
        (children as React.ReactElement) || (
          <Button className="bg-emerald-500 hover:bg-emerald-600 text-black font-bold rounded-xl flex items-center gap-2">
            <Plus className="h-4 w-4" />
            Add Transaction
          </Button>
        )
      } />
      
      <DialogContent className="bg-zinc-900 border border-white/10 text-zinc-100 rounded-2xl max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold text-zinc-100">Add New Transaction</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleAddTransaction} className="space-y-4 pt-2">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-400">Transaction Type</label>
              <select
                value={typeInput}
                onChange={(e) => {
                  const val = e.target.value as "INCOME" | "EXPENSE" | "TRANSFER";
                  setTypeInput(val);
                  if (val === "TRANSFER") setCategoryIdInput("");
                  if (val !== "EXPENSE") {
                    setIsPlannedPurchase(false);
                    setSavingsGoalIdInput("");
                  }
                }}
                disabled={isPending}
                className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-zinc-100 focus:outline-none focus:border-emerald-500/50 text-sm"
              >
                <option value="EXPENSE">Expense</option>
                <option value="INCOME">Income</option>
                <option value="TRANSFER">Transfer</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-400">Amount (IDR)</label>
              <CurrencyInput
                required
                min="1"
                placeholder="e.g. 50000"
                value={amountInput}
                onValueChange={(values) => setAmountInput(values.value)}
                disabled={isPending}
                className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500/50 text-sm font-mono"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-400">
              {typeInput === "TRANSFER" ? "Source Wallet" : "Wallet"}
            </label>
            <select
              value={walletIdInput || wallets[0]?.id || ""}
              onChange={(e) => setWalletIdInput(e.target.value)}
              required
              disabled={isPending}
              className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-zinc-100 focus:outline-none focus:border-emerald-500/50 text-sm"
            >
              <option value="" disabled>Select Wallet</option>
              {wallets.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name} ({formatCurrency(w.balance)})
                </option>
              ))}
            </select>
          </div>

          {typeInput === "TRANSFER" && (
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-400">Destination Wallet</label>
              <select
                value={toWalletIdInput}
                onChange={(e) => setToWalletIdInput(e.target.value)}
                required
                disabled={isPending}
                className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-zinc-100 focus:outline-none focus:border-emerald-500/50 text-sm"
              >
                <option value="" disabled>Select Destination Wallet</option>
                {wallets.map((w) => (
                  <option key={w.id} value={w.id} disabled={w.id === walletIdInput}>
                    {w.name} ({formatCurrency(w.balance)})
                  </option>
                ))}
              </select>
            </div>
          )}

          {typeInput !== "TRANSFER" && (
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-400">Category</label>
              <select
                value={categoryIdInput}
                onChange={(e) => setCategoryIdInput(e.target.value)}
                disabled={isPending}
                className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-zinc-100 focus:outline-none focus:border-emerald-500/50 text-sm"
              >
                <option value="">General / None</option>
                {categories
                  .filter((c) => c.type === typeInput)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </select>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-400">Description / Note</label>
            <input
              type="text"
              placeholder="e.g. Groceries, Salary, Rent"
              value={descriptionInput}
              onChange={(e) => setDescriptionInput(e.target.value)}
              disabled={isPending}
              className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-zinc-100 focus:outline-none focus:border-emerald-500/50 text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-400">Date</label>
            <input
              type="date"
              required
              value={dateInput}
              onChange={(e) => setDateInput(e.target.value)}
              disabled={isPending}
              className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-zinc-100 focus:outline-none focus:border-emerald-500/50 text-sm"
            />
          </div>

          {/* Planned Purchase / Goal Section for EXPENSE */}
          {typeInput === "EXPENSE" && (
            <div className="pt-2 border-t border-white/5 space-y-3">
              <label className="flex items-start gap-2.5 cursor-pointer text-sm text-zinc-300">
                <input
                  type="checkbox"
                  checked={isPlannedPurchase}
                  onChange={(e) => {
                    setIsPlannedPurchase(e.target.checked);
                    if (!e.target.checked) setSavingsGoalIdInput("");
                  }}
                  disabled={isPending}
                  className="mt-0.5 rounded border-white/10 bg-zinc-900 text-emerald-500 focus:ring-emerald-500/50 w-4 h-4 shrink-0"
                />
                <span className="flex flex-col">
                  <span className="font-semibold flex items-center gap-1.5">
                    <Target className="h-3.5 w-3.5 text-emerald-400" />
                    Pembelian Terencana / Dari Goal
                  </span>
                  <span className="text-[11px] text-zinc-400">
                    Tidak dihitung sebagai pengeluaran bulanan (Budget Tracker & Dana Darurat)
                  </span>
                </span>
              </label>

              {isPlannedPurchase && savingsGoals.filter((g) => g.goalType !== "SYSTEM").length > 0 && (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-400">Tautkan ke Goal (Opsional)</label>
                  <select
                    value={savingsGoalIdInput}
                    onChange={(e) => setSavingsGoalIdInput(e.target.value)}
                    disabled={isPending}
                    className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-zinc-100 focus:outline-none focus:border-emerald-500/50 text-sm"
                  >
                    <option value="">Planning Umum (Tanpa Goal Spesifik)</option>
                    {savingsGoals
                      .filter((g) => g.goalType !== "SYSTEM")
                      .map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.name}
                        </option>
                      ))}
                  </select>
                  {savingsGoalIdInput && (
                    <p className="text-[11px] text-emerald-400/90">
                      Goal yang dipilih akan otomatis dihapus dari daftar Planning setelah transaksi disimpan.
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Fee Section for EXPENSE or TRANSFER */}
          {(typeInput === "EXPENSE" || typeInput === "TRANSFER") && (
            <div className="pt-2 border-t border-white/5 space-y-4">
              <label className="flex items-center gap-2 cursor-pointer text-sm font-semibold text-zinc-300">
                <input
                  type="checkbox"
                  checked={hasFee}
                  onChange={(e) => handleFeeToggle(e.target.checked)}
                  disabled={isPending}
                  className="rounded border-white/10 bg-zinc-900 text-emerald-500 focus:ring-emerald-500/50 w-4 h-4"
                />
                Add Admin Fee / Biaya Admin
              </label>

              {hasFee && (
                <div className="grid grid-cols-2 gap-4 animate-in fade-in zoom-in-95 duration-200">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-zinc-400">Fee Amount</label>
                    <CurrencyInput
                      required={hasFee}
                      min="1"
                      placeholder="e.g. 2500"
                      value={feeAmountInput}
                      onValueChange={(values) => setFeeAmountInput(values.value)}
                      disabled={isPending}
                      className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500/50 text-sm font-mono"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-zinc-400">Fee Category</label>
                    <select
                      value={feeCategoryIdInput}
                      onChange={(e) => setFeeCategoryIdInput(e.target.value)}
                      disabled={isPending}
                      className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-zinc-100 focus:outline-none focus:border-emerald-500/50 text-sm"
                    >
                      <option value="">General / None</option>
                      {categories
                        .filter((c) => c.type === "EXPENSE")
                        .map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                    </select>
                  </div>
                </div>
              )}
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs font-medium">
              {errorMsg}
            </div>
          )}

          {anomalyMsg && (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-medium">
              ⚠️ {anomalyMsg}
            </div>
          )}

          <div className="pt-4 flex justify-end gap-3">
            <Button 
              type="button" 
              variant="ghost" 
              onClick={() => setIsOpen(false)}
              disabled={isPending}
              className="hover:bg-white/5 text-zinc-400 hover:text-zinc-100 rounded-xl"
            >
              Cancel
            </Button>
            <Button 
              type="submit" 
              disabled={isPending || wallets.length === 0}
              className="bg-emerald-500 hover:bg-emerald-600 text-black font-bold rounded-xl px-6 transition-all"
            >
              {isPending ? "Adding..." : "Add Transaction"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
