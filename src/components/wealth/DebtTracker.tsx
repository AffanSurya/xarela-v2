"use client";

import React, { useState, useTransition } from "react";
import { BentoCard } from "@/components/shared/BentoCard";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { formatCurrency } from "@/lib/format";
import { PrivacyMask } from "@/components/shared/PrivacyMask";
import { createDebtAction, payDebtAction } from "@/actions/debt";
import { Briefcase, ArrowUpRight, ArrowDownRight, Plus, AlertCircle, Loader2, CreditCard } from "lucide-react";
import { CurrencyInput } from "@/components/ui/currency-input";

interface Debt {
  id: string;
  name: string;
  type: "PAYABLE" | "RECEIVABLE";
  totalAmount: string;
  remainingAmount: string;
  dueDate: Date | null;
}

interface Wallet {
  id: string;
  name: string;
  balance: string;
}

interface DebtTrackerProps {
  debts: Debt[];
  wallets: Wallet[];
  userCurrency?: string;
}

export function DebtTracker({ debts, wallets, userCurrency = "IDR" }: DebtTrackerProps) {
  const [isPending, startTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Create Debt State
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [nameInput, setNameInput] = useState("");
  const [typeInput, setTypeInput] = useState<"PAYABLE" | "RECEIVABLE">("PAYABLE");
  const [amountInput, setAmountInput] = useState("");
  const [dateInput, setDateInput] = useState("");
  const [walletIdInput, setWalletIdInput] = useState(wallets[0]?.id || "");

  // Pay Debt State
  const [payDebtId, setPayDebtId] = useState<string | null>(null);
  const [payWalletId, setPayWalletId] = useState(wallets[0]?.id || "");
  const [payAmountInput, setPayAmountInput] = useState("");

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(amountInput);
    if (isNaN(amount) || amount <= 0) return setErrorMsg("Amount must be positive");
    
    if (!walletIdInput) return setErrorMsg("Please select a wallet");
    
    setErrorMsg(null);
    startTransition(async () => {
      const res = await createDebtAction({
        walletId: walletIdInput,
        name: nameInput,
        type: typeInput,
        totalAmount: amount,
        dueDate: dateInput ? new Date(dateInput) : undefined
      });
      if (res.success) {
        setIsCreateOpen(false);
        setNameInput("");
        setAmountInput("");
      } else {
        setErrorMsg(res.error?.message || "Failed to add debt");
      }
    });
  };

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payDebtId) return;
    const amount = parseFloat(payAmountInput);
    if (isNaN(amount) || amount <= 0) return setErrorMsg("Amount must be positive");
    
    setErrorMsg(null);
    startTransition(async () => {
      const res = await payDebtAction({
        debtId: payDebtId,
        walletId: payWalletId,
        amount
      });
      if (res.success) {
        setPayDebtId(null);
        setPayAmountInput("");
      } else {
        setErrorMsg(res.error?.message || "Failed to process payment");
      }
    });
  };

  const activeDebts = debts.filter(d => Number(d.remainingAmount) > 0);
  const payables = activeDebts.filter(d => d.type === "PAYABLE");
  const receivables = activeDebts.filter(d => d.type === "RECEIVABLE");

  const totalPayable = payables.reduce((sum, d) => sum + Number(d.remainingAmount), 0);
  const totalReceivable = receivables.reduce((sum, d) => sum + Number(d.remainingAmount), 0);

  return (
    <BentoCard className="md:col-span-3 flex flex-col min-h-[350px]">
      <div className="flex items-center justify-between pb-4 border-b border-white/5">
        <div className="flex items-center gap-2">
          <Briefcase className="h-4 w-4 text-indigo-400" />
          <span className="text-xs uppercase font-bold tracking-widest text-zinc-500">
            Debt & Loan Tracker
          </span>
        </div>

        <Dialog open={isCreateOpen} onOpenChange={(open) => { setIsCreateOpen(open); setErrorMsg(null); }}>
          <DialogTrigger render={<Button size="sm" className="bg-indigo-500 hover:bg-indigo-600 text-white font-bold rounded-xl flex items-center gap-1.5 shadow-[0_0_15px_rgba(99,102,241,0.25)]"><Plus className="h-4 w-4" /> Add Record</Button>} />
          <DialogContent className="bg-zinc-950 border border-white/10 text-white sm:max-w-[425px] rounded-2xl">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold bg-gradient-to-r from-indigo-400 to-purple-500 bg-clip-text text-transparent">New Debt/Loan</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4 pt-4">
              <div className="grid grid-cols-2 gap-3">
                <Button type="button" onClick={() => setTypeInput("PAYABLE")} className={`${typeInput === 'PAYABLE' ? 'bg-rose-500 hover:bg-rose-600 text-white' : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-400'} rounded-xl py-6`}>Hutang (Payable)</Button>
                <Button type="button" onClick={() => setTypeInput("RECEIVABLE")} className={`${typeInput === 'RECEIVABLE' ? 'bg-emerald-500 hover:bg-emerald-600 text-white' : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-400'} rounded-xl py-6`}>Piutang (Receivable)</Button>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-400">Source / Target Wallet</label>
                <select required value={walletIdInput} onChange={e => setWalletIdInput(e.target.value)} className="w-full bg-zinc-900 border border-white/10 rounded-xl px-4 py-3 text-sm focus:border-indigo-500 focus:outline-none">
                  {wallets.map(w => (
                    <option key={w.id} value={w.id}>{w.name} ({formatCurrency(w.balance, "IDR")})</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-400">Name / Description</label>
                <input required type="text" value={nameInput} onChange={e => setNameInput(e.target.value)} placeholder="e.g. Pinjam teman, Kartu Kredit" className="w-full bg-zinc-900 border border-white/10 rounded-xl px-4 py-3 text-sm focus:border-indigo-500 focus:outline-none" />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-400">Total Amount</label>
                <CurrencyInput required min="0" value={amountInput} onValueChange={v => setAmountInput(v.value)} placeholder="0" className="w-full bg-zinc-900 border border-white/10 rounded-xl px-4 py-3 text-sm font-mono focus:border-indigo-500 focus:outline-none" />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-400">Due Date (Optional)</label>
                <input type="date" value={dateInput} onChange={e => setDateInput(e.target.value)} className="w-full bg-zinc-900 border border-white/10 rounded-xl px-4 py-3 text-sm focus:border-indigo-500 focus:outline-none" />
              </div>
              {errorMsg && <div className="text-xs text-rose-400 bg-rose-500/10 p-2 rounded-lg">{errorMsg}</div>}
              <Button type="submit" disabled={isPending} className="w-full bg-indigo-500 hover:bg-indigo-600 rounded-xl py-6 font-bold text-white mt-2">
                {isPending ? <Loader2 className="h-5 w-5 animate-spin" /> : "Save Record"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-2 gap-4 mt-4">
        <div className="bg-rose-950/20 border border-rose-500/20 rounded-2xl p-4 flex flex-col">
          <span className="text-[10px] uppercase font-bold text-rose-400/80 mb-1">Total Payables</span>
          <span className="text-2xl font-black text-rose-400 font-mono tracking-tight"><PrivacyMask value={formatCurrency(totalPayable, userCurrency)} /></span>
        </div>
        <div className="bg-emerald-950/20 border border-emerald-500/20 rounded-2xl p-4 flex flex-col">
          <span className="text-[10px] uppercase font-bold text-emerald-400/80 mb-1">Total Receivables</span>
          <span className="text-2xl font-black text-emerald-400 font-mono tracking-tight"><PrivacyMask value={formatCurrency(totalReceivable, userCurrency)} /></span>
        </div>
      </div>

      <div className="mt-6 flex-1 overflow-y-auto pr-1 space-y-3">
        {activeDebts.length === 0 ? (
          <div className="text-center py-8">
            <span className="text-zinc-500 text-sm font-medium">No active debts or loans.</span>
          </div>
        ) : (
          activeDebts.map(debt => {
            const isPayable = debt.type === "PAYABLE";
            const progress = ((Number(debt.totalAmount) - Number(debt.remainingAmount)) / Number(debt.totalAmount)) * 100;

            return (
              <div key={debt.id} className="bg-zinc-950 border border-white/5 rounded-2xl p-4 group">
                <div className="flex justify-between items-start mb-2">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-xl ${isPayable ? 'bg-rose-500/10 text-rose-400' : 'bg-emerald-500/10 text-emerald-400'}`}>
                      {isPayable ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownRight className="h-4 w-4" />}
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-zinc-200">{debt.name}</h4>
                      <p className="text-[10px] text-zinc-500">{isPayable ? 'Hutang (You Owe)' : 'Piutang (Owed to You)'}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className={`text-sm font-bold font-mono ${isPayable ? 'text-rose-400' : 'text-emerald-400'}`}>
                      <PrivacyMask value={formatCurrency(Number(debt.remainingAmount), userCurrency)} />
                    </span>
                    <p className="text-[10px] text-zinc-500 mt-0.5">of <PrivacyMask value={formatCurrency(Number(debt.totalAmount), userCurrency)} /></p>
                  </div>
                </div>
                
                <div className="flex items-center gap-3 mt-3">
                  <div className="flex-1 bg-zinc-900 rounded-full h-1.5 overflow-hidden">
                    <div className={`h-full rounded-full ${isPayable ? 'bg-rose-500' : 'bg-emerald-500'}`} style={{ width: `${progress}%` }} />
                  </div>
                  
                  <Dialog open={payDebtId === debt.id} onOpenChange={(open) => { if (!open) setPayDebtId(null); else setPayDebtId(debt.id); setErrorMsg(null); setPayAmountInput(""); }}>
                    <DialogTrigger render={<Button size="sm" variant="ghost" className="h-7 text-[10px] font-bold text-zinc-400 hover:text-white bg-white/5 hover:bg-white/10 rounded-lg">Pay Installment</Button>} />
                    <DialogContent className="bg-zinc-950 border border-white/10 text-white sm:max-w-[400px] rounded-2xl">
                      <DialogHeader>
                        <DialogTitle className="text-lg font-bold">{isPayable ? 'Bayar Hutang' : 'Terima Cicilan Piutang'}: {debt.name}</DialogTitle>
                      </DialogHeader>
                      <form onSubmit={handlePay} className="space-y-4 pt-4">
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-zinc-400">Wallet to use</label>
                          <select value={payWalletId} onChange={e => setPayWalletId(e.target.value)} className="w-full bg-zinc-900 border border-white/10 rounded-xl px-4 py-3 text-sm focus:border-indigo-500 focus:outline-none appearance-none">
                            {wallets.map(w => <option key={w.id} value={w.id}>{w.name} ({formatCurrency(Number(w.balance))})</option>)}
                          </select>
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-zinc-400">Amount to Pay/Receive</label>
                          <CurrencyInput required min="0" value={payAmountInput} onValueChange={v => setPayAmountInput(v.value)} placeholder={`Max ${formatCurrency(Number(debt.remainingAmount))}`} className="w-full bg-zinc-900 border border-white/10 rounded-xl px-4 py-3 text-sm font-mono focus:border-indigo-500 focus:outline-none" />
                        </div>
                        {errorMsg && <div className="text-xs text-rose-400 bg-rose-500/10 p-2 rounded-lg">{errorMsg}</div>}
                        <Button type="submit" disabled={isPending} className="w-full bg-indigo-500 hover:bg-indigo-600 rounded-xl py-6 font-bold text-white mt-2">
                          {isPending ? <Loader2 className="h-5 w-5 animate-spin" /> : "Confirm Transaction"}
                        </Button>
                      </form>
                    </DialogContent>
                  </Dialog>
                </div>
              </div>
            );
          })
        )}
      </div>
    </BentoCard>
  );
}
