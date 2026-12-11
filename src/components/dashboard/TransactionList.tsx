"use client";

import React, { useState, useTransition, useOptimistic } from "react";
import { BentoCard } from "@/components/shared/BentoCard";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { 
  deleteTransactionAction, 
  createTransactionAction,
  togglePlannedPurchaseAction
} from "@/actions/transaction";
import { formatCurrency } from "@/lib/format";
import { PrivacyMask } from "@/components/shared/PrivacyMask";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { 
  ArrowUpRight, 
  ArrowDownRight, 
  Trash2, 
  Loader2, 
  AlertCircle, 
  PiggyBank,
  Plus,
  Target
} from "lucide-react";
import { CsvImportModal } from "./CsvImportModal";
import { EmptyState } from "@/components/shared/EmptyState";
import { CurrencyInput } from "@/components/ui/currency-input";
import { useI18n } from "@/components/providers/I18nProvider";
import { CategoryIcon } from "@/components/shared/CategoryIcon";

interface Transaction {
  id: string;
  walletId: string;
  walletName: string;
  categoryId: string | null;
  categoryName: string | null;
  categoryIcon: string | null;
  amount: string;
  type: "INCOME" | "EXPENSE" | "TRANSFER";
  transferFlow?: string | null;
  isPlannedPurchase?: boolean;
  savingsGoalId?: string | null;
  savingsGoalName?: string | null;
  description: string | null;
  date: Date;
  createdAt: Date;
}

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

interface TransactionListProps {
  transactions: Transaction[];
  wallets: Wallet[];
  categories: Category[];
  userCurrency?: string;
}

export function TransactionList({ transactions, wallets, categories, userCurrency = "IDR" }: TransactionListProps) {
  const { t } = useI18n();
  const [isPending, startTransition] = useTransition();
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [optimisticTransactions, setOptimisticTransactions] = useOptimistic(
    transactions,
    (state, update: Transaction | { id: string; type: "DELETE" }) => {
      if ("type" in update && update.type === "DELETE") {
        return state.filter((tx) => tx.id !== update.id);
      }
      return [update as Transaction, ...state];
    }
  );

  // Dialog & Form State
  const [isOpen, setIsOpen] = useState(false);
  const [amountInput, setAmountInput] = useState("");
  const [typeInput, setTypeInput] = useState<"INCOME" | "EXPENSE" | "TRANSFER">("EXPENSE");
  const [walletIdInput, setWalletIdInput] = useState(wallets[0]?.id || "");
  const [categoryIdInput, setCategoryIdInput] = useState("");
  const [descriptionInput, setDescriptionInput] = useState("");
  const [dateInput, setDateInput] = useState(() => new Date().toISOString().substring(0, 10));
  const [actionError, setActionError] = useState<string | null>(null);

  const handleTogglePlanned = (id: string, current: boolean) => {
    setErrorMsg(null);
    startTransition(async () => {
      const res = await togglePlannedPurchaseAction(id, !current);
      if (!res.success) {
        setErrorMsg(res.error?.message || "Failed to update transaction.");
      }
    });
  };

  const handleDelete = (id: string) => {
    setErrorMsg(null);
    setDeletingId(id);
    startTransition(async () => {
      setOptimisticTransactions({ id, type: "DELETE" });
      const res = await deleteTransactionAction(id);
      setDeletingId(null);
      if (!res.success) {
        setErrorMsg(res.error?.message || "Failed to delete transaction.");
      }
    });
  };

  const handleAddTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = parseFloat(amountInput);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setActionError("Amount must be a positive number.");
      return;
    }
    
    const finalWalletId = walletIdInput || wallets[0]?.id || "";
    if (!finalWalletId) {
      setActionError("Please select a wallet.");
      return;
    }

    setActionError(null);
    
    const newCategory = categories.find(c => c.id === categoryIdInput);
    const newWallet = wallets.find(w => w.id === finalWalletId);
    
    const fakeTx: Transaction = {
      id: Math.random().toString(),
      walletId: finalWalletId,
      walletName: newWallet?.name || "",
      categoryId: categoryIdInput || null,
      categoryName: newCategory?.name || null,
      categoryIcon: null,
      amount: parsedAmount.toString(),
      type: typeInput,
      transferFlow: typeInput === "TRANSFER" ? "OUT" : null,
      description: descriptionInput || null,
      date: new Date(dateInput),
      createdAt: new Date(),
    };

    startTransition(async () => {
      setOptimisticTransactions(fakeTx);
      const res = await createTransactionAction({
        walletId: finalWalletId,
        categoryId: categoryIdInput || null,
        amount: parsedAmount,
        type: typeInput,
        description: descriptionInput || null,
        date: new Date(dateInput),
      });

      if (res.success) {
        setIsOpen(false);
        setAmountInput("");
        setDescriptionInput("");
        setCategoryIdInput("");
        setActionError(null);
      } else {
        setActionError(res.error?.message || "Failed to create transaction.");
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

  return (
    <BentoCard className="sm:col-span-2 lg:col-span-3 min-h-[450px] md:min-h-[350px] flex flex-col justify-between">
      <div className="space-y-4 flex-1 flex flex-col">
        <div className="flex items-center justify-between pb-4 border-b border-white/5">
          <div className="flex flex-col">
            <span className="text-xs uppercase font-bold tracking-widest text-zinc-500">
              {t("dashboard.transactions.latest") || "Recent Ledger"}
            </span>
            <span className="text-[10px] text-zinc-600 font-semibold mt-0.5">
              {t("dashboard.charts.real_time") || "Real-time synchronization active"}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <CsvImportModal wallets={wallets} categories={categories} />

            {/* Add Transaction Dialog */}
            <Dialog
              open={isOpen}
              onOpenChange={(open) => {
                setIsOpen(open);
                setActionError(null);
              }}
            >
              <DialogTrigger render={<Button id="add-transaction-btn" size="sm" className="bg-emerald-500 hover:bg-emerald-600 text-black font-bold rounded-xl flex items-center gap-1.5 transition-all duration-300 shadow-[0_0_15px_rgba(16,185,129,0.25)]" />}>
                <Plus className="h-4 w-4" />
                {t("dashboard.quick_actions.add_transaction") || "Add Transaction"}
              </DialogTrigger>

            <DialogContent className="bg-zinc-900 border border-white/10 text-zinc-100 rounded-2xl max-w-md">
              <DialogHeader>
                <DialogTitle className="text-lg font-bold text-zinc-100">{t("common.add")} {t("navigation.transactions")}</DialogTitle>
              </DialogHeader>

              <form onSubmit={handleAddTransaction} className="space-y-4 pt-2">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-zinc-400">Transaction Type</label>
                    <select
                      id="tx-type-select"
                      value={typeInput}
                      onChange={(e) => {
                        const val = e.target.value as "INCOME" | "EXPENSE" | "TRANSFER";
                        setTypeInput(val);
                        if (val === "TRANSFER") setCategoryIdInput("");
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
                      id="tx-amount-input"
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
                  <label className="text-xs font-semibold text-zinc-400">Wallet</label>
                  <select
                    id="tx-wallet-select"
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

                {typeInput !== "TRANSFER" && (
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-zinc-400">Category</label>
                    <select
                      id="tx-category-select"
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
                  <label className="text-xs font-semibold text-zinc-400">Description</label>
                  <input
                    id="tx-desc-input"
                    type="text"
                    placeholder="e.g. Lunch at McD, Monthly Salary"
                    value={descriptionInput}
                    onChange={(e) => setDescriptionInput(e.target.value)}
                    disabled={isPending}
                    className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500/50 text-sm"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-400">Date</label>
                  <input
                    id="tx-date-input"
                    type="date"
                    required
                    value={dateInput}
                    onChange={(e) => setDateInput(e.target.value)}
                    disabled={isPending}
                    className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-zinc-100 focus:outline-none focus:border-emerald-500/50 text-sm"
                  />
                </div>

                {actionError && (
                  <div className="bg-rose-950/20 border border-rose-900/30 rounded-xl p-3 flex items-center gap-2 text-rose-400 text-xs">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{actionError}</span>
                  </div>
                )}

                <div className="flex gap-3 justify-end pt-2">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setIsOpen(false)}
                    disabled={isPending}
                    className="hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 rounded-xl text-sm"
                  >
                    {t("common.cancel")}
                  </Button>
                  <Button
                    id="tx-submit-btn"
                    type="submit"
                    disabled={isPending}
                    className="bg-emerald-500 hover:bg-emerald-600 text-black font-semibold rounded-xl text-sm flex items-center gap-1.5"
                  >
                    {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                    {t("dashboard.quick_actions.add_transaction") || "Add Transaction"}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
        </div>

        {errorMsg && (
          <div className="bg-rose-950/20 border border-rose-900/30 rounded-xl p-3 flex items-center gap-2 text-rose-400 text-xs">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {transactions.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-6 min-h-[250px] space-y-3">
            <EmptyState 
              icon={PiggyBank}
              title={t("dashboard.transactions.empty_title") || "No Transactions Found"}
              description={t("dashboard.transactions.empty_desc") || "Record cash inflows or expense deductions to instantly populate your financial wealth ledger."}
              action={
                <Button variant="outline" size="sm" className="rounded-xl border-white/10 text-zinc-300 hover:bg-white/5 cursor-pointer" onClick={() => setIsOpen(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  {t("dashboard.quick_actions.add_transaction") || "Add Transaction"}
                </Button>
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto max-h-[380px] overflow-y-auto pr-1 flex-1">
            <Table>
              <TableHeader className="border-b border-white/5 hover:bg-transparent">
                <TableRow className="border-b border-white/5 hover:bg-transparent">
                  <TableHead className="text-[10px] uppercase font-bold text-zinc-500 px-3 py-2">Transaction</TableHead>
                  <TableHead className="text-[10px] uppercase font-bold text-zinc-500 px-3 py-2 hidden sm:table-cell">Wallet</TableHead>
                  <TableHead className="text-[10px] uppercase font-bold text-zinc-500 px-3 py-2 text-right">{t("dashboard.transactions.amount") || "Amount"}</TableHead>
                  <TableHead className="w-10 px-3 py-2"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {optimisticTransactions.map((tx) => {
                  const isIncome = tx.type === "INCOME" || (tx.type === "TRANSFER" && tx.transferFlow === "IN");
                  const isDeleting = deletingId === tx.id;
                  
                  return (
                    <TableRow key={tx.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                      <TableCell className="px-3 py-3">
                        <div className="flex items-center gap-3">
                          <div className={`p-2 rounded-lg border ${
                            isIncome 
                              ? "bg-emerald-950/40 text-emerald-400 border-emerald-900/30" 
                              : "bg-rose-950/40 text-rose-400 border-rose-900/30"
                          }`}>
                            <CategoryIcon icon={tx.categoryIcon} type={tx.type} className="h-4 w-4" />
                          </div>
                          <div className="flex flex-col min-w-0">
                            <span className="text-xs font-bold text-zinc-200 truncate flex items-center gap-1.5">
                              <span className="truncate">{tx.description || tx.categoryName || "Adjustment"}</span>
                              {tx.isPlannedPurchase && (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm text-[10px] font-medium bg-secondary text-secondary-foreground border border-border shrink-0">
                                  <Target className="h-2.5 w-2.5" />
                                  {tx.savingsGoalName || "Terencana"}
                                </span>
                              )}
                            </span>
                            <span className="text-[10px] text-zinc-500 mt-0.5">
                              {formatDate(tx.date)} • {tx.categoryName || "General"}
                            </span>
                          </div>
                        </div>
                      </TableCell>

                      <TableCell className="px-3 py-3 hidden sm:table-cell">
                        <span className="text-xs font-semibold text-zinc-400">
                          {tx.walletName}
                        </span>
                      </TableCell>

                      <TableCell className="px-3 py-3 text-right">
                        <span className={`text-xs font-black font-mono ${
                          isIncome ? "text-emerald-400" : "text-rose-400"
                        }`}>
                          <PrivacyMask value={<>{isIncome ? "+" : "-"}{formatCurrency(tx.amount, userCurrency)}</>} />
                        </span>
                      </TableCell>

                      <TableCell className="px-3 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          {tx.type === "EXPENSE" && (
                            <button
                              onClick={() => handleTogglePlanned(tx.id, Boolean(tx.isPlannedPurchase))}
                              disabled={isPending}
                              className={`transition-colors p-1.5 rounded-lg disabled:opacity-50 ${
                                tx.isPlannedPurchase
                                  ? "text-emerald-400 bg-emerald-950/30 hover:bg-emerald-950/50"
                                  : "text-zinc-500 hover:text-zinc-200 hover:bg-white/5"
                              }`}
                              title={tx.isPlannedPurchase ? "Ubah ke pengeluaran rutin" : "Tandai sebagai pembelian terencana (di luar budget)"}
                            >
                              <Target className="h-3.5 w-3.5" />
                            </button>
                          )}
                          <button
                            onClick={() => handleDelete(tx.id)}
                            disabled={isPending}
                            data-testid="delete-tx-btn"
                            className="text-zinc-500 hover:text-rose-400 transition-colors p-1.5 rounded-lg hover:bg-rose-950/20 disabled:opacity-50"
                            title="Delete transaction log"
                          >
                            {isDeleting ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      <div className="pt-4 border-t border-white/5 mt-4">
        <span className="text-[10px] text-zinc-500 font-semibold tracking-wide block text-center">
          Durable double-entry ledger verification active
        </span>
      </div>
    </BentoCard>
  );
}
