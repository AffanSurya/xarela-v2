"use client";

import React, { useEffect, useState } from "react";
import { BentoCard } from "@/components/shared/BentoCard";
import { getCategoryBudgetsAction } from "@/actions/category-budget";
import { Target, ArrowRight, AlertTriangle } from "lucide-react";
import { CategoryIcon } from "@/components/shared/CategoryIcon";
import Link from "next/link";
import { useI18n } from "@/components/providers/I18nProvider";
import { formatCurrency } from "@/lib/format";
import { PrivacyMask } from "@/components/shared/PrivacyMask";

type BudgetData = {
  id: string;
  categoryId: string;
  categoryName: string | null;
  categoryIcon: string | null;
  budgetLimit: string;
  spent: number;
};

export function CategoryBudgetList({ userCurrency = "IDR" }: { userCurrency?: string }) {
  const { t } = useI18n();
  const [budgets, setBudgets] = useState<BudgetData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadBudgets() {
      const res = await getCategoryBudgetsAction();
      if (res.success && res.data) {
        // Calculate percentages and sort descending
        const processed = res.data.map(b => {
          const limit = parseFloat(b.budgetLimit);
          const pct = limit > 0 ? (b.spent / limit) * 100 : 0;
          return { ...b, percentage: pct };
        }).sort((a, b) => b.percentage - a.percentage);
        setBudgets(processed);
      }
      setLoading(false);
    }
    loadBudgets();
  }, []);

  if (loading) {
    return (
      <BentoCard className="col-span-1 p-6 animate-pulse">
        <div className="flex items-center gap-2 mb-4">
          <div className="h-5 w-5 bg-zinc-800 rounded-full" />
          <div className="h-5 w-32 bg-zinc-800 rounded-md" />
        </div>
        <div className="space-y-4">
          <div className="h-10 bg-zinc-800 rounded-xl" />
          <div className="h-10 bg-zinc-800 rounded-xl" />
        </div>
      </BentoCard>
    );
  }

  if (budgets.length === 0) {
    return (
      <BentoCard className="col-span-1 p-6 border-white/5 flex flex-col justify-center items-center text-center min-h-[200px]">
        <div className="p-3 rounded-full bg-zinc-900 border border-white/5 mb-3">
          <Target className="h-6 w-6 text-zinc-500" />
        </div>
        <h3 className="text-sm font-bold text-zinc-200">{t("dashboard.category_budget.empty_title") || "No Category Budgets"}</h3>
        <p className="text-xs text-zinc-500 mt-1 max-w-[200px]">
          {t("dashboard.category_budget.empty_desc") || "Set up budget limits for specific categories to track them here."}
        </p>
        <Link href="/dashboard/settings/categories" className="mt-4 px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-bold rounded-lg transition-colors">
          {t("dashboard.category_budget.manage") || "Manage Categories"}
        </Link>
      </BentoCard>
    );
  }

  const topBudgets = budgets.slice(0, 4);

  return (
    <BentoCard className="col-span-1 p-6 border-white/5 flex flex-col justify-between">
      <div>
        <div className="flex flex-wrap items-center justify-between mb-5 gap-2">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-xl bg-blue-500/10 border border-blue-500/20 shrink-0">
              <Target className="h-4 w-4 text-blue-400" />
            </div>
            <h2 className="text-base font-bold text-zinc-100 leading-tight">{t("dashboard.category_budget.title") || "Category Budgets"}</h2>
          </div>
          <Link href="/dashboard/settings/categories" className="text-[11px] font-semibold text-zinc-400 hover:text-zinc-100 flex items-center gap-1 transition-colors shrink-0">
            {t("common.view_all") || "View All"}
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>

        <div className="space-y-5">
          {topBudgets.map((b) => {
            const limit = parseFloat(b.budgetLimit);
            const rawPercent = limit > 0 ? (b.spent / limit) * 100 : 0;
            const percent = Math.min(100, rawPercent);
            
            const isDanger = rawPercent >= 100;
            const isWarning = rawPercent >= 80 && !isDanger;
            
            const colorClass = isDanger 
              ? "bg-rose-500" 
              : isWarning 
                ? "bg-amber-500" 
                : "bg-emerald-500";
            
            const textClass = isDanger 
              ? "text-rose-500" 
              : isWarning 
                ? "text-amber-500" 
                : "text-zinc-100";

            return (
              <div key={b.id} className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <CategoryIcon icon={b.categoryIcon} className="h-4 w-4 text-zinc-400 shrink-0" />
                    <span className="text-sm font-semibold text-zinc-300 truncate">{b.categoryName}</span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {(isDanger || isWarning) && (
                      <AlertTriangle className={`h-3 w-3 ${isDanger ? 'text-rose-500' : 'text-amber-500'}`} />
                    )}
                    <span className={`text-xs font-bold ${textClass}`}>
                      <PrivacyMask value={formatCurrency(b.spent, userCurrency)} />
                      <span className="text-zinc-500 font-medium">
                        {" / "}
                        <PrivacyMask value={formatCurrency(limit, userCurrency)} />
                      </span>
                    </span>
                  </div>
                </div>
                <div className="h-2 w-full bg-zinc-900 rounded-full overflow-hidden border border-white/5 relative">
                  <div 
                    className={`h-full ${colorClass} transition-all duration-500`} 
                    style={{ width: `${percent}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </BentoCard>
  );
}
