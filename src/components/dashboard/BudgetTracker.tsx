"use client";

import React, { useState } from "react";
import { BentoCard } from "@/components/shared/BentoCard";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { formatCurrency } from "@/lib/format";
import { PrivacyMask } from "@/components/shared/PrivacyMask";
import { Scale, Edit3, AlertCircle, Sparkles, Loader2, Target } from "lucide-react";
import { updateUserPreferencesAction } from "@/actions/user";
import { CurrencyInput } from "@/components/ui/currency-input";
import { useI18n } from "@/components/providers/I18nProvider";
import { getBillingCycleForMonthYear, getCurrentBillingCycle } from "@/lib/date-cycle";

interface Transaction {
  id: string;
  type: "INCOME" | "EXPENSE" | "TRANSFER";
  transferFlow?: string | null;
  amount: string;
  categoryName: string | null;
  isPlannedPurchase?: boolean;
  date: Date;
}

interface BudgetTrackerProps {
  transactions: Transaction[];
  userCurrency: string;
  initialBudget: number;
  lockedSavings?: number;
  month?: number;
  year?: number;
  resetDay?: number;
}

export function BudgetTracker({ transactions, userCurrency, initialBudget, lockedSavings = 0, month, year, resetDay = 1 }: BudgetTrackerProps) {
  const { t, locale } = useI18n();
  const [budgetLimit, setBudgetLimit] = useState(initialBudget);
  const [isOpen, setIsOpen] = useState(false);
  const [limitInput, setLimitInput] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Compute active billing cycle
  const isAllTime = month === 0 && year === 0;
  const cycle = (month && year)
    ? getBillingCycleForMonthYear(month, year, resetDay, locale as "id" | "en")
    : getCurrentBillingCycle(resetDay, locale as "id" | "en");

  const currentMonthTxns = isAllTime
    ? transactions
    : transactions.filter((t) => {
        const tDate = new Date(t.date);
        return tDate >= cycle.startDate && tDate <= cycle.endDate;
      });

  const monthlyExpense = currentMonthTxns
    .filter((t) => t.type === "EXPENSE" && t.categoryName !== "Investasi" && !t.isPlannedPurchase)
    .reduce((sum, t) => sum + parseFloat(t.amount || "0"), 0);

  const plannedPurchaseTotal = currentMonthTxns
    .filter((t) => t.type === "EXPENSE" && t.isPlannedPurchase)
    .reduce((sum, t) => sum + parseFloat(t.amount || "0"), 0);

  const remainingBudget = budgetLimit - monthlyExpense;
  const progress = budgetLimit > 0 ? (monthlyExpense / budgetLimit) * 100 : 0;

  // Determine colors based on budget thresholds
  let colorClass = "bg-emerald-500 text-emerald-400";
  let textClass = "text-emerald-400";
  let borderClass = "border-emerald-500/20 bg-emerald-950/20";
  let statusText = t("dashboard.budget.safe") || "Safe / Aman";

  if (progress > 70 && progress <= 100) {
    colorClass = "bg-amber-500 text-amber-400";
    textClass = "text-amber-400";
    borderClass = "border-amber-500/20 bg-amber-950/20";
    statusText = t("dashboard.budget.warning") || "Waspada / Warning";
  } else if (progress > 100) {
    colorClass = "bg-rose-500 text-rose-400";
    textClass = "text-rose-400";
    borderClass = "border-rose-500/20 bg-rose-950/20";
    statusText = t("dashboard.budget.danger") || "Bahaya / Over-Budget";
  }

  const handleUpdateLimit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseFloat(limitInput);
    if (isNaN(parsed) || parsed <= 0) {
      setErrorMsg("Budget limit must be a positive number.");
      return;
    }

    setLoading(true);
    const res = await updateUserPreferencesAction({ monthlyBudgetLimit: parsed.toString() });
    setLoading(false);

    if (res.success) {
      setBudgetLimit(parsed);
      setIsOpen(false);
      setLimitInput("");
      setErrorMsg(null);
    } else {
      setErrorMsg(res.error?.message || "Failed to update budget limit.");
    }
  };

  return (
    <BentoCard className="md:col-span-2 flex flex-col justify-between min-h-[300px]">
      <div className="space-y-4 flex-1">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-white/5">
          <div className="flex items-center gap-2">
            <Scale className={`h-4 w-4 ${textClass}`} />
            <div className="flex flex-col">
              <span className="text-xs uppercase font-bold tracking-widest text-zinc-500">
                {t("dashboard.budget.title") || "Budget Tracker"}
              </span>
              <span className="text-[11px] text-zinc-400 font-medium">
                {isAllTime ? (t("dashboard.filter.all_time") || "All Time") : cycle.label}
              </span>
            </div>
          </div>

          <Dialog
            open={isOpen}
            onOpenChange={(open) => {
              setIsOpen(open);
              setErrorMsg(null);
              if (open) setLimitInput(budgetLimit.toString());
            }}
          >
            <DialogTrigger
              render={
                <button
                  className="p-1 rounded-md hover:bg-white/5 border border-transparent hover:border-white/10 text-zinc-400 hover:text-zinc-200 transition-all"
                  title="Configure budget limit"
                />
              }
            >
              <Edit3 className="h-3.5 w-3.5" />
            </DialogTrigger>

            <DialogContent className="bg-zinc-900 border border-white/10 text-zinc-100 rounded-2xl max-w-md">
              <DialogHeader>
                <DialogTitle className="text-lg font-bold text-zinc-100">
                  {t("common.edit")} {t("dashboard.budget.title")}
                </DialogTitle>
              </DialogHeader>

              <form onSubmit={handleUpdateLimit} className="space-y-4 pt-2">
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Enter your monthly allocation limit. The calculator will automatically log current
                  expenditures against this benchmark to assess cash health.
                </p>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-400">
                    {t("dashboard.budget.title")}
                  </label>
                  <CurrencyInput
                    required
                    min="1000"
                    placeholder="e.g. 5000000"
                    value={limitInput}
                    onValueChange={(values) => setLimitInput(values.value)}
                    className="w-full bg-zinc-950 border border-white/10 rounded-xl px-4 py-2.5 text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-blue-500/50 text-sm font-mono"
                  />
                </div>

                {errorMsg && (
                  <div className="bg-rose-950/20 border border-rose-900/30 rounded-xl p-3 flex items-center gap-2 text-rose-400 text-xs">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <div className="flex gap-3 justify-end pt-2">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setIsOpen(false)}
                    className="hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 rounded-xl text-sm"
                  >
                    {t("common.cancel")}
                  </Button>
                  <Button
                    type="submit"
                    disabled={loading}
                    className="bg-blue-500 hover:bg-blue-600 text-white font-semibold rounded-xl text-sm"
                  >
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : t("common.save")}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Current Expenditure */}
        <div className="space-y-2 pt-1">
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black tracking-tight text-white font-sans">
              <PrivacyMask value={formatCurrency(monthlyExpense, userCurrency)} />
            </span>
            <span className="text-xs text-zinc-500">
              / <PrivacyMask value={formatCurrency(budgetLimit, userCurrency)} />
            </span>
          </div>

          {lockedSavings > 0 && (
            <div className="flex justify-between items-center text-[11px] p-2 rounded-lg bg-indigo-500/10 border border-indigo-500/20">
              <span className="text-indigo-400 font-medium">Locked Savings</span>
              <span className="text-indigo-400 font-bold"><PrivacyMask value={formatCurrency(lockedSavings, userCurrency)} /></span>
            </div>
          )}

          {plannedPurchaseTotal > 0 && (
            <div className="flex items-center justify-between text-xs text-muted-foreground pt-0.5">
              <span className="flex items-center gap-1.5">
                <Target className="h-3 w-3 shrink-0" />
                <span>{t("dashboard.budget.planned_excluded") || "Pembelian terencana (di luar budget):"}</span>
              </span>
              <span className="font-mono tabular-nums font-medium">
                <PrivacyMask value={formatCurrency(plannedPurchaseTotal, userCurrency)} />
              </span>
            </div>
          )}

          <div className="flex justify-between items-center text-[10px] font-bold text-zinc-400 pt-1">
            <span>{t("dashboard.budget.progress") || "Progress: "} {Math.round(progress)}%</span>
            <span className={textClass}>{statusText}</span>
          </div>

          <div className="w-full bg-zinc-950 rounded-full h-3 overflow-hidden border border-white/5 relative p-0.5">
            <div
              className={`h-full rounded-full transition-all duration-500 ease-out ${colorClass}`}
              style={{ width: `${Math.min(progress, 100)}%` }}
            />
          </div>
        </div>

        {/* Remaining Metrics */}
        <div className="flex justify-between items-center text-xs pt-2">
          <span className="text-zinc-500 font-medium">{t("dashboard.budget.remaining") || "Remaining Budget:"}</span>
          <span className={`font-bold font-mono ${remainingBudget < 0 ? "text-rose-400" : "text-emerald-400"}`}>
            {remainingBudget < 0
              ? <PrivacyMask value={`-${formatCurrency(Math.abs(remainingBudget), userCurrency)} (Over)`} />
              : <PrivacyMask value={formatCurrency(remainingBudget, userCurrency)} />}
          </span>
        </div>
      </div>

      {/* Threshold Warning Banner */}
      <div className={`border rounded-xl p-3 mt-4 transition-colors ${borderClass}`}>
        <p className="text-[11px] font-medium leading-normal flex items-start gap-1.5">
          <Sparkles className="h-3.5 w-3.5 shrink-0 mt-0.5" />
          <span>
            {progress <= 70 && (t("dashboard.budget.msg_safe") || "Your monthly expenditure is safe and well within limits. Keep tracking wisely!")}
            {progress > 70 && progress <= 100 && (t("dashboard.budget.msg_warning") || "Warning: Monthly spending has exceeded 70% threshold. Minimize optional charges.")}
            {progress > 100 && (t("dashboard.budget.msg_danger") || "Over Budget! Total expenditure has exceeded limit allocation. Review recent ledger transactions.")}
          </span>
        </p>
      </div>
    </BentoCard>
  );
}
