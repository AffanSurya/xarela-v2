"use client";

import React, { useState, useTransition } from "react";
import { BentoCard } from "@/components/shared/BentoCard";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { deleteTransactionAction } from "@/actions/transaction";
import { formatCurrency } from "@/lib/format";
import { 
  ArrowUpRight, 
  ArrowDownRight, 
  Trash2, 
  Loader2, 
  AlertCircle, 
  PiggyBank 
} from "lucide-react";

interface Transaction {
  id: string;
  walletId: string;
  walletName: string;
  categoryId: string | null;
  categoryName: string | null;
  categoryIcon: string | null;
  amount: string;
  type: "INCOME" | "EXPENSE" | "TRANSFER";
  description: string | null;
  date: Date;
  createdAt: Date;
}

interface TransactionListProps {
  transactions: Transaction[];
}

export function TransactionList({ transactions }: TransactionListProps) {
  const [isPending, startTransition] = useTransition();
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleDelete = (id: string) => {
    setErrorMsg(null);
    setDeletingId(id);
    startTransition(async () => {
      const res = await deleteTransactionAction(id);
      setDeletingId(null);
      if (!res.success) {
        setErrorMsg(res.error?.message || "Failed to delete transaction.");
      }
    });
  };

  const formatDate = (date: Date | string) => {
    const d = typeof date === "string" ? new Date(date) : date;
    return d.toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // 1. Empty State
  if (transactions.length === 0) {
    return (
      <BentoCard className="lg:col-span-2 min-h-[350px] flex flex-col justify-between">
        <div className="flex items-center justify-between pb-4 border-b border-white/5">
          <span className="text-xs uppercase font-bold tracking-widest text-zinc-500">
            Recent Ledger
          </span>
          <span className="text-[10px] px-2 py-0.5 rounded bg-zinc-800 text-zinc-400 font-semibold border border-white/5">
            Real-time
          </span>
        </div>

        <div className="flex-1 flex flex-col items-center justify-center p-6 space-y-3">
          <div className="p-4 bg-zinc-950 rounded-2xl border border-white/5 text-zinc-600">
            <PiggyBank className="h-10 w-10 stroke-[1.5]" />
          </div>
          <span className="text-sm font-bold text-zinc-400">No Transactions Found</span>
          <p className="text-xs text-zinc-500 text-center max-w-xs leading-relaxed">
            Record cash inflows or expense deductions to instantly populate your financial wealth ledger.
          </p>
        </div>
      </BentoCard>
    );
  }

  return (
    <BentoCard className="lg:col-span-2 min-h-[350px] flex flex-col justify-between">
      <div className="space-y-4 flex-1">
        <div className="flex items-center justify-between pb-4 border-b border-white/5">
          <span className="text-xs uppercase font-bold tracking-widest text-zinc-500">
            Recent Ledger
          </span>
          <span className="text-[10px] px-2 py-0.5 rounded bg-zinc-800 text-zinc-400 font-semibold border border-white/5">
            Real-time
          </span>
        </div>

        {errorMsg && (
          <div className="bg-rose-950/20 border border-rose-900/30 rounded-xl p-3 flex items-center gap-2 text-rose-400 text-xs">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="overflow-x-auto max-h-[380px] overflow-y-auto pr-1">
          <Table>
            <TableHeader className="border-b border-white/5 hover:bg-transparent">
              <TableRow className="border-b border-white/5 hover:bg-transparent">
                <TableHead className="text-[10px] uppercase font-bold text-zinc-500 px-3 py-2">Transaction</TableHead>
                <TableHead className="text-[10px] uppercase font-bold text-zinc-500 px-3 py-2 hidden sm:table-cell">Wallet</TableHead>
                <TableHead className="text-[10px] uppercase font-bold text-zinc-500 px-3 py-2 text-right">Amount</TableHead>
                <TableHead className="w-10 px-3 py-2"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {transactions.map((tx) => {
                const isIncome = tx.type === "INCOME";
                const isDeleting = deletingId === tx.id;
                
                return (
                  <TableRow key={tx.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                    {/* Icon, name, category, and date */}
                    <TableCell className="px-3 py-3">
                      <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-lg border ${
                          isIncome 
                            ? "bg-emerald-950/40 text-emerald-400 border-emerald-900/30" 
                            : "bg-rose-950/40 text-rose-400 border-rose-900/30"
                        }`}>
                          {isIncome ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownRight className="h-4 w-4" />}
                        </div>
                        <div className="flex flex-col min-w-0">
                          <span className="text-xs font-bold text-zinc-200 truncate">
                            {tx.description || tx.categoryName || "Adjustment"}
                          </span>
                          <span className="text-[10px] text-zinc-500 mt-0.5">
                            {formatDate(tx.date)} • {tx.categoryName || "General"}
                          </span>
                        </div>
                      </div>
                    </TableCell>

                    {/* Wallet Name */}
                    <TableCell className="px-3 py-3 hidden sm:table-cell">
                      <span className="text-xs font-semibold text-zinc-400">
                        {tx.walletName}
                      </span>
                    </TableCell>

                    {/* Value */}
                    <TableCell className="px-3 py-3 text-right">
                      <span className={`text-xs font-black font-mono ${
                        isIncome ? "text-emerald-400" : "text-rose-400"
                      }`}>
                        {isIncome ? "+" : "-"}{formatCurrency(tx.amount)}
                      </span>
                    </TableCell>

                    {/* Delete action */}
                    <TableCell className="px-3 py-3 text-right">
                      <button
                        onClick={() => handleDelete(tx.id)}
                        disabled={isPending}
                        className="text-zinc-500 hover:text-rose-400 transition-colors p-1.5 rounded-lg hover:bg-rose-950/20 disabled:opacity-50"
                        title="Delete transaction log"
                      >
                        {isDeleting ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </div>

      <div className="pt-4 border-t border-white/5 mt-4">
        <span className="text-[10px] text-zinc-500 font-semibold tracking-wide block text-center">
          Durable double-entry ledger verification active
        </span>
      </div>
    </BentoCard>
  );
}
